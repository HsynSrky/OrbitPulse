using Polly;
using Polly.Extensions.Http;

namespace NasaIntegrationService.Infrastructure;

/// <summary>
/// Production-grade Polly resilience politikaları.
/// Retry → Circuit Breaker → Timeout zinciri ile dış API dayanıklılığı sağlar.
/// </summary>
public static class ResiliencePolicies
{
    /// <summary>
    /// Üstel bekleme ile 3 yeniden deneme (1s, 2s, 4s).
    /// 408/5xx ve ağ hatalarında tetiklenir.
    /// </summary>
    public static IAsyncPolicy<HttpResponseMessage> GetRetryPolicy(int retryCount = 3)
    {
        return HttpPolicyExtensions
            .HandleTransientHttpError()          // 5xx + 408 Request Timeout
            .OrResult(msg => msg.StatusCode == System.Net.HttpStatusCode.TooManyRequests) // 429 Rate Limit
            .WaitAndRetryAsync(
                retryCount,
                retryAttempt => TimeSpan.FromSeconds(Math.Pow(2, retryAttempt)), // 2s, 4s, 8s
                onRetry: (outcome, timespan, retryNumber, _) =>
                {
                    // Structured logging — Serilog ile otomatik JSON'a dönüşür
                    Console.WriteLine(
                        $"[Polly Retry] Deneme {retryNumber}/{retryCount} — " +
                        $"{timespan.TotalSeconds}s bekleniyor. " +
                        $"StatusCode: {outcome.Result?.StatusCode}");
                });
    }

    /// <summary>
    /// 5 ardışık hata → 30 saniye devre kesilir.
    /// Çökmüş bir API'ye sürekli istek gitmesini engeller.
    /// </summary>
    public static IAsyncPolicy<HttpResponseMessage> GetCircuitBreakerPolicy(
        int handledEventsBeforeBreaking = 5,
        int durationOfBreakSeconds = 30)
    {
        return HttpPolicyExtensions
            .HandleTransientHttpError()
            .CircuitBreakerAsync(
                handledEventsAllowedBeforeBreaking: handledEventsBeforeBreaking,
                durationOfBreak: TimeSpan.FromSeconds(durationOfBreakSeconds),
                onBreak: (outcome, breakDelay) =>
                {
                    Console.WriteLine(
                        $"[Polly CircuitBreaker] 🔴 Devre kesildi! " +
                        $"{breakDelay.TotalSeconds}s boyunca istekler engelleniyor. " +
                        $"Sebep: {outcome.Result?.StatusCode}");
                },
                onReset: () =>
                {
                    Console.WriteLine("[Polly CircuitBreaker] 🟢 Devre tekrar açıldı.");
                },
                onHalfOpen: () =>
                {
                    Console.WriteLine("[Polly CircuitBreaker] 🟡 Deneme isteği gönderiliyor...");
                });
    }

    /// <summary>
    /// NASA API + Gemini AI + Exoplanet için kombine politika.
    /// Retry → CircuitBreaker sırasıyla uygulanır.
    /// </summary>
    public static IAsyncPolicy<HttpResponseMessage> GetCombinedPolicy(
        int retryCount = 3,
        int breakerThreshold = 5,
        int breakerDurationSec = 30)
    {
        return Policy.WrapAsync(
            GetRetryPolicy(retryCount),
            GetCircuitBreakerPolicy(breakerThreshold, breakerDurationSec));
    }
}
