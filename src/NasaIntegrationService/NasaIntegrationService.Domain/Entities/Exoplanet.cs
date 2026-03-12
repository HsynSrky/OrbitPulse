namespace NasaIntegrationService.Domain.Entities;

/// <summary>
/// NASA Exoplanet Archive'den çekilen ötegezegen domain entity'si.
/// </summary>
public sealed class Exoplanet
{
    public Guid Id { get; init; } = Guid.NewGuid();

    // ── Tanımlama ──────────────────────────────────────────────
    /// <summary>Gezegen adı (örnek: Kepler-442b)</summary>
    public required string PlanetName { get; init; }

    /// <summary>Ana yıldız adı</summary>
    public string? HostStar { get; init; }

    /// <summary>Discovery method (Transit, Radial Velocity, vb.)</summary>
    public string? DiscoveryMethod { get; init; }

    // ── Fiziksel Özellikler ────────────────────────────────────
    /// <summary>Yörünge periyodu (gün)</summary>
    public double? OrbitalPeriodDays { get; init; }

    /// <summary>Yıldıza uzaklık (parsek)</summary>
    public double? DistanceParsec { get; init; }

    /// <summary>Işık yılı cinsinden uzaklık</summary>
    public double? DistanceLightYears => DistanceParsec.HasValue ? DistanceParsec.Value * 3.26156 : null;

    /// <summary>Gezegen yarıçapı (Dünya = 1.0)</summary>
    public double? RadiusEarth { get; init; }

    /// <summary>Gezegen kütlesi (Dünya = 1.0)</summary>
    public double? MassEarth { get; init; }

    /// <summary>Denge sıcaklığı (Kelvin)</summary>
    public double? EquilibriumTempK { get; init; }

    // ── Astrobiyoloji Verileri ─────────────────────────────────
    /// <summary>Tahmini radyasyon maruziyeti (W/m²) — Dünya = 1361 W/m²</summary>
    public double? RadiationLevelWm2 { get; init; }

    /// <summary>Atmosfer tipi (ör: "H₂O-rich", "CO₂-dominant", "Unknown")</summary>
    public string AtmosphereType { get; init; } = "Unknown";

    /// <summary>Yüzey basıncı (bar) — Dünya = 1.0 bar</summary>
    public double? SurfacePressureBar { get; init; }

    /// <summary>Habitability Score: 0-100</summary>
    public double? HabitabilityScore { get; init; }

    // ── Meta ──────────────────────────────────────────────────
    public DateTimeOffset FetchedAt { get; init; } = DateTimeOffset.UtcNow;
    public string DataSource { get; init; } = "NASA Exoplanet Archive";
}
