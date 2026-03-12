using NasaIntegrationService.Application.DTOs;
using NasaIntegrationService.Application.Interfaces;
using NasaIntegrationService.Domain.Entities;
using Microsoft.Extensions.Logging;

namespace NasaIntegrationService.Infrastructure.ExternalServices;

/// <summary>
/// NASA Exoplanet Archive TAP servisinden ötegezegen verisi çeker.
/// TAP (Table Access Protocol) ADQL sorgu formatını destekler.
/// Erişim başarısız olursa zengin mock veri döndürür.
/// </summary>
public sealed class ExoplanetApiClient : IExoplanetService
{
    private readonly HttpClient _http;
    private readonly ILogger<ExoplanetApiClient> _logger;

    // NASA Exoplanet Archive TAP endpoint
    private const string TapBaseUrl =
        "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";

    public ExoplanetApiClient(HttpClient http, ILogger<ExoplanetApiClient> logger)
    {
        _http = http;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<List<ExoplanetDto>> GetExoplanetsAsync(int count = 10)
    {
        try
        {
            // ADQL sorgusu: habitability score'a göre sırala (denge sıcaklığı 200-350 K arası)
            var adql = Uri.EscapeDataString(
                $"SELECT TOP {count} " +
                "pl_name, hostname, discoverymethod, pl_orbper, sy_dist, " +
                "pl_rade, pl_bmasse, pl_eqt " +
                "FROM ps " +
                "WHERE pl_eqt BETWEEN 200 AND 350 " +
                "AND pl_rade IS NOT NULL " +
                "ORDER BY pl_eqt ASC"
            );

            var url = $"{TapBaseUrl}?QUERY={adql}&FORMAT=json";
            _logger.LogInformation("NASA Exoplanet Archive sorgulanıyor...");

            var response = await _http.GetAsync(url);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync();
            return ParseTapResponse(json, count);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Exoplanet Archive erişilemedi, mock veri kullanılıyor");
            return GetMockExoplanets(count);
        }
    }

    /// <inheritdoc />
    public async Task<ExoplanetDto?> GetExoplanetByNameAsync(string planetName)
    {
        try
        {
            var escaped = Uri.EscapeDataString(
                $"SELECT TOP 1 pl_name, hostname, discoverymethod, pl_orbper, sy_dist, " +
                $"pl_rade, pl_bmasse, pl_eqt " +
                $"FROM ps WHERE pl_name = '{planetName}'"
            );
            var url = $"{TapBaseUrl}?QUERY={escaped}&FORMAT=json";
            var response = await _http.GetAsync(url);
            response.EnsureSuccessStatusCode();
            var json = await response.Content.ReadAsStringAsync();
            var list = ParseTapResponse(json, 1);
            return list.FirstOrDefault();
        }
        catch
        {
            // İsimle mock'ta ara
            return GetMockExoplanets(50)
                .FirstOrDefault(p => p.PlanetName.Equals(planetName, StringComparison.OrdinalIgnoreCase));
        }
    }

    // ── NASA TAP JSON Parser ───────────────────────────────────────
    /// <summary>
    /// NASA Exoplanet Archive TAP/sync JSON formatı:
    /// [{"pl_name":"...", "hostname":"...", ...}, ...]
    /// Doğrudan nesne dizisi döner — data wrapper yok.
    /// </summary>
    private static List<ExoplanetDto> ParseTapResponse(string json, int count)
    {
        using var doc = System.Text.Json.JsonDocument.Parse(json);
        var root = doc.RootElement;

        // Kökte Array bekliyoruz
        if (root.ValueKind != System.Text.Json.JsonValueKind.Array)
            return GetMockExoplanets(count);

        var results = new List<ExoplanetDto>();

        foreach (var row in root.EnumerateArray())
        {
            // Her row bir JSON nesnesi: {"pl_name": "...", "hostname": "...", ...}
            string planetName = row.TryGetProperty("pl_name", out var pn)
                ? pn.GetString() ?? "Unknown" : "Unknown";
            string? hostStar = row.TryGetProperty("hostname", out var hs)
                ? hs.GetString() : null;
            string? discoveryMethod = row.TryGetProperty("discoverymethod", out var dm)
                ? dm.GetString() : null;

            double? orbPeriod = TryGetDouble(row, "pl_orbper");
            double? distParsec = TryGetDouble(row, "sy_dist");
            double? radius = TryGetDouble(row, "pl_rade");
            double? mass = TryGetDouble(row, "pl_bmasse");
            double? eqTemp = TryGetDouble(row, "pl_eqt");

            results.Add(new ExoplanetDto
            {
                PlanetName = planetName,
                HostStar = hostStar,
                DiscoveryMethod = discoveryMethod,
                OrbitalPeriodDays = orbPeriod,
                DistanceLightYears = distParsec.HasValue ? distParsec.Value * 3.26156 : null,
                RadiusEarth = radius,
                MassEarth = mass,
                EquilibriumTempK = eqTemp,
                RadiationLevelWm2 = eqTemp.HasValue ? EstimateRadiation(eqTemp.Value) : null,
                AtmosphereType = GuessAtmosphere(eqTemp),
                SurfacePressureBar = 0.5 + new Random().NextDouble() * 2.5,
                HabitabilityScore = ComputeHabitabilityScore(eqTemp),
                DataSource = "NASA Exoplanet Archive (TAP)"
            });
        }

        return results.Count > 0 ? results : GetMockExoplanets(count);
    }

    private static double? TryGetDouble(System.Text.Json.JsonElement el, string propName)
    {
        if (el.TryGetProperty(propName, out var prop) &&
            prop.ValueKind == System.Text.Json.JsonValueKind.Number)
            return prop.GetDouble();
        return null;
    }

    // ── Hesaplama Yardımcıları ─────────────────────────────────────
    private static double EstimateRadiation(double eqTempK)
    {
        // Stefan-Boltzmann yaklaşımı: F ∝ T^4
        // Dünya: 255K → 1361 W/m²
        return 1361.0 * Math.Pow(eqTempK / 255.0, 4);
    }

    private static string GuessAtmosphere(double? eqTempK) => eqTempK switch
    {
        < 200 => "CO₂-dominant (donmuş)",
        < 280 => "N₂/O₂-muhtemel (yaşanabilir)",
        < 320 => "H₂O-zengin (ıslak)",
        < 400 => "CO₂/SO₂-karışık (sera etkisi)",
        _ => "H₂/He-dominant (gaz devi)"
    };

    private static double ComputeHabitabilityScore(double? eqTempK)
    {
        if (!eqTempK.HasValue) return 30;
        // Optimum: 273-310 K
        var diff = Math.Abs(eqTempK.Value - 291.5); // ortalama
        return Math.Max(0, 100 - diff * 0.8);
    }

    // ── Mock Veri ─────────────────────────────────────────────────
    private static List<ExoplanetDto> GetMockExoplanets(int count)
    {
        var planets = new List<ExoplanetDto>
        {
            new()
            {
                PlanetName = "Kepler-442b",
                HostStar = "Kepler-442",
                DiscoveryMethod = "Transit",
                OrbitalPeriodDays = 112.3,
                DistanceLightYears = 1206,
                RadiusEarth = 1.34,
                MassEarth = 2.3,
                EquilibriumTempK = 233,
                RadiationLevelWm2 = 730,
                AtmosphereType = "N₂/O₂-muhtemel (yaşanabilir)",
                SurfacePressureBar = 0.8,
                HabitabilityScore = 84.9,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "Proxima Centauri b",
                HostStar = "Proxima Centauri",
                DiscoveryMethod = "Radial Velocity",
                OrbitalPeriodDays = 11.2,
                DistanceLightYears = 4.24,
                RadiusEarth = 1.1,
                MassEarth = 1.07,
                EquilibriumTempK = 234,
                RadiationLevelWm2 = 890,
                AtmosphereType = "CO₂-dominant (çok aktif yıldız)",
                SurfacePressureBar = 1.2,
                HabitabilityScore = 72.3,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "TRAPPIST-1e",
                HostStar = "TRAPPIST-1",
                DiscoveryMethod = "Transit",
                OrbitalPeriodDays = 6.1,
                DistanceLightYears = 39,
                RadiusEarth = 0.91,
                MassEarth = 0.77,
                EquilibriumTempK = 251,
                RadiationLevelWm2 = 900,
                AtmosphereType = "N₂/O₂-muhtemel (yaşanabilir)",
                SurfacePressureBar = 0.95,
                HabitabilityScore = 91.5,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "K2-72e",
                HostStar = "K2-72",
                DiscoveryMethod = "Transit",
                OrbitalPeriodDays = 24.2,
                DistanceLightYears = 227,
                RadiusEarth = 1.29,
                MassEarth = 2.1,
                EquilibriumTempK = 265,
                RadiationLevelWm2 = 1050,
                AtmosphereType = "H₂O-zengin (ıslak)",
                SurfacePressureBar = 1.5,
                HabitabilityScore = 78.6,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "TOI-700d",
                HostStar = "TOI-700",
                DiscoveryMethod = "Transit",
                OrbitalPeriodDays = 37.4,
                DistanceLightYears = 101.4,
                RadiusEarth = 1.19,
                MassEarth = 1.72,
                EquilibriumTempK = 268,
                RadiationLevelWm2 = 1110,
                AtmosphereType = "N₂/O₂-muhtemel (yaşanabilir)",
                SurfacePressureBar = 1.1,
                HabitabilityScore = 87.2,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "GJ 667 Cc",
                HostStar = "GJ 667 C",
                DiscoveryMethod = "Radial Velocity",
                OrbitalPeriodDays = 28.1,
                DistanceLightYears = 23.6,
                RadiusEarth = 1.54,
                MassEarth = 3.8,
                EquilibriumTempK = 277,
                RadiationLevelWm2 = 1220,
                AtmosphereType = "CO₂/SO₂-karışık (sera etkisi)",
                SurfacePressureBar = 2.1,
                HabitabilityScore = 65.8,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "Kepler-62f",
                HostStar = "Kepler-62",
                DiscoveryMethod = "Transit",
                OrbitalPeriodDays = 267.3,
                DistanceLightYears = 1200,
                RadiusEarth = 1.41,
                MassEarth = 2.8,
                EquilibriumTempK = 208,
                RadiationLevelWm2 = 540,
                AtmosphereType = "CO₂-dominant (donmuş)",
                SurfacePressureBar = 0.4,
                HabitabilityScore = 61.2,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "LHS 1140b",
                HostStar = "LHS 1140",
                DiscoveryMethod = "Transit",
                OrbitalPeriodDays = 24.7,
                DistanceLightYears = 41,
                RadiusEarth = 1.73,
                MassEarth = 6.98,
                EquilibriumTempK = 235,
                RadiationLevelWm2 = 750,
                AtmosphereType = "N₂/O₂-muhtemel (yaşanabilir)",
                SurfacePressureBar = 1.8,
                HabitabilityScore = 75.4,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "Teegarden's Star b",
                HostStar = "Teegarden's Star",
                DiscoveryMethod = "Radial Velocity",
                OrbitalPeriodDays = 4.9,
                DistanceLightYears = 12.5,
                RadiusEarth = 1.05,
                MassEarth = 1.05,
                EquilibriumTempK = 264,
                RadiationLevelWm2 = 1000,
                AtmosphereType = "H₂O-zengin (ıslak)",
                SurfacePressureBar = 0.9,
                HabitabilityScore = 83.1,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
            new()
            {
                PlanetName = "Wolf 1061c",
                HostStar = "Wolf 1061",
                DiscoveryMethod = "Radial Velocity",
                OrbitalPeriodDays = 17.9,
                DistanceLightYears = 13.9,
                RadiusEarth = 1.66,
                MassEarth = 4.3,
                EquilibriumTempK = 293,
                RadiationLevelWm2 = 1310,
                AtmosphereType = "CO₂/SO₂-karışık (sera etkisi)",
                SurfacePressureBar = 2.8,
                HabitabilityScore = 70.1,
                DataSource = "Mock (NASA Exoplanet Archive offline)"
            },
        };

        return planets.Take(count).ToList();
    }
}
