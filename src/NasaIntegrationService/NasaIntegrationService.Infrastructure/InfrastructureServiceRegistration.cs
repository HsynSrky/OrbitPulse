using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NasaIntegrationService.Application.Interfaces;
using NasaIntegrationService.Application.Services;
using NasaIntegrationService.Infrastructure.Configuration;
using NasaIntegrationService.Infrastructure.ExternalServices;
using NasaIntegrationService.Infrastructure.Persistence;

namespace NasaIntegrationService.Infrastructure;

/// <summary>
/// Infrastructure katmanı DI kayıtları.
/// API katmanından çağrılarak tüm servisleri IoC container'a ekler.
/// </summary>
public static class InfrastructureServiceRegistration
{
    public static IServiceCollection AddInfrastructureServices(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        // ──── PostgreSQL + EF Core ────
        services.AddDbContext<NasaDbContext>(options =>
            options.UseNpgsql(
                configuration.GetConnectionString("NasaDb"),
                npgsqlOptions => npgsqlOptions.MigrationsAssembly(
                    typeof(NasaDbContext).Assembly.FullName)
            )
        );

        // ──── NASA API Ayarları ────
        services.Configure<NasaApiSettings>(
            configuration.GetSection(NasaApiSettings.SectionName));

        // ──── HttpClient Factory — NASA API ────
        services.AddHttpClient<INasaApiService, NasaApiClient>(client =>
        {
            var nasaSettings = configuration
                .GetSection(NasaApiSettings.SectionName)
                .Get<NasaApiSettings>() ?? new NasaApiSettings();

            client.BaseAddress = new Uri(nasaSettings.BaseUrl);
            client.DefaultRequestHeaders.Add("Accept", "application/json");
            client.Timeout = TimeSpan.FromSeconds(30);
        })
        .AddPolicyHandler(ResiliencePolicies.GetRetryPolicy(3))
        .AddPolicyHandler(ResiliencePolicies.GetCircuitBreakerPolicy(5, 30));

        // ──── Repository ────
        services.AddScoped<INasaDataRepository, NasaDataRepository>();

        // ──── Application Services (NASA temel) ────
        services.AddScoped<NasaDataService>();

        // ════════════════════════════════════════════════════════════
        // ──── Disiplinlerarası Hipotez Üretici Servisleri ────────────
        // ════════════════════════════════════════════════════════════

        // ──── Gemini API Ayarları ────
        services.Configure<GeminiApiSettings>(
            configuration.GetSection(GeminiApiSettings.SectionName));

        // ──── HttpClient Factory — Gemini AI ────
        services.AddHttpClient<IGeminiService, GeminiApiClient>(client =>
        {
            var geminiSettings = configuration
                .GetSection(GeminiApiSettings.SectionName)
                .Get<GeminiApiSettings>() ?? new GeminiApiSettings();

            client.BaseAddress = new Uri(geminiSettings.BaseUrl);
            client.DefaultRequestHeaders.Add("Accept", "application/json");
            client.Timeout = TimeSpan.FromSeconds(60); // LLM çağrıları uzun sürebilir
        })
        .AddPolicyHandler(ResiliencePolicies.GetRetryPolicy(2))
        .AddPolicyHandler(ResiliencePolicies.GetCircuitBreakerPolicy(3, 60));

        // ──── HttpClient Factory — NASA Exoplanet Archive ────
        services.AddHttpClient<IExoplanetService, ExoplanetApiClient>(client =>
        {
            client.BaseAddress = new Uri("https://exoplanetarchive.ipac.caltech.edu");
            client.DefaultRequestHeaders.Add("Accept", "application/json");
            client.Timeout = TimeSpan.FromSeconds(20);
        })
        .AddPolicyHandler(ResiliencePolicies.GetRetryPolicy(3))
        .AddPolicyHandler(ResiliencePolicies.GetCircuitBreakerPolicy(5, 30));

        // ──── Hipotez Ajan Servisi (Application katmanı) ────
        services.AddScoped<IHypothesisAgentService, CrossDisciplinaryHypothesisAgent>();

        return services;
    }
}
