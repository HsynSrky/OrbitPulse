using System.Text.Json.Serialization;

namespace NasaIntegrationService.Application.DTOs;

/// <summary>
/// NASA APOD API yanıtını deserialize etmek için kullanılan DTO.
/// </summary>
public class ApodDto
{
    [JsonPropertyName("date")]
    public string Date { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("explanation")]
    public string Explanation { get; set; } = string.Empty;

    [JsonPropertyName("url")]
    public string Url { get; set; } = string.Empty;

    [JsonPropertyName("hdurl")]
    public string? HdUrl { get; set; }

    [JsonPropertyName("media_type")]
    public string MediaType { get; set; } = string.Empty;

    [JsonPropertyName("copyright")]
    public string? Copyright { get; set; }
}
