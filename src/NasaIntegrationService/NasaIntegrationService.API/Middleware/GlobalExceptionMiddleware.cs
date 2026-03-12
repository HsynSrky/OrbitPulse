using System.Net;
using System.Text.Json;

namespace NasaIntegrationService.API.Middleware;

/// <summary>
/// Global Exception Handling Middleware.
/// Tüm unhandled exception'ları yakalar, loglar ve
/// frontend'e güvenli bir standart JSON hata yanıtı döner.
/// Stack trace ASLA dışarı sızdırılmaz.
/// </summary>
public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;
    private readonly IHostEnvironment _env;

    public GlobalExceptionMiddleware(
        RequestDelegate next,
        ILogger<GlobalExceptionMiddleware> logger,
        IHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "🔥 Unhandled Exception | {Method} {Path} | TraceId: {TraceId}",
                context.Request.Method,
                context.Request.Path,
                context.TraceIdentifier);

            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/json";

        var (statusCode, title) = exception switch
        {
            ArgumentNullException => (HttpStatusCode.BadRequest, "Eksik parametre"),
            ArgumentException => (HttpStatusCode.BadRequest, "Geçersiz parametre"),
            KeyNotFoundException => (HttpStatusCode.NotFound, "Kaynak bulunamadı"),
            UnauthorizedAccessException => (HttpStatusCode.Unauthorized, "Yetkisiz erişim"),
            TimeoutException => (HttpStatusCode.GatewayTimeout, "Dış servis zaman aşımı"),
            HttpRequestException => (HttpStatusCode.BadGateway, "Dış servis erişim hatası"),
            _ => (HttpStatusCode.InternalServerError, "Sunucu hatası")
        };

        context.Response.StatusCode = (int)statusCode;

        var errorResponse = new
        {
            status = (int)statusCode,
            title,
            traceId = context.TraceIdentifier,
            // Development'ta detay göster, production'da gizle
            detail = _env.IsDevelopment() ? exception.Message : null,
            timestamp = DateTimeOffset.UtcNow
        };

        var json = JsonSerializer.Serialize(errorResponse, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
        });

        await context.Response.WriteAsync(json);
    }
}

/// <summary>
/// IApplicationBuilder extension metodu.
/// </summary>
public static class GlobalExceptionMiddlewareExtensions
{
    public static IApplicationBuilder UseGlobalExceptionHandling(this IApplicationBuilder app)
    {
        return app.UseMiddleware<GlobalExceptionMiddleware>();
    }
}
