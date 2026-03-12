using Microsoft.EntityFrameworkCore;
using NasaIntegrationService.Domain.Entities;

namespace NasaIntegrationService.Infrastructure.Persistence;

/// <summary>
/// NASA Integration Service veritabanı bağlamı.
/// PostgreSQL ile Entity Framework Core kullanılarak yapılandırılır.
/// </summary>
public class NasaDbContext : DbContext
{
    public NasaDbContext(DbContextOptions<NasaDbContext> options) : base(options)
    {
    }

    public DbSet<ApodEntry> ApodEntries => Set<ApodEntry>();
    public DbSet<NeoAsteroid> NeoAsteroids => Set<NeoAsteroid>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ──── ApodEntry Yapılandırması ────
        modelBuilder.Entity<ApodEntry>(entity =>
        {
            entity.ToTable("apod_entries");

            entity.HasKey(e => e.Id);

            entity.Property(e => e.Id)
                .HasColumnName("id");

            entity.Property(e => e.Date)
                .HasColumnName("date")
                .IsRequired();

            entity.Property(e => e.Title)
                .HasColumnName("title")
                .HasMaxLength(500)
                .IsRequired();

            entity.Property(e => e.Explanation)
                .HasColumnName("explanation")
                .IsRequired();

            entity.Property(e => e.Url)
                .HasColumnName("url")
                .HasMaxLength(2048)
                .IsRequired();

            entity.Property(e => e.HdUrl)
                .HasColumnName("hd_url")
                .HasMaxLength(2048);

            entity.Property(e => e.MediaType)
                .HasColumnName("media_type")
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(e => e.Copyright)
                .HasColumnName("copyright")
                .HasMaxLength(500);

            entity.Property(e => e.FetchedAt)
                .HasColumnName("fetched_at")
                .IsRequired();

            // Tarih alanına unique index — aynı gün için tekrar kayıt engellenir
            entity.HasIndex(e => e.Date)
                .IsUnique()
                .HasDatabaseName("ix_apod_entries_date");
        });

        // ──── NeoAsteroid Yapılandırması ────
        modelBuilder.Entity<NeoAsteroid>(entity =>
        {
            entity.ToTable("neo_asteroids");

            entity.HasKey(e => e.Id);

            entity.Property(e => e.Id)
                .HasColumnName("id");

            entity.Property(e => e.NeoReferenceId)
                .HasColumnName("neo_reference_id")
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(e => e.Name)
                .HasColumnName("name")
                .HasMaxLength(500)
                .IsRequired();

            entity.Property(e => e.AbsoluteMagnitude)
                .HasColumnName("absolute_magnitude");

            entity.Property(e => e.EstimatedDiameterMinKm)
                .HasColumnName("estimated_diameter_min_km");

            entity.Property(e => e.EstimatedDiameterMaxKm)
                .HasColumnName("estimated_diameter_max_km");

            entity.Property(e => e.IsPotentiallyHazardous)
                .HasColumnName("is_potentially_hazardous");

            entity.Property(e => e.CloseApproachDate)
                .HasColumnName("close_approach_date");

            entity.Property(e => e.RelativeVelocityKmPerSec)
                .HasColumnName("relative_velocity_km_per_sec");

            entity.Property(e => e.MissDistanceKm)
                .HasColumnName("miss_distance_km");

            entity.Property(e => e.FetchedAt)
                .HasColumnName("fetched_at")
                .IsRequired();

            // NeoReferenceId alanına unique index
            entity.HasIndex(e => e.NeoReferenceId)
                .IsUnique()
                .HasDatabaseName("ix_neo_asteroids_reference_id");

            // Tehlikeli asteroidleri hızlıca sorgulamak için index
            entity.HasIndex(e => e.IsPotentiallyHazardous)
                .HasDatabaseName("ix_neo_asteroids_hazardous");

            // Yaklaşma tarihi composite index (tarih aralığı + tehlike sorgularında)
            entity.HasIndex(e => new { e.CloseApproachDate, e.IsPotentiallyHazardous })
                .HasDatabaseName("ix_neo_asteroids_date_hazardous");
        });
    }
}
