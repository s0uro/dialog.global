using GlucoTrack.Application;
using GlucoTrack.Infrastructure;

// The Worker hosts background processing (reminders, data retention, exports, report
// generation). No jobs exist yet: the job scheduler (Quartz.NET, see ADR-0004) is added together
// with the first feature that needs it, so nothing runs here that is not real work.
var builder = Host.CreateApplicationBuilder(args);

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration);

var host = builder.Build();
await host.RunAsync().ConfigureAwait(false);
