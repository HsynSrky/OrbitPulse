namespace NasaIntegrationService.Infrastructure.Configuration;

/// <summary>
/// Gemini API bağlantı ayarları — appsettings.json "GeminiApi" bölümünden okunur.
/// </summary>
public sealed class GeminiApiSettings
{
    public const string SectionName = "GeminiApi";

    /// <summary>Google AI Studio veya Vertex AI API anahtarı.</summary>
    public string ApiKey { get; set; } = string.Empty;

    /// <summary>Gemini API taban adresi.</summary>
    public string BaseUrl { get; set; } = "https://generativelanguage.googleapis.com";

    /// <summary>Kullanılacak Gemini model adı.</summary>
    public string Model { get; set; } = "gemini-1.5-flash";

    /// <summary>Maksimum yanıt token sayısı.</summary>
    public int MaxOutputTokens { get; set; } = 1024;

    /// <summary>Yaratıcılık seviyesi (0.0 = deterministik, 1.0 = çok yaratıcı).</summary>
    public double Temperature { get; set; } = 0.7;
}
