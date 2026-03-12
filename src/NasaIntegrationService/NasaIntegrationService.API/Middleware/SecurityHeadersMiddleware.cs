namespace NasaIntegrationService.API.Middleware;

/// <summary>
/// Production güvenlik başlıkları middleware'i.
/// OWASP tavsiyelerine uygun HTTP güvenlik başlıklarını her yanıta ekler.
/// </summary>
public class SecurityHeadersMiddleware
{
    private readonly RequestDelegate _next;

    public SecurityHeadersMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        // ── Clickjacking koruması ──
        context.Response.Headers["X-Frame-Options"] = "DENY";

        // ── MIME type sniffing koruması ──
        context.Response.Headers["X-Content-Type-Options"] = "nosniff";

        // ── XSS koruması (eski tarayıcılar için) ──
        context.Response.Headers["X-XSS-Protection"] = "1; mode=block";

        // ── Referrer politikası ──
        context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";

        // ── İçerik güvenlik politikası (temel) ──
        context.Response.Headers["Content-Security-Policy"] =
            "default-src 'self'; " +
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
            "style-src 'self' 'unsafe-inline'; " +
            "img-src 'self' data: https:; " +
            "connect-src 'self' wss: ws: https://api.nasa.gov https://generativelanguage.googleapis.com; " +
            "font-src 'self' https://fonts.gstatic.com; " +
            "frame-src 'self' https://www.youtube.com;";

        // ── Tarayıcıya HTTPS zorunluluğu bildirimi (HSTS) ──
        // Not: Sadece HTTPS aktifse anlamlıdır
        context.Response.Headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";

        // ── İzin politikası (mikrofon, kamera vb.) ──
        context.Response.Headers["Permissions-Policy"] =
            "camera=(), microphone=(), geolocation=(), payment=()";

        await _next(context);
    }
}

/// <summary>
/// IApplicationBuilder extension metodu.
/// </summary>
public static class SecurityHeadersMiddlewareExtensions
{
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app)
    {
        return app.UseMiddleware<SecurityHeadersMiddleware>();
    }
}
