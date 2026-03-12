namespace NasaIntegrationService.Domain.Entities;

/// <summary>
/// NASA Astronomy Picture of the Day (APOD) verisini temsil eden Domain entity.
/// </summary>
public class ApodEntry
{
    public Guid Id { get; private set; }
    public DateOnly Date { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Explanation { get; private set; } = string.Empty;
    public string Url { get; private set; } = string.Empty;
    public string? HdUrl { get; private set; }
    public string MediaType { get; private set; } = string.Empty;
    public string? Copyright { get; private set; }
    public DateTime FetchedAt { get; private set; }

    // EF Core için parametresiz constructor
    private ApodEntry() { }

    public ApodEntry(
        DateOnly date,
        string title,
        string explanation,
        string url,
        string? hdUrl,
        string mediaType,
        string? copyright)
    {
        Id = Guid.NewGuid();
        Date = date;
        Title = title ?? throw new ArgumentNullException(nameof(title));
        Explanation = explanation ?? throw new ArgumentNullException(nameof(explanation));
        Url = url ?? throw new ArgumentNullException(nameof(url));
        HdUrl = hdUrl;
        MediaType = mediaType ?? throw new ArgumentNullException(nameof(mediaType));
        Copyright = copyright;
        FetchedAt = DateTime.UtcNow;
    }
}
