using Microsoft.AspNetCore.Mvc;
using NasaIntegrationService.Application.Services;

namespace NasaIntegrationService.API.Controllers;

/// <summary>
/// NASA verileriyle etkileşim sağlayan REST API controller.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class NasaDataController : ControllerBase
{
    private readonly NasaDataService _nasaDataService;
    private readonly ILogger<NasaDataController> _logger;

    public NasaDataController(NasaDataService nasaDataService, ILogger<NasaDataController> logger)
    {
        _nasaDataService = nasaDataService;
        _logger = logger;
    }

    /// <summary>
    /// NASA APOD verisini çeker ve veritabanına kaydeder.
    /// </summary>
    /// <param name="date">İstenen tarih (yyyy-MM-dd formatında, opsiyonel).</param>
    [HttpGet("apod")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> FetchApod([FromQuery] string? date = null)
    {
        try
        {
            DateOnly? targetDate = date is not null ? DateOnly.Parse(date) : null;

            _logger.LogInformation("APOD verisi isteniyor: {Date}", date ?? "bugün");

            var result = await _nasaDataService.FetchAndSaveApodAsync(targetDate);

            return Ok(new
            {
                result.Id,
                Date = result.Date.ToString("yyyy-MM-dd"),
                result.Title,
                result.Explanation,
                result.Url,
                result.HdUrl,
                result.MediaType,
                result.Copyright,
                result.FetchedAt
            });
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "NASA APOD API çağrısı başarısız oldu");
            return StatusCode(502, new { error = "NASA API'ye erişilemedi.", detail = ex.Message });
        }
        catch (FormatException ex)
        {
            _logger.LogWarning(ex, "Geçersiz tarih formatı: {Date}", date);
            return BadRequest(new { error = "Geçersiz tarih formatı. yyyy-MM-dd kullanın.", detail = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "APOD verisi alınırken beklenmeyen hata");
            return StatusCode(500, new { error = "Beklenmeyen bir hata oluştu.", detail = ex.Message });
        }
    }

    /// <summary>
    /// NASA NeoWs asteroid verilerini çeker ve veritabanına kaydeder.
    /// </summary>
    /// <param name="startDate">Başlangıç tarihi (yyyy-MM-dd).</param>
    /// <param name="endDate">Bitiş tarihi (yyyy-MM-dd).</param>
    [HttpGet("asteroids")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> FetchAsteroids(
        [FromQuery] string startDate,
        [FromQuery] string endDate)
    {
        try
        {
            var start = DateOnly.Parse(startDate);
            var end = DateOnly.Parse(endDate);

            if (end < start)
                return BadRequest(new { error = "Bitiş tarihi başlangıç tarihinden önce olamaz." });

            if (end.DayNumber - start.DayNumber > 7)
                return BadRequest(new { error = "NASA NeoWs API en fazla 7 günlük aralık destekler." });

            _logger.LogInformation("Asteroid verisi isteniyor: {Start} - {End}", startDate, endDate);

            var results = await _nasaDataService.FetchAndSaveAsteroidsAsync(start, end);

            return Ok(new
            {
                Count = results.Count,
                Asteroids = results.Select(a => new
                {
                    a.Id,
                    a.NeoReferenceId,
                    a.Name,
                    a.AbsoluteMagnitude,
                    a.EstimatedDiameterMinKm,
                    a.EstimatedDiameterMaxKm,
                    a.IsPotentiallyHazardous,
                    CloseApproachDate = a.CloseApproachDate.ToString("yyyy-MM-dd"),
                    a.RelativeVelocityKmPerSec,
                    a.MissDistanceKm,
                    a.FetchedAt
                })
            });
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "NASA NeoWs API çağrısı başarısız oldu");
            return StatusCode(502, new { error = "NASA API'ye erişilemedi.", detail = ex.Message });
        }
        catch (FormatException ex)
        {
            _logger.LogWarning(ex, "Geçersiz tarih formatı");
            return BadRequest(new { error = "Geçersiz tarih formatı. yyyy-MM-dd kullanın.", detail = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Asteroid verisi alınırken beklenmeyen hata");
            return StatusCode(500, new { error = "Beklenmeyen bir hata oluştu.", detail = ex.Message });
        }
    }

    /// <summary>
    /// Veritabanındaki tüm APOD kayıtlarını listeler.
    /// </summary>
    [HttpGet("apod/history")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetApodHistory()
    {
        var history = await _nasaDataService.GetApodHistoryAsync();
        return Ok(history.Select(a => new
        {
            a.Id,
            Date = a.Date.ToString("yyyy-MM-dd"),
            a.Title,
            a.Url,
            a.MediaType,
            a.FetchedAt
        }));
    }

    /// <summary>
    /// Veritabanındaki tüm asteroid kayıtlarını listeler.
    /// </summary>
    [HttpGet("asteroids/history")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAsteroidHistory()
    {
        var history = await _nasaDataService.GetAsteroidHistoryAsync();
        return Ok(new
        {
            Count = history.Count,
            Asteroids = history.Select(a => new
            {
                a.Id,
                a.NeoReferenceId,
                a.Name,
                a.IsPotentiallyHazardous,
                CloseApproachDate = a.CloseApproachDate.ToString("yyyy-MM-dd"),
                a.MissDistanceKm,
                a.FetchedAt
            })
        });
    }
}
