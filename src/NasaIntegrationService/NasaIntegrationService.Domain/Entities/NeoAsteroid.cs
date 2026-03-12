namespace NasaIntegrationService.Domain.Entities;

/// <summary>
/// NASA Near Earth Object (NeoWs) verisini temsil eden Domain entity.
/// </summary>
public class NeoAsteroid
{
    public Guid Id { get; private set; }
    public string NeoReferenceId { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public double AbsoluteMagnitude { get; private set; }
    public double EstimatedDiameterMinKm { get; private set; }
    public double EstimatedDiameterMaxKm { get; private set; }
    public bool IsPotentiallyHazardous { get; private set; }
    public DateOnly CloseApproachDate { get; private set; }
    public double RelativeVelocityKmPerSec { get; private set; }
    public double MissDistanceKm { get; private set; }
    public DateTime FetchedAt { get; private set; }

    // EF Core için parametresiz constructor
    private NeoAsteroid() { }

    public NeoAsteroid(
        string neoReferenceId,
        string name,
        double absoluteMagnitude,
        double estimatedDiameterMinKm,
        double estimatedDiameterMaxKm,
        bool isPotentiallyHazardous,
        DateOnly closeApproachDate,
        double relativeVelocityKmPerSec,
        double missDistanceKm)
    {
        Id = Guid.NewGuid();
        NeoReferenceId = neoReferenceId ?? throw new ArgumentNullException(nameof(neoReferenceId));
        Name = name ?? throw new ArgumentNullException(nameof(name));
        AbsoluteMagnitude = absoluteMagnitude;
        EstimatedDiameterMinKm = estimatedDiameterMinKm;
        EstimatedDiameterMaxKm = estimatedDiameterMaxKm;
        IsPotentiallyHazardous = isPotentiallyHazardous;
        CloseApproachDate = closeApproachDate;
        RelativeVelocityKmPerSec = relativeVelocityKmPerSec;
        MissDistanceKm = missDistanceKm;
        FetchedAt = DateTime.UtcNow;
    }
}
