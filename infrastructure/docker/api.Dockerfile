# syntax=docker/dockerfile:1
# Build context: repository root.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY backend/global.json backend/Directory.Build.props backend/Directory.Packages.props ./
COPY backend/src/GlucoTrack.Domain/GlucoTrack.Domain.csproj src/GlucoTrack.Domain/
COPY backend/src/GlucoTrack.Application/GlucoTrack.Application.csproj src/GlucoTrack.Application/
COPY backend/src/GlucoTrack.Infrastructure/GlucoTrack.Infrastructure.csproj src/GlucoTrack.Infrastructure/
COPY backend/src/GlucoTrack.API/GlucoTrack.API.csproj src/GlucoTrack.API/
# Optional: trust an extra CA during restore (corporate TLS-intercepting proxies), e.g.
#   docker build --secret id=extra_ca,src=/path/to/ca.crt ...
# The certificate exists only in this build stage, never in the runtime image.
RUN --mount=type=secret,id=extra_ca,required=false \
    if [ -f /run/secrets/extra_ca ]; then \
      cp /run/secrets/extra_ca /usr/local/share/ca-certificates/extra-ca.crt && update-ca-certificates; \
    fi \
 && dotnet restore src/GlucoTrack.API/GlucoTrack.API.csproj
COPY backend/src/ src/
RUN dotnet publish src/GlucoTrack.API/GlucoTrack.API.csproj -c Release -o /app --no-restore /p:UseAppHost=false

# Chiseled image: no shell or package manager, runs as a non-root user on port 8080.
FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble-chiseled AS runtime
WORKDIR /app
COPY --from=build /app ./
ENV ASPNETCORE_HTTP_PORTS=8080 \
    DOTNET_RUNNING_IN_CONTAINER=true
EXPOSE 8080
ENTRYPOINT ["dotnet", "GlucoTrack.API.dll"]
