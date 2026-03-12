namespace NasaIntegrationService.Application.DTOs;

/// <summary>
/// Frontend'e döndürülecek ötegezegen veri transfer nesnesi.
/// </summary>
public sealed record ExoplanetDto
{
    public string PlanetName { get; init; } = string.Empty;
    public string? HostStar { get; init; }
    public string? DiscoveryMethod { get; init; }
    public double? OrbitalPeriodDays { get; init; }
    public double? DistanceLightYears { get; init; }
    public double? RadiusEarth { get; init; }
    public double? MassEarth { get; init; }
    public double? EquilibriumTempK { get; init; }

    // ── Astrobiyoloji ──────────────────────────────────────────
    public double? RadiationLevelWm2 { get; init; }
    public string AtmosphereType { get; init; } = "Unknown";
    public double? SurfacePressureBar { get; init; }
    public double? HabitabilityScore { get; init; }
    public string DataSource { get; init; } = "NASA Exoplanet Archive";
}

/// <summary>
/// Hipotez üretim sonucunu taşıyan DTO.
/// </summary>
public sealed record HypothesisResponseDto
{
    /// <summary>Gezegen adı</summary>
    public string PlanetName { get; init; } = string.Empty;

    /// <summary>Üretimde kullanılan gezegen verisi</summary>
    public ExoplanetDto? ExoplanetData { get; init; }

    /// <summary>LLM'e gönderilen prompt</summary>
    public string Prompt { get; init; } = string.Empty;

    /// <summary>Üretilen hipotez metni (Türkçe + İngilizce)</summary>
    public string GeneratedHypothesis { get; init; } = string.Empty;

    /// <summary>LLM kaynağı (Gemini, Mock, vb.)</summary>
    public string Source { get; init; } = "Gemini";

    /// <summary>Üretim güven etiketi: HIGH / MEDIUM / LOW</summary>
    public string ConfidenceTag { get; init; } = "MEDIUM";

    public DateTimeOffset GeneratedAt { get; init; } = DateTimeOffset.UtcNow;

    public string Disclaimer { get; init; } =
        "Bu hipotez, NASA verilerine dayalı AI tarafından üretilmiştir. " +
        "Akademik doğrulama gerektirir.";
}
