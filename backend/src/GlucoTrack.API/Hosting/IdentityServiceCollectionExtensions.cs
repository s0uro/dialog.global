using GlucoTrack.Infrastructure;
using GlucoTrack.Infrastructure.Identity;
using GlucoTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;

namespace GlucoTrack.API.Hosting;

internal static class IdentityServiceCollectionExtensions
{
    /// <summary>Combined scheme: bearer tokens (mobile) when an Authorization header is present, otherwise the cookie (web).</summary>
    public const string SmartScheme = "GlucoTrack";

    public static IServiceCollection AddGlucoTrackIdentity(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        // Identifier, not branding: changing it would invalidate every session, token and email link.
        var dataProtection = services.AddDataProtection().SetApplicationName("GlucoTrack");
        var keysPath = configuration["DataProtection:KeysPath"];
        if (!string.IsNullOrWhiteSpace(keysPath))
        {
            // Keys sign cookies and tokens; they must survive restarts and be shared by all API instances.
            dataProtection.PersistKeysToFileSystem(new DirectoryInfo(keysPath));
        }
        else if (configuration.GetValue("DataProtection:UseDatabase", false))
        {
            // Hosts without a persistent disk: keep the key ring in PostgreSQL so it survives restarts.
            dataProtection.PersistKeysToDbContext<GlucoTrackDbContext>();
        }

        // Encrypt the key ring at rest when a certificate is provided (strongly recommended
        // wherever the key storage is shared, e.g. the database).
        DataProtectionKeyEncryption.Configure(dataProtection, configuration);

        services
            .AddIdentityCore<ApplicationUser>(options =>
            {
                // Length over composition rules (NIST SP 800-63B).
                options.Password.RequiredLength = 10;
                options.Password.RequiredUniqueChars = 4;
                options.Password.RequireDigit = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireNonAlphanumeric = false;

                options.Lockout.AllowedForNewUsers = true;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);

                options.User.RequireUniqueEmail = true;
                options.SignIn.RequireConfirmedEmail = true;
                // Consults GuardianAwareUserConfirmation (email confirmed and, for children, guardian approval).
                options.SignIn.RequireConfirmedAccount = true;
            })
            .AddRoles<IdentityRole<Guid>>()
            .AddSignInManager()
            .AddDefaultTokenProviders()
            .AddPasswordValidator<StrongPasswordValidator>()
            .AddGlucoTrackIdentityStores();

        var registration = configuration.GetSection(GlucoTrack.Application.Identity.RegistrationOptions.SectionName)
            .Get<GlucoTrack.Application.Identity.RegistrationOptions>() ?? new();
        services.AddSingleton(registration);
        services.AddScoped<GuardianAwareUserConfirmation>();
        services.AddScoped<IUserConfirmation<ApplicationUser>>(sp => sp.GetRequiredService<GuardianAwareUserConfirmation>());

        services.Configure<DataProtectionTokenProviderOptions>(o => o.TokenLifespan = TimeSpan.FromHours(24));
        services.Configure<SecurityStampValidatorOptions>(o => o.ValidationInterval = TimeSpan.FromMinutes(5));

        services
            .AddAuthentication(SmartScheme)
            .AddPolicyScheme(SmartScheme, "Cookie or bearer token", policy => policy.ForwardDefaultSelector = context =>
                context.Request.Headers.Authorization.ToString().StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
                    ? IdentityConstants.BearerScheme
                    : IdentityConstants.ApplicationScheme)
            .AddBearerToken(IdentityConstants.BearerScheme, bearer =>
            {
                bearer.BearerTokenExpiration = TimeSpan.FromMinutes(15);
                bearer.RefreshTokenExpiration = TimeSpan.FromDays(14);
            })
            .AddIdentityCookies();

        services.ConfigureApplicationCookie(cookie =>
        {
            // Identifier kept from the original name (renaming signs everyone out); see BRANDING_MIGRATION.md.
            cookie.Cookie.Name = "GlucoTrack.Session";
            cookie.Cookie.HttpOnly = true;
            cookie.Cookie.SameSite = SameSiteMode.Strict;
            cookie.Cookie.SecurePolicy = environment.IsDevelopment()
                ? CookieSecurePolicy.SameAsRequest
                : CookieSecurePolicy.Always;
            cookie.ExpireTimeSpan = TimeSpan.FromHours(12);
            cookie.SlidingExpiration = true;
            // An API never redirects to a login page: it answers 401/403.
            cookie.Events.OnRedirectToLogin = context => WriteStatus(context, StatusCodes.Status401Unauthorized);
            cookie.Events.OnRedirectToAccessDenied = context => WriteStatus(context, StatusCodes.Status403Forbidden);
        });
        services.Configure<Microsoft.AspNetCore.Authentication.Cookies.CookieAuthenticationOptions>(IdentityConstants.TwoFactorUserIdScheme, cookie =>
        {
            cookie.Cookie.HttpOnly = true;
            cookie.Cookie.SameSite = SameSiteMode.Strict;
            cookie.Cookie.SecurePolicy = environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        });

        // Secure by default: every controller endpoint requires an authenticated user unless marked
        // [AllowAnonymous] (applied with MapControllers().RequireAuthorization()). Not a fallback
        // policy, so unknown routes still answer 404 instead of 401.
        services.AddAuthorizationBuilder()
            .SetDefaultPolicy(new AuthorizationPolicyBuilder(SmartScheme).RequireAuthenticatedUser().Build());

        return services;
    }

    private static Task WriteStatus(RedirectContext<Microsoft.AspNetCore.Authentication.Cookies.CookieAuthenticationOptions> context, int status)
    {
        context.Response.StatusCode = status;
        return Task.CompletedTask;
    }
}
