using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NasaIntegrationService.Application.Interfaces;
using NasaIntegrationService.Infrastructure.Configuration;

namespace NasaIntegrationService.Infrastructure.ExternalServices;

/// <summary>
/// Google Gemini API ile iletişim kuran HTTP istemcisi.
/// Prompt'u Gemini'ye gönderir ve yanıtı sadeleştirilmiş metin olarak döndürür.
/// </summary>
public sealed class GeminiApiClient : IGeminiService
{
    private readonly HttpClient _http;
    private readonly GeminiApiSettings _settings;
    private readonly ILogger<GeminiApiClient> _logger;

    public GeminiApiClient(
        HttpClient http,
        IOptions<GeminiApiSettings> settings,
        ILogger<GeminiApiClient> logger)
    {
        _http = http;
        _settings = settings.Value;
        _logger = logger;
    }

    /// <summary>
    /// Verilen prompt'u Gemini modeline gönderir ve metin yanıtı alır.
    /// </summary>
    /// <param name="prompt">LLM'e gönderilecek tam prompt</param>
    /// <param name="ct">İptal token</param>
    public async Task<string> GenerateTextAsync(string prompt, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_settings.ApiKey))
        {
            _logger.LogWarning("GeminiApi:ApiKey yapılandırılmamış, mock yanıt döndürülüyor");
            return GenerateMockHypothesis(prompt);
        }

        // Gemini REST API endpoint
        // POST /v1beta/models/{model}:generateContent?key={apiKey}
        var endpoint = $"{_settings.BaseUrl}/v1beta/models/{_settings.Model}" +
                       $":generateContent?key={_settings.ApiKey}";

        var requestBody = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[]
                    {
                        new { text = prompt }
                    }
                }
            },
            generationConfig = new
            {
                temperature = _settings.Temperature,
                maxOutputTokens = _settings.MaxOutputTokens,
                topP = 0.9,
                topK = 40
            }
        };

        var json = JsonSerializer.Serialize(requestBody);
        var content = new StringContent(json, Encoding.UTF8, "application/json");

        try
        {
            _logger.LogInformation("Gemini API isteği gönderiliyor (model: {Model})", _settings.Model);
            var response = await _http.PostAsync(endpoint, content, ct);
            response.EnsureSuccessStatusCode();

            var responseJson = await response.Content.ReadAsStringAsync(ct);
            return ExtractText(responseJson);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Gemini API hatası — mock hipotez döndürülüyor");
            return GenerateMockHypothesis(prompt);
        }
    }

    // ── JSON Parser ────────────────────────────────────────────────
    private static string ExtractText(string responseJson)
    {
        using var doc = JsonDocument.Parse(responseJson);
        var root = doc.RootElement;

        // Gemini response: { candidates: [{ content: { parts: [{ text: "..." }] } }] }
        if (root.TryGetProperty("candidates", out var candidates) &&
            candidates.GetArrayLength() > 0)
        {
            var first = candidates[0];
            if (first.TryGetProperty("content", out var content) &&
                content.TryGetProperty("parts", out var parts) &&
                parts.GetArrayLength() > 0 &&
                parts[0].TryGetProperty("text", out var text))
            {
                return text.GetString() ?? "Yanıt boş.";
            }
        }

        return "Gemini yanıtı işlenemedi.";
    }

    // ── Mock Hipotez (API erişim yoksa) ───────────────────────────
    private static string GenerateMockHypothesis(string prompt)
    {
        // Prompt içinden gezegen ismini basit regex ile çıkar
        var planetMatch = System.Text.RegularExpressions.Regex.Match(
            prompt, @"Gezegen:\s*(.+?)[\n,]");
        var planet = planetMatch.Success ? planetMatch.Groups[1].Value.Trim() : "bilinmeyen gezegen";

        return $"""
                **[MOCK — Gemini API key yapılandırılmamış]**

                ## {planet} için Astrobiyolojik Hipotez

                ### Hipotez 1 — DNA Onarım Mekanizmaları
                Bu gezegendeki yüksek UV ve kozmik radyasyon seviyelerinde, hipotez edilen
                organizmalar **fotoliaz benzeri enzim ailelerini** çoklu kopya olarak eksprese
                edebilir. Dünya'daki *Deinococcus radiodurans* bakterisine benzer biçimde,
                rekombinasyon onarım yolakları (RecA ortolojları) aşırı düzenlenmiş olabilir.

                ### Hipotez 2 — Hücresel Adaptasyon
                Atmosferik basıncın Dünya'dan farklı olduğu bu ortamda, hücre zarı yapısı
                **arke tipi eter bağlı lipidler** ile stabilize edilmiş olabilir. Bu, yüksek
                basınç ve sıcaklık değişimlerine karşı direnç sağlar.

                ### Hipotez 3 — Biyobelirteçler
                Gezegen atmosferinde **O₂ + CH₄ eş‐varlığı** biyojenik kökenin güçlü göstergesi
                olabilir. Bu kimyasal dengesizlik, foto-sentez benzeri metabolizmaların
                aktif olabileceğine işaret eder.

                ---
                *Bu hipotez mock verilerle üretilmiştir. Gerçek analiz için Gemini API key ekleyin.*
                """;
    }
}
