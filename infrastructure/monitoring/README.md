# Monitoring

Current: structured JSON logs (stdout) from API and Worker; `/health/live` and `/health/ready`
endpoints for orchestrator probes.

Planned: OpenTelemetry traces/metrics (ASP.NET Core, EF Core, HttpClient) exported to an
EU-hosted backend; alerting on readiness, 5xx rate, latency, job failures, backup age.
Telemetry must never include health values, notes, tokens or images.
