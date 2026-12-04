using GlucoTrack.Application.Consents;
using GlucoTrack.Application.Dashboard;
using GlucoTrack.Application.Glucose;
using GlucoTrack.Application.Nutrition;
using GlucoTrack.Application.Profiles;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace GlucoTrack.Application;

public static class DependencyInjection
{
    /// <summary>Registers application use cases and their validators.</summary>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly, includeInternalTypes: true);
        services.AddScoped<ProfileService>();
        services.AddScoped<ConsentService>();
        services.AddScoped<GlucoseService>();
        services.AddScoped<MealService>();
        services.AddScoped<DashboardService>();
        return services;
    }
}
