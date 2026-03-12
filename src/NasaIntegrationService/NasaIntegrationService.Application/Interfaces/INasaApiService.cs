using NasaIntegrationService.Domain.Entities;

namespace NasaIntegrationService.Application.Interfaces;

/// <summary>
/// NASA dış API'lerine erişim sağlayan servis arayüzü.
/// Infrastructure katmanında HttpClient ile implemente edilir.
/// </summary>
public interface INasaApiService
{
    /// <summary>
    /// NASA APOD (Astronomy Picture of the Day) verisini çeker.
    /// </summary>
    /// <param name="date">İstenen tarih. Null ise bugünün verisi çekilir.</param>
    Task<ApodEntry> FetchApodAsync(DateOnly? date = null);

    /// <summary>
    /// NASA NeoWs (Near Earth Object Web Service) asteroid verilerini çeker.
    /// </summary>
    /// <param name="startDate">Başlangıç tarihi.</param>
    /// <param name="endDate">Bitiş tarihi.</param>
    Task<List<NeoAsteroid>> FetchAsteroidsAsync(DateOnly startDate, DateOnly endDate);
}
