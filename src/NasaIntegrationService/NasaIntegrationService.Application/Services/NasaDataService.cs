using NasaIntegrationService.Application.Interfaces;
using NasaIntegrationService.Domain.Entities;

namespace NasaIntegrationService.Application.Services;

/// <summary>
/// NASA verilerini çekme ve veritabanına kaydetme iş mantığını yöneten servis.
/// Use Case / Orchestration katmanı.
/// </summary>
public class NasaDataService
{
    private readonly INasaApiService _nasaApiService;
    private readonly INasaDataRepository _repository;

    public NasaDataService(INasaApiService nasaApiService, INasaDataRepository repository)
    {
        _nasaApiService = nasaApiService ?? throw new ArgumentNullException(nameof(nasaApiService));
        _repository = repository ?? throw new ArgumentNullException(nameof(repository));
    }

    /// <summary>
    /// NASA APOD verisini çeker ve veritabanına kaydeder.
    /// Aynı tarihe ait kayıt varsa mevcut kaydı döndürür (idempotent).
    /// </summary>
    public async Task<ApodEntry> FetchAndSaveApodAsync(DateOnly? date = null)
    {
        var targetDate = date ?? DateOnly.FromDateTime(DateTime.UtcNow);

        // Mevcut kayıt kontrolü — idempotent davranış
        var existing = await _repository.GetApodByDateAsync(targetDate);
        if (existing is not null)
            return existing;

        var apodEntry = await _nasaApiService.FetchApodAsync(date);

        await _repository.AddApodAsync(apodEntry);
        await _repository.SaveChangesAsync();

        return apodEntry;
    }

    /// <summary>
    /// NASA NeoWs asteroid verilerini çeker ve veritabanına kaydeder.
    /// Daha önce kaydedilmiş asteroidleri atlar (duplicate kontrolü).
    /// </summary>
    public async Task<List<NeoAsteroid>> FetchAndSaveAsteroidsAsync(DateOnly startDate, DateOnly endDate)
    {
        var asteroids = await _nasaApiService.FetchAsteroidsAsync(startDate, endDate);

        var newAsteroids = new List<NeoAsteroid>();
        foreach (var asteroid in asteroids)
        {
            var existing = await _repository.GetAsteroidByReferenceIdAsync(asteroid.NeoReferenceId);
            if (existing is null)
            {
                newAsteroids.Add(asteroid);
            }
        }

        if (newAsteroids.Count > 0)
        {
            await _repository.AddAsteroidsAsync(newAsteroids);
            await _repository.SaveChangesAsync();
        }

        return asteroids;
    }

    /// <summary>
    /// Veritabanındaki tüm APOD kayıtlarını döndürür.
    /// </summary>
    public async Task<List<ApodEntry>> GetApodHistoryAsync()
    {
        return await _repository.GetAllApodsAsync();
    }

    /// <summary>
    /// Veritabanındaki tüm asteroid kayıtlarını döndürür.
    /// </summary>
    public async Task<List<NeoAsteroid>> GetAsteroidHistoryAsync()
    {
        return await _repository.GetAllAsteroidsAsync();
    }
}
