namespace NasaIntegrationService.Application.Interfaces;

/// <summary>
/// LLM metin üretimi soyutlaması.
/// Infrastructure katmanındaki GeminiApiClient tarafından implemente edilir.
/// Application katmanı bu interface üzerinden AI'ye erişir (DIP).
/// </summary>
public interface IGeminiService
{
    /// <summary>
    /// Verilen prompt'u LLM'e göndererek metin yanıtı üretir.
    /// </summary>
    /// <param name="prompt">LLM'e gönderilecek tam prompt</param>
    /// <param name="ct">İptal token</param>
    Task<string> GenerateTextAsync(string prompt, CancellationToken ct = default);
}
