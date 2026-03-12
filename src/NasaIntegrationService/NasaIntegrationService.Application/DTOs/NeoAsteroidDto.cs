using System.Text.Json.Serialization;

namespace NasaIntegrationService.Application.DTOs;

/// <summary>
/// NASA NeoWs API yanıtlarını deserialize etmek için DTO'lar.
/// </summary>
public class NeoWsFeedResponse
{
    [JsonPropertyName("element_count")]
    public int ElementCount { get; set; }

    [JsonPropertyName("near_earth_objects")]
    public Dictionary<string, List<NeoAsteroidDto>> NearEarthObjects { get; set; } = new();
}

public class NeoAsteroidDto
{
    [JsonPropertyName("neo_reference_id")]
    public string NeoReferenceId { get; set; } = string.Empty;

    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("absolute_magnitude_h")]
    public double AbsoluteMagnitudeH { get; set; }

    [JsonPropertyName("estimated_diameter")]
    public EstimatedDiameterDto EstimatedDiameter { get; set; } = new();

    [JsonPropertyName("is_potentially_hazardous_asteroid")]
    public bool IsPotentiallyHazardous { get; set; }

    [JsonPropertyName("close_approach_data")]
    public List<CloseApproachDto> CloseApproachData { get; set; } = new();
}

public class EstimatedDiameterDto
{
    [JsonPropertyName("kilometers")]
    public DiameterRangeDto Kilometers { get; set; } = new();
}

public class DiameterRangeDto
{
    [JsonPropertyName("estimated_diameter_min")]
    public double EstimatedDiameterMin { get; set; }

    [JsonPropertyName("estimated_diameter_max")]
    public double EstimatedDiameterMax { get; set; }
}

public class CloseApproachDto
{
    [JsonPropertyName("close_approach_date")]
    public string CloseApproachDate { get; set; } = string.Empty;

    [JsonPropertyName("relative_velocity")]
    public RelativeVelocityDto RelativeVelocity { get; set; } = new();

    [JsonPropertyName("miss_distance")]
    public MissDistanceDto MissDistance { get; set; } = new();
}

public class RelativeVelocityDto
{
    [JsonPropertyName("kilometers_per_second")]
    public string KilometersPerSecond { get; set; } = string.Empty;
}

public class MissDistanceDto
{
    [JsonPropertyName("kilometers")]
    public string Kilometers { get; set; } = string.Empty;
}
