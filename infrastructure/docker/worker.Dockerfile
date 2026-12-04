# syntax=docker/dockerfile:1
# Build context: repository root.
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
COPY backend/global.json backend/Directory.Build.props backend/Directory.Packages.props ./
COPY backend/src/GlucoTrack.Domain/GlucoTrack.Domain.csproj src/GlucoTrack.Domain/
COPY backend/src/GlucoTrack.Application/GlucoTrack.Application.csproj src/GlucoTrack.Application/
COPY backend/src/GlucoTrack.Infrastructure/GlucoTrack.Infrastructure.csproj src/GlucoTrack.Infrastructure/
COPY backend/src/GlucoTrack.Worker/GlucoTrack.Worker.csproj src/GlucoTrack.Worker/
# Optional: trust an extra CA during restore (corporate TLS-intercepting proxies), e.g.
#   docker build --secret id=extra_ca,src=/path/to/ca.crt ...
# The certificate exists only in this build stage, never in the runtime image.
RUN --mount=type=secret,id=extra_ca,required=false \
    if [ -f /run/secrets/extra_ca ]; then \
      cp /run/secrets/extra_ca /usr/local/share/ca-certificates/extra-ca.crt && update-ca-certificates; \
    fi \
 && dotnet restore src/GlucoTrack.Worker/GlucoTrack.Worker.csproj
COPY backend/src/ src/
RUN dotnet publish src/GlucoTrack.Worker/GlucoTrack.Worker.csproj -c Release -o /app --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/runtime:10.0-noble-chiseled AS runtime
WORKDIR /app
COPY --from=build /app ./
# The chiseled image already runs as this non-root user; stated explicitly for scanners and readers.
USER $APP_UID
ENTRYPOINT ["dotnet", "GlucoTrack.Worker.dll"]
