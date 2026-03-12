using NasaIntegrationService.Infrastructure;
using NasaIntegrationService.Infrastructure.Persistence;
using NasaIntegrationService.API.Hubs;
using NasaIntegrationService.API.Workers;
using NasaIntegrationService.API.Middleware;
using Microsoft.EntityFrameworkCore;
using Serilog;
using Serilog.Events;
using Serilog.Formatting.Json;

// ═══════════════════════════════════════════════════════════════════════
//  OrbitPulse — NASA Integration Service (Production-Grade)
// ═══════════════════════════════════════════════════════════════════════

// ──── Serilog Bootstrap Logger (uygulama başlamadan önceki hatalar için) ────
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Information()
    .MinimumLevel.Override("Microsoft.AspNetCore", LogEventLevel.Warning)
    .MinimumLevel.Override("Microsoft.EntityFrameworkCore", LogEventLevel.Warning)
    .WriteTo.Console(new JsonFormatter())
    .WriteTo.File(
        path: "logs/orbitpulse-.log",
        rollingInterval: RollingInterval.Day,
        retainedFileCountLimit: 30,
        outputTemplate: "[{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz}] [{Level:u3}] {Message:lj} {Properties:j}{NewLine}{Exception}")
    .Enrich.FromLogContext()
    .CreateLogger();

try
{
    Log.Information("🚀 OrbitPulse NASA Integration Service başlatılıyor...");

    var builder = WebApplication.CreateBuilder(args);

    // ──── Serilog'u ASP.NET Core'a bağla ────
    builder.Host.UseSerilog();

    // ──── Servis Kayıtları ────
    builder.Services.AddControllers();
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(options =>
    {
        options.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
        {
            Title = "NASA Integration Service API",
            Version = "v1",
            Description = "NASA açık API'lerinden veri çeken ve PostgreSQL'e kaydeden mikroservis."
        });
    });

    // Infrastructure katmanı DI kayıtları (DbContext, HttpClient + Polly, Repository, Service)
    builder.Services.AddInfrastructureServices(builder.Configuration);

    // ──── Health Checks (PostgreSQL + Self) ────
    var connString = builder.Configuration.GetConnectionString("NasaDb");
    builder.Services.AddHealthChecks()
        .AddNpgSql(connString ?? "", name: "postgresql", tags: ["db", "ready"]);

    // ──── SignalR ────
    builder.Services.AddSignalR(options =>
    {
        options.EnableDetailedErrors = builder.Environment.IsDevelopment();
        options.KeepAliveInterval = TimeSpan.FromSeconds(10);
        options.ClientTimeoutInterval = TimeSpan.FromSeconds(30);
        options.MaximumReceiveMessageSize = 64 * 1024; // 64KB limit
    });

    // ──── Arka Plan Telemetri Servisi ────
    builder.Services.AddHostedService<TelemetryWorker>();

    // ──── CORS — Production Sıkılaştırması ────
    // İzin verilen origin'ler environment variable'dan okunur
    var allowedOrigins = builder.Configuration
        .GetValue<string>("AllowedOrigins")?
        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        ?? new[]
        {
            "http://localhost:3000",
            "http://localhost:5173",
            "http://localhost:5174",
            "http://localhost",
            "http://frontend-app",
            "http://frontend-app:80"
        };

    builder.Services.AddCors(options =>
    {
        options.AddPolicy("Production", policy =>
            policy.WithOrigins(allowedOrigins)
                  .AllowAnyMethod()
                  .AllowAnyHeader()
                  .AllowCredentials());

        // ⚠️ DefaultPolicy KALDIRILDI — sadece tanımlı origin'ler kabul edilir
    });

    var app = builder.Build();

    // ═══════════════════════════════════════════════════════════════════
    //  Middleware Pipeline (SIRA ÖNEMLİ!)
    // ═══════════════════════════════════════════════════════════════════

    // 1️⃣ Global Exception Handler — en dışta, tüm hataları yakalar
    app.UseGlobalExceptionHandling();

    // 2️⃣ Security Headers — OWASP güvenlik başlıkları
    app.UseSecurityHeaders();

    // 3️⃣ Serilog HTTP Request Logging — her isteği loglar
    app.UseSerilogRequestLogging(options =>
    {
        options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} → {StatusCode} in {Elapsed:0.0000}ms";
        options.EnrichDiagnosticContext = (diagnosticContext, httpContext) =>
        {
            diagnosticContext.Set("RequestHost", httpContext.Request.Host.Value);
            diagnosticContext.Set("UserAgent", httpContext.Request.Headers.UserAgent.ToString());
        };
    });

    // 4️⃣ Swagger (sadece Development)
    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI(c =>
        {
            c.SwaggerEndpoint("/swagger/v1/swagger.json", "NASA Integration Service v1");
            c.RoutePrefix = string.Empty;
        });
    }

    // 5️⃣ CORS — Production politikası
    app.UseCors("Production");

    app.UseAuthorization();
    app.MapControllers();

    // ──── Health Check Endpoint'leri ────
    app.MapHealthChecks("/health");
    app.MapHealthChecks("/health/ready", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
    {
        Predicate = check => check.Tags.Contains("ready")
    });

    // ──── SignalR Hub Endpoint ────
    app.MapHub<SpaceTelemetryHub>("/telemetryHub");

    // ──── Veritabanını otomatik oluştur ────
    try
    {
        using var scope = app.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<NasaDbContext>();
        Log.Information("Veritabanı bağlantısı kontrol ediliyor...");
        await dbContext.Database.EnsureCreatedAsync();
        Log.Information("✅ Veritabanı hazır.");
    }
    catch (Exception ex)
    {
        Log.Warning(ex, "⚠️ Veritabanına bağlanılamadı. API çalışmaya devam edecek ancak DB işlemleri başarısız olabilir.");
    }

    Log.Information("🟢 OrbitPulse NASA Integration Service başarıyla başlatıldı.");
    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "💀 OrbitPulse başlatma sırasında kritik hata!");
}
finally
{
    Log.CloseAndFlush();
}
