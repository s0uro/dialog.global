using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace GlucoTrack.Application;

public static class DependencyInjection
{
    /// <summary>Registers application use cases and their validators.</summary>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly, includeInternalTypes: true);
        return services;
    }
}
