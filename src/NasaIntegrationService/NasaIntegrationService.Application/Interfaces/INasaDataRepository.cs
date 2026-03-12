using NasaIntegrationService.Domain.Entities;

namespace NasaIntegrationService.Application.Interfaces;

/// <summary>
/// NASA verilerinin veritabanına erişim arayüzü.
/// Infrastructure katmanında EF Core ile implemente edilir.
/// </summary>
public interface INasaDataRepository
{
    // APOD İşlemleri
    Task<ApodEntry?> GetApodByDateAsync(DateOnly date);
    Task<List<ApodEntry>> GetAllApodsAsync();
    Task AddApodAsync(ApodEntry apodEntry);

    // Asteroid İşlemleri
    Task<NeoAsteroid?> GetAsteroidByReferenceIdAsync(string neoReferenceId);
    Task<List<NeoAsteroid>> GetAllAsteroidsAsync();
    Task AddAsteroidAsync(NeoAsteroid asteroid);
    Task AddAsteroidsAsync(IEnumerable<NeoAsteroid> asteroids);

    // Ortak
    Task<int> SaveChangesAsync();
}
