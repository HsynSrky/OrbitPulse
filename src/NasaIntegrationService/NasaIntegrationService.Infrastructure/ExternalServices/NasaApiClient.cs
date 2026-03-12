using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NasaIntegrationService.Application.DTOs;
using NasaIntegrationService.Application.Interfaces;
using NasaIntegrationService.Domain.Entities;
using NasaIntegrationService.Infrastructure.Configuration;

namespace NasaIntegrationService.Infrastructure.ExternalServices;

/// <summary>
/// INasaApiService implementasyonu — HttpClient ile NASA API'ye senkron erişim sağlar.
/// </summary>
public class NasaApiClient : INasaApiService
{
    private readonly HttpClient _httpClient;
    private readonly NasaApiSettings _settings;
    private readonly ILogger<NasaApiClient> _logger;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public NasaApiClient(
        HttpClient httpClient,
        IOptions<NasaApiSettings> settings,
        ILogger<NasaApiClient> logger)
    {
        _httpClient = httpClient ?? throw new ArgumentNullException(nameof(httpClient));
        _settings = settings?.Value ?? throw new ArgumentNullException(nameof(settings));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    /// <inheritdoc />
    public async Task<ApodEntry> FetchApodAsync(DateOnly? date = null)
    {
        var dateParam = date?.ToString("yyyy-MM-dd")
                        ?? DateOnly.FromDateTime(DateTime.UtcNow).ToString("yyyy-MM-dd");

        var requestUrl = $"/planetary/apod?api_key={_settings.ApiKey}&date={dateParam}";

        _logger.LogInformation("NASA APOD API çağrılıyor: {Date}", dateParam);

        var response = await _httpClient.GetAsync(requestUrl);
        response.EnsureSuccessStatusCode();

        var apodDto = await response.Content.ReadFromJsonAsync<ApodDto>(JsonOptions)
                      ?? throw new InvalidOperationException("NASA APOD API boş yanıt döndü.");

        _logger.LogInformation("NASA APOD verisi başarıyla alındı: {Title}", apodDto.Title);

        return MapToApodEntry(apodDto);
    }

    /// <inheritdoc />
    public async Task<List<NeoAsteroid>> FetchAsteroidsAsync(DateOnly startDate, DateOnly endDate)
    {
        var start = startDate.ToString("yyyy-MM-dd");
        var end = endDate.ToString("yyyy-MM-dd");

        var requestUrl = $"/neo/rest/v1/feed?start_date={start}&end_date={end}&api_key={_settings.ApiKey}";

        _logger.LogInformation("NASA NeoWs API çağrılıyor: {Start} - {End}", start, end);

        var response = await _httpClient.GetAsync(requestUrl);
        response.EnsureSuccessStatusCode();

        var feedResponse = await response.Content.ReadFromJsonAsync<NeoWsFeedResponse>(JsonOptions)
                           ?? throw new InvalidOperationException("NASA NeoWs API boş yanıt döndü.");

        _logger.LogInformation("NASA NeoWs verisi alındı: {Count} asteroid", feedResponse.ElementCount);

        return MapToNeoAsteroids(feedResponse);
    }

    // ──── Mapping Yardımcıları ────

    private static ApodEntry MapToApodEntry(ApodDto dto)
    {
        var date = DateOnly.Parse(dto.Date);
        return new ApodEntry(
            date: date,
            title: dto.Title,
            explanation: dto.Explanation,
            url: dto.Url,
            hdUrl: dto.HdUrl,
            mediaType: dto.MediaType,
            copyright: dto.Copyright
        );
    }

    private static List<NeoAsteroid> MapToNeoAsteroids(NeoWsFeedResponse feed)
    {
        var result = new List<NeoAsteroid>();

        foreach (var (_, asteroids) in feed.NearEarthObjects)
        {
            foreach (var dto in asteroids)
            {
                var closeApproach = dto.CloseApproachData.FirstOrDefault();
                if (closeApproach is null) continue;

                var asteroid = new NeoAsteroid(
                    neoReferenceId: dto.NeoReferenceId,
                    name: dto.Name,
                    absoluteMagnitude: dto.AbsoluteMagnitudeH,
                    estimatedDiameterMinKm: dto.EstimatedDiameter.Kilometers.EstimatedDiameterMin,
                    estimatedDiameterMaxKm: dto.EstimatedDiameter.Kilometers.EstimatedDiameterMax,
                    isPotentiallyHazardous: dto.IsPotentiallyHazardous,
                    closeApproachDate: DateOnly.Parse(closeApproach.CloseApproachDate),
                    relativeVelocityKmPerSec: double.Parse(closeApproach.RelativeVelocity.KilometersPerSecond,
                        System.Globalization.CultureInfo.InvariantCulture),
                    missDistanceKm: double.Parse(closeApproach.MissDistance.Kilometers,
                        System.Globalization.CultureInfo.InvariantCulture)
                );

                result.Add(asteroid);
            }
        }

        return result;
    }
}
