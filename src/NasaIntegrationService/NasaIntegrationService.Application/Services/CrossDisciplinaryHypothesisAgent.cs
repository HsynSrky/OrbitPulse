using Microsoft.Extensions.Logging;
using NasaIntegrationService.Application.DTOs;
using NasaIntegrationService.Application.Interfaces;

namespace NasaIntegrationService.Application.Services;

/// <summary>
/// Disiplinlerarası Hipotez Ajanı.
/// Ötegezegen verilerini kullanarak astrobiyoloji + biyoteknoloji
/// kesişiminde çapraz disiplinli araştırma hipotezleri üretir.
/// 
/// SOLID:
/// - SRP: Sadece prompt kurgusu ve koordinasyon sorumluluğu.
/// - OCP: Yeni disiplin çiftleri eklemek için strateji deseni kullanılabilir.
/// - DIP: IExoplanetService arayüzüne bağımlı, implementasyona değil.
/// </summary>
public sealed class CrossDisciplinaryHypothesisAgent : IHypothesisAgentService
{
    private readonly IExoplanetService _exoplanetService;
    private readonly IGeminiService _gemini;
    private readonly ILogger<CrossDisciplinaryHypothesisAgent> _logger;

    public CrossDisciplinaryHypothesisAgent(
        IExoplanetService exoplanetService,
        IGeminiService gemini,
        ILogger<CrossDisciplinaryHypothesisAgent> logger)
    {
        _exoplanetService = exoplanetService;
        _gemini = gemini;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<HypothesisResponseDto> GenerateHypothesisAsync(
        string planetName,
        CancellationToken ct = default)
    {
        _logger.LogInformation("Hipotez üretimi başlatıldı: {Planet}", planetName);

        // 1. Gezegen verisini getir
        var planet = await _exoplanetService.GetExoplanetByNameAsync(planetName)
                     ?? (await _exoplanetService.GetExoplanetsAsync(1)).FirstOrDefault();

        if (planet is null)
        {
            return new HypothesisResponseDto
            {
                PlanetName = planetName,
                GeneratedHypothesis = "Gezegen verisi bulunamadı.",
                Source = "Error",
                ConfidenceTag = "LOW"
            };
        }

        // 2. Prompt kurgula
        var prompt = BuildPrompt(planet);

        // 3. Gemini'ye gönder
        var hypothesis = await _gemini.GenerateTextAsync(prompt, ct);

        // 4. Güven etiketini hesapla
        var confidence = DetermineConfidence(planet);

        return new HypothesisResponseDto
        {
            PlanetName = planet.PlanetName,
            ExoplanetData = planet,
            Prompt = prompt,
            GeneratedHypothesis = hypothesis,
            Source = "Gemini 1.5 Flash",
            ConfidenceTag = confidence,
            GeneratedAt = DateTimeOffset.UtcNow
        };
    }

    /// <inheritdoc />
    public async Task<List<HypothesisResponseDto>> GenerateBatchAsync(
        int count = 3,
        CancellationToken ct = default)
    {
        var planets = await _exoplanetService.GetExoplanetsAsync(count);
        var tasks = planets
            .Take(count)
            .Select(p => GenerateHypothesisAsync(p.PlanetName, ct));

        var results = await Task.WhenAll(tasks);
        return results.ToList();
    }

    // ── Prompt Kurgusu ─────────────────────────────────────────────
    /// <summary>
    /// Astronomik verileri astrobiyoloji + genetik lens üzerinden
    /// hipotez üretecek bir prompt'a dönüştürür.
    /// </summary>
    private static string BuildPrompt(ExoplanetDto p)
    {
        var radiation = p.RadiationLevelWm2.HasValue
            ? $"{p.RadiationLevelWm2.Value:F0} W/m² (Dünya: 1361 W/m²)"
            : "bilinmiyor";

        var pressure = p.SurfacePressureBar.HasValue
            ? $"{p.SurfacePressureBar.Value:F2} bar (Dünya: 1.0 bar)"
            : "bilinmiyor";

        var temp = p.EquilibriumTempK.HasValue
            ? $"{p.EquilibriumTempK.Value:F1} K ({p.EquilibriumTempK.Value - 273.15:F1}°C)"
            : "bilinmiyor";

        var dist = p.DistanceLightYears.HasValue
            ? $"{p.DistanceLightYears.Value:F1} ışık yılı"
            : "bilinmiyor";

        return $"""
                Sen bir astrobiyoloji ve uzay biyoteknolojisi uzmanısın.
                Aşağıdaki ötegezegen verilerini incele ve çapraz disiplinli
                (uzay bilimleri + biyoteknoloji/genetik) özgün araştırma hipotezleri üret.

                ## Gezegen Verileri
                Gezegen: {p.PlanetName}
                Ana Yıldız: {p.HostStar ?? "bilinmiyor"}
                Keşif Yöntemi: {p.DiscoveryMethod ?? "bilinmiyor"}
                Yıldıza Uzaklık: {dist}
                Denge Sıcaklığı: {temp}
                Radyasyon Maruziyeti: {radiation}
                Atmosfer Tipi: {p.AtmosphereType}
                Yüzey Basıncı: {pressure}
                Yarıçap (Dünya = 1): {p.RadiusEarth?.ToString("F2") ?? "bilinmiyor"} R⊕
                Kütle (Dünya = 1): {p.MassEarth?.ToString("F2") ?? "bilinmiyor"} M⊕
                Habitabilite Skoru: {p.HabitabilityScore?.ToString("F1") ?? "bilinmiyor"}/100

                ## Üretilecek Hipotezler
                Lütfen şu formatta 3 özgün, test edilebilir hipotez üret:

                1. **DNA Onarım & Mutasyon Adaptasyonu**: Bu gezegendeki radyasyon ({radiation})
                   ve atmosferik koşullar altında, DNA onarım mekanizmaları nasıl evrimleşirdi?
                   Hangi gen ailelerinin aşırı eksprese edilmesi beklenir?

                2. **Hücresel Yapısal Adaptasyon**: {pressure} basınç ve {temp} sıcaklıkta
                   hücre zarı ve protein yapıları nasıl adapte olurdu? Termofilik veya
                   psikrofilik metabolizmayla ne bağlantısı olabilir?

                3. **Biyobelirteç & Biyoişaret**: Bu gezegendeki olası yaşam formlarının
                   üretebileceği tespit edilebilir kimyasal veya spektroskopik biyoişaretler
                   neler olabilir? James Webb Uzay Teleskobu bu sinyalleri nasıl tespit edebilir?

                Her hipotez için:
                - Temel bilimsel mantığı açıkla (2-3 cümle)
                - Dünya'daki karşılaştırmalı organizma veya süreç öner
                - Hipotezi test edecek spesifik bir deney tasarımı öner
                - Hipotezin zayıf noktasını belirt

                Yanıtını Türkçe ver ve bilimsel terminolojiyi doğru kullan.
                """;
    }

    // ── Güven Etiketi Hesabı ───────────────────────────────────────
    private static string DetermineConfidence(ExoplanetDto planet)
    {
        var score = planet.HabitabilityScore ?? 50;
        var hasAtmo = planet.AtmosphereType != "Unknown";
        var hasRad = planet.RadiationLevelWm2.HasValue;

        var dataQuality = (hasAtmo ? 1 : 0) + (hasRad ? 1 : 0);

        if (score > 80 && dataQuality == 2) return "HIGH";
        if (score > 60 || dataQuality >= 1) return "MEDIUM";
        return "LOW";
    }
}
