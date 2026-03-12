using Microsoft.AspNetCore.Mvc;
using NasaIntegrationService.Application.Interfaces;

namespace NasaIntegrationService.API.Controllers;

/// <summary>
/// Disiplinlerarası Hipotez Üretici REST API Controller.
/// Ötegezegen verileri + Gemini AI → astrobiyolojik hipotez JSON.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public class HypothesisController : ControllerBase
{
    private readonly IHypothesisAgentService _hypothesisAgent;
    private readonly IExoplanetService _exoplanetService;
    private readonly ILogger<HypothesisController> _logger;

    public HypothesisController(
        IHypothesisAgentService hypothesisAgent,
        IExoplanetService exoplanetService,
        ILogger<HypothesisController> logger)
    {
        _hypothesisAgent = hypothesisAgent;
        _exoplanetService = exoplanetService;
        _logger = logger;
    }

    // ── GET /api/hypothesis/exoplanets ────────────────────────────
    /// <summary>
    /// NASA Exoplanet Archive'den ötegezegen listesini döndürür.
    /// Astrobiyolojik veri (radyasyon, atmosfer, habitabilite) içerir.
    /// </summary>
    /// <param name="count">Döndürülecek gezegen sayısı (1-20). Varsayılan: 10.</param>
    [HttpGet("exoplanets")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetExoplanets([FromQuery] int count = 10)
    {
        if (count < 1 || count > 20)
            return BadRequest(new { error = "count 1-20 arasında olmalıdır." });

        try
        {
            _logger.LogInformation("Ötegezegen listesi isteniyor (count={Count})", count);
            var planets = await _exoplanetService.GetExoplanetsAsync(count);

            return Ok(new
            {
                Count = planets.Count,
                Exoplanets = planets
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ötegezegen listesi alınırken hata");
            return StatusCode(500, new { error = "Beklenmeyen hata.", detail = ex.Message });
        }
    }

    // ── GET /api/hypothesis/generate ──────────────────────────────
    /// <summary>
    /// Belirtilen gezegen için Gemini tabanlı astrobiyolojik hipotez üretir.
    /// Yanıt: PlanetName, ExoplanetData, Prompt, GeneratedHypothesis, ConfidenceTag
    /// </summary>
    /// <param name="planet">Gezegen adı (örn: Kepler-442b). Boş bırakılırsa en uygun gezegen seçilir.</param>
    [HttpGet("generate")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GenerateHypothesis(
        [FromQuery] string? planet,
        CancellationToken ct)
    {
        try
        {
            // Gezegen adı verilmediyse en yüksek habitabilite skorluyonu al
            string targetPlanet = planet?.Trim() is { Length: > 0 } p
                ? p
                : (await _exoplanetService.GetExoplanetsAsync(1)).FirstOrDefault()?.PlanetName
                  ?? "TRAPPIST-1e";

            _logger.LogInformation("Hipotez üretimi: {Planet}", targetPlanet);
            var result = await _hypothesisAgent.GenerateHypothesisAsync(targetPlanet, ct);

            if (result.ConfidenceTag == "LOW" && result.GeneratedHypothesis == "Gezegen verisi bulunamadı.")
                return NotFound(new { error = $"'{targetPlanet}' için veri bulunamadı." });

            return Ok(result);
        }
        catch (OperationCanceledException)
        {
            return StatusCode(499, new { error = "İstek iptal edildi." });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Hipotez üretimi sırasında hata");
            return StatusCode(500, new { error = "Beklenmeyen hata.", detail = ex.Message });
        }
    }

    // ── GET /api/hypothesis/generate-batch ────────────────────────
    /// <summary>
    /// Birden fazla gezegen için paralel hipotez üretir.
    /// </summary>
    /// <param name="count">Üretilecek hipotez sayısı (1-5). Varsayılan: 3.</param>
    [HttpGet("generate-batch")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GenerateBatch(
        [FromQuery] int count = 3,
        CancellationToken ct = default)
    {
        if (count < 1 || count > 5)
            return BadRequest(new
            {
                error = "count 1-5 arasında olmalıdır (LLM maliyet sınırı)."
            });

        try
        {
            _logger.LogInformation("Toplu hipotez üretimi başlatıldı: {Count} gezegen", count);
            var results = await _hypothesisAgent.GenerateBatchAsync(count, ct);

            return Ok(new
            {
                Count = results.Count,
                GeneratedAt = DateTimeOffset.UtcNow,
                Hypotheses = results.Select(h => new
                {
                    h.PlanetName,
                    h.ConfidenceTag,
                    h.Source,
                    h.GeneratedAt,
                    // Özet — tam metin ExoplanetData ile birlikte
                    HypothesisSummary = h.GeneratedHypothesis.Length > 300
                        ? h.GeneratedHypothesis[..300] + "..."
                        : h.GeneratedHypothesis,
                    h.ExoplanetData,
                    h.Disclaimer
                })
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Toplu hipotez üretimi sırasında hata");
            return StatusCode(500, new { error = "Beklenmeyen hata.", detail = ex.Message });
        }
    }
}
