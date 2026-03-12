using NasaIntegrationService.Application.DTOs;

namespace NasaIntegrationService.Application.Interfaces;

/// <summary>
/// Ötegezegen verisini sağlayan servis sözleşmesi.
/// Infrastructure katmanında ExoplanetApiClient tarafından implemente edilir.
/// </summary>
public interface IExoplanetService
{
    /// <summary>
    /// NASA Exoplanet Archive'den (ya da mock'tan) ötegezegen listesi döndürür.
    /// </summary>
    /// <param name="count">Döndürülecek maksimum gezegen sayısı.</param>
    Task<List<ExoplanetDto>> GetExoplanetsAsync(int count = 10);

    /// <summary>
    /// Ada göre tek gezegen getirir. Bulunamazsa null döner.
    /// </summary>
    Task<ExoplanetDto?> GetExoplanetByNameAsync(string planetName);
}

/// <summary>
/// Çapraz disiplinli hipotez üreten LLM ajan servisi sözleşmesi.
/// Application katmanında CrossDisciplinaryHypothesisAgent tarafından implemente edilir.
/// </summary>
public interface IHypothesisAgentService
{
    /// <summary>
    /// Belirtilen gezegen için astrobiyolojik hipotez üretir.
    /// </summary>
    Task<HypothesisResponseDto> GenerateHypothesisAsync(string planetName,
        CancellationToken ct = default);

    /// <summary>
    /// Birden fazla gezegen için toplu hipotez üretir.
    /// </summary>
    Task<List<HypothesisResponseDto>> GenerateBatchAsync(int count = 3,
        CancellationToken ct = default);
}
