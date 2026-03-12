# Multi-stage Dockerfile for NasaIntegrationService (.NET 8)
# ──── Build Stage ────
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Solution ve proje dosyalarını kopyala (restore için)
COPY NasaIntegrationService.sln .
COPY NasaIntegrationService.Domain/NasaIntegrationService.Domain.csproj NasaIntegrationService.Domain/
COPY NasaIntegrationService.Application/NasaIntegrationService.Application.csproj NasaIntegrationService.Application/
COPY NasaIntegrationService.Infrastructure/NasaIntegrationService.Infrastructure.csproj NasaIntegrationService.Infrastructure/
COPY NasaIntegrationService.API/NasaIntegrationService.API.csproj NasaIntegrationService.API/

RUN dotnet restore NasaIntegrationService.sln

# Tüm kaynak kodları kopyala ve publish et
COPY . .
RUN dotnet publish NasaIntegrationService.API/NasaIntegrationService.API.csproj \
    -c Release -o /app/publish

# ──── Runtime Stage ────
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

# curl healthcheck için gerekli
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/publish .

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -sf http://localhost:5000/health || exit 1

ENV ASPNETCORE_URLS=http://+:5000
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 5000

ENTRYPOINT ["dotnet", "NasaIntegrationService.API.dll"]

