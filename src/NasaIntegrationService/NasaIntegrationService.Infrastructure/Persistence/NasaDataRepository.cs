using Microsoft.EntityFrameworkCore;
using NasaIntegrationService.Application.Interfaces;
using NasaIntegrationService.Domain.Entities;

namespace NasaIntegrationService.Infrastructure.Persistence;

/// <summary>
/// INasaDataRepository EF Core implementasyonu.
/// PostgreSQL üzerinden CRUD işlemleri gerçekleştirir.
/// </summary>
public class NasaDataRepository : INasaDataRepository
{
    private readonly NasaDbContext _context;

    public NasaDataRepository(NasaDbContext context)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
    }

    // ──── APOD İşlemleri ────

    public async Task<ApodEntry?> GetApodByDateAsync(DateOnly date)
    {
        return await _context.ApodEntries
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Date == date);
    }

    public async Task<List<ApodEntry>> GetAllApodsAsync()
    {
        return await _context.ApodEntries
            .AsNoTracking()
            .OrderByDescending(a => a.Date)
            .ToListAsync();
    }

    public async Task AddApodAsync(ApodEntry apodEntry)
    {
        await _context.ApodEntries.AddAsync(apodEntry);
    }

    // ──── Asteroid İşlemleri ────

    public async Task<NeoAsteroid?> GetAsteroidByReferenceIdAsync(string neoReferenceId)
    {
        return await _context.NeoAsteroids
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.NeoReferenceId == neoReferenceId);
    }

    public async Task<List<NeoAsteroid>> GetAllAsteroidsAsync()
    {
        return await _context.NeoAsteroids
            .AsNoTracking()
            .OrderByDescending(a => a.CloseApproachDate)
            .ToListAsync();
    }

    public async Task AddAsteroidAsync(NeoAsteroid asteroid)
    {
        await _context.NeoAsteroids.AddAsync(asteroid);
    }

    public async Task AddAsteroidsAsync(IEnumerable<NeoAsteroid> asteroids)
    {
        await _context.NeoAsteroids.AddRangeAsync(asteroids);
    }

    // ──── Ortak ────

    public async Task<int> SaveChangesAsync()
    {
        return await _context.SaveChangesAsync();
    }
}
