using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Asp.Versioning;
using GlucoTrack.API.Security;
using GlucoTrack.Application.Abstractions;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.OpenApi;

namespace GlucoTrack.API.Hosting;

internal static class ApiServiceCollectionExtensions
{
    public const string CorsPolicyName = "GlucoTrackClients";
    public const string AuthRateLimitPolicy = "auth";
    public const string PasswordConfirmationRateLimitPolicy = "password-confirmation";

    public static IServiceCollection AddGlucoTrackApi(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        services
            .AddControllers()
            .AddJsonOptions(json =>
            {
                json.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));
                json.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
            });

        services
            .AddApiVersioning(versioning =>
            {
                versioning.DefaultApiVersion = new ApiVersion(1, 0);
                versioning.AssumeDefaultVersionWhenUnspecified = false;
                versioning.ReportApiVersions = true;
                versioning.ApiVersionReader = new UrlSegmentApiVersionReader();
            })
            .AddMvc()
            .AddApiExplorer(explorer =>
            {
                explorer.GroupNameFormat = "'v'V";
                explorer.SubstituteApiVersionInUrl = true;
            })
            .AddOpenApi(openApi => openApi.Document.AddDocumentTransformer((document, context, _) =>
        {
            document.Info = new OpenApiInfo
            {
                Title = "DIALOG API",
                Version = context.DocumentName,
                Description =
                    "GlucoTrack diabetes self-management API. Records are user-owned; ownership is always " +
                    "derived from the authenticated identity. This API does not diagnose, prescribe or " +
                    "calculate insulin doses.",
            };
            document.Components ??= new OpenApiComponents();
            document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
            document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                Description = "Access token from POST /api/v1/auth/login (mobile). The web app uses a secure session cookie instead.",
            };
            return Task.CompletedTask;
        }));

        services.AddProblemDetails(problem => problem.CustomizeProblemDetails = context =>
        {
            context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier;
        });
        services.AddExceptionHandler<GlobalExceptionHandler>();

        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUser, HttpCurrentUser>();
        services.AddSingleton<GlucoTrack.API.Identity.AuthLinks>();
        services.AddScoped<GlucoTrack.API.Identity.AccountEmailDispatcher>();
        services.AddSingleton<GlucoTrack.API.Identity.RecipientEmailThrottle>();
        services.AddSingleton<GlucoTrack.API.Identity.AccountEmailOutbox>();
        services.AddHostedService<GlucoTrack.API.Identity.AccountEmailDeliveryService>();
        services.AddGlucoTrackIdentity(configuration, environment);

        AddRateLimiting(services, configuration);
        AddCors(services, configuration);

        services.Configure<ForwardedHeadersOptions>(forwarded =>
        {
            forwarded.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            // Only trust X-Forwarded-* when the API is reachable exclusively through our reverse proxy.
            if (configuration.GetValue("ReverseProxy:TrustForwardedHeaders", false))
            {
                forwarded.KnownIPNetworks.Clear();
                forwarded.KnownProxies.Clear();
                // Number of proxies in front of the API that append to X-Forwarded-For, e.g. 2 for
                // web host rewrite → hosting platform edge. The client address is taken from that depth.
                forwarded.ForwardLimit = configuration.GetValue("ReverseProxy:ForwardLimit", 1);
            }
        });

        if (!environment.IsDevelopment())
        {
            services.AddHsts(hsts =>
            {
                hsts.MaxAge = TimeSpan.FromDays(365);
                hsts.IncludeSubDomains = true;
            });
        }

        return services;
    }

    private static void AddRateLimiting(IServiceCollection services, IConfiguration configuration)
    {
        var permitLimit = configuration.GetValue("RateLimiting:PermitsPerMinute", 120);
        var authPermitLimit = configuration.GetValue("RateLimiting:AuthPermitsPerMinute", 10);

        var authGlobalPermitLimit = configuration.GetValue("RateLimiting:AuthGlobalPermitsPerMinute", 300);
        var confirmationPermitLimit = configuration.GetValue("RateLimiting:PasswordConfirmationsPer15Minutes", 5);

        services.AddRateLimiter(limiter =>
        {
            limiter.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            // Authenticated requests are limited per user, anonymous requests per client address.
            var perClient = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    PartitionKey(context),
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                    }));
            // One shared budget for all credential endpoints, independent of the client address.
            // The per-address auth policy below can be sidestepped by a client that reaches the
            // origin directly and forges X-Forwarded-For; this bounds the total rate regardless.
            var authGlobal = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                IsAuthEndpoint(context.Request.Path)
                    ? RateLimitPartition.GetFixedWindowLimiter(
                        "auth:all",
                        _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = authGlobalPermitLimit,
                            Window = TimeSpan.FromMinutes(1),
                            QueueLimit = 0,
                        })
                    : RateLimitPartition.GetNoLimiter("none"));
            limiter.GlobalLimiter = PartitionedRateLimiter.CreateChained(perClient, authGlobal);
            // Re-entering the password on a signed-in session (change password, disable MFA,
            // regenerate recovery codes, delete account): a stolen session must not become a
            // password-guessing oracle.
            limiter.AddPolicy(PasswordConfirmationRateLimitPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    "confirm:" + PartitionKey(context),
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = confirmationPermitLimit,
                        Window = TimeSpan.FromMinutes(15),
                        QueueLimit = 0,
                    }));
            // Stricter limit for credential endpoints (brute force, email flooding).
            limiter.AddPolicy(AuthRateLimitPolicy, context =>
                RateLimitPartition.GetFixedWindowLimiter(
                    "auth:" + (context.Connection.RemoteIpAddress?.ToString() ?? "unknown"),
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = authPermitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                    }));
            limiter.OnRejected = async (context, cancellationToken) =>
            {
                var problems = context.HttpContext.RequestServices.GetRequiredService<IProblemDetailsService>();
                await problems.WriteAsync(new ProblemDetailsContext
                {
                    HttpContext = context.HttpContext,
                    ProblemDetails =
                    {
                        Status = StatusCodes.Status429TooManyRequests,
                        Title = "Too many requests",
                        Type = "https://glucotrack.app/problems/rate-limited",
                        Detail = "The request rate limit was exceeded. Please wait and try again.",
                    },
                }).ConfigureAwait(false);
            };
        });
    }

    private static bool IsAuthEndpoint(PathString path)
    {
        // /api/v{n}/auth/...
        var segments = (path.Value ?? string.Empty).Split('/', StringSplitOptions.RemoveEmptyEntries);
        return segments.Length >= 3
            && segments[0].Equals("api", StringComparison.OrdinalIgnoreCase)
            && segments[2].Equals("auth", StringComparison.OrdinalIgnoreCase);
    }

    private static string PartitionKey(HttpContext context)
    {
        var userId = context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        return userId is not null
            ? "user:" + userId
            : "ip:" + (context.Connection.RemoteIpAddress?.ToString() ?? "unknown");
    }

    private static void AddCors(IServiceCollection services, IConfiguration configuration)
    {
        var origins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
        services.AddCors(cors => cors.AddPolicy(CorsPolicyName, policy =>
        {
            if (origins.Length > 0)
            {
                policy.WithOrigins(origins)
                    .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
                    .WithHeaders("Content-Type", "Authorization", "Accept-Language", "Idempotency-Key")
                    .AllowCredentials()
                    .SetPreflightMaxAge(TimeSpan.FromHours(1));
            }
        }));
    }
}
