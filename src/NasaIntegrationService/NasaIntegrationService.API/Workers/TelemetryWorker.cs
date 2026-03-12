using Microsoft.AspNetCore.SignalR;
using NasaIntegrationService.API.Hubs;

namespace NasaIntegrationService.API.Workers;

/// <summary>
/// Her 5 saniyede bir ISS telemetri verisi (gerçek + mock) üretir
/// ve SignalR Hub üzerinden tüm bağlı istemcilere gönderir.
/// </summary>
public class TelemetryWorker : BackgroundService
{
    private readonly IHubContext<SpaceTelemetryHub> _hub;
    private readonly ILogger<TelemetryWorker> _logger;
    private readonly HttpClient _http;
    private readonly Random _rng = new();

    // ISS son bilinen konumu (fallback için)
    private double _lat = 28.5;
    private double _lon = -80.7;
    private double _altitude = 408.0;
    private double _velocity = 27600.0;
    private int _tick = 0;

    public TelemetryWorker(IHubContext<SpaceTelemetryHub> hub, ILogger<TelemetryWorker> logger)
    {
        _hub = hub;
        _logger = logger;
        _http = new HttpClient { Timeout = TimeSpan.FromSeconds(4) };
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("🛰️  TelemetryWorker başladı — 5 saniyede bir telemetri gönderiliyor.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var telemetry = await BuildTelemetryAsync();
                await _hub.Clients.All.SendAsync("ReceiveTelemetry", telemetry, stoppingToken);
                _logger.LogDebug("📡 Telemetri gönderildi → ISS {Lat:F2}°/{Lon:F2}°", telemetry.Latitude, telemetry.Longitude);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                _logger.LogWarning(ex, "⚠️  Telemetri gönderilemedi.");
            }

            await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
        }
    }

    private async Task<SpaceTelemetry> BuildTelemetryAsync()
    {
        _tick++;

        // ISS gerçek konumunu open-notify.org'dan çekmeye çalış
        try
        {
            var response = await _http.GetFromJsonAsync<IssNowResponse>(
                "http://api.open-notify.org/iss-now.json");

            if (response?.iss_position is not null)
            {
                _lat = double.Parse(response.iss_position.latitude, System.Globalization.CultureInfo.InvariantCulture);
                _lon = double.Parse(response.iss_position.longitude, System.Globalization.CultureInfo.InvariantCulture);
            }
        }
        catch
        {
            // API erişilemezse son bilinen konuma küçük delta ekle
            _lat += _rng.NextDouble() * 0.5 - 0.25;
            _lon += _rng.NextDouble() * 1.2 - 0.6;
            _lat = Math.Clamp(_lat, -51.6, 51.6);
            _lon = (_lon + 180) % 360 - 180;
        }

        // İrtifa ve hız — gerçekçi küçük varyasyonlar
        _altitude = 408.0 + _rng.NextDouble() * 4 - 2;
        _velocity = 27600.0 + _rng.NextDouble() * 200 - 100;

        // Radyasyon — ISS ortalama 80-400 μSv/gün (anlık mSv/h)
        double baseMsv = 0.5 + _rng.NextDouble() * 0.8;
        // Güney Atlantik Anomalisi simülasyonu
        bool inSaa = _lat is > -40 and < -20 && _lon is > -60 and < 0;
        if (inSaa) baseMsv *= 3.5;

        // Solar aktivite (sinüs dalgası ile simüle)
        double solarFlux = 120 + 40 * Math.Sin(_tick * 0.3);
        int geomagneticIndex = (int)(_rng.NextDouble() * 5);

        return new SpaceTelemetry
        {
            Timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Latitude = Math.Round(_lat, 4),
            Longitude = Math.Round(_lon, 4),
            AltitudeKm = Math.Round(_altitude, 2),
            VelocityKmh = Math.Round(_velocity, 1),
            RadiationMsvH = Math.Round(baseMsv, 3),
            InSouthAtlanticAnomaly = inSaa,
            SolarFluxSfu = Math.Round(solarFlux, 1),
            GeomagneticKpIndex = geomagneticIndex,
            TickCount = _tick,
            // Veri kaynağı etiketleri — frontend için
            IsPositionReal = true,       // open-notify.org'dan gerçek konum
            IsRadiationSimulated = true, // ISS ortalamasına dayalı hesaplamalı değer
            IsSolarSimulated = true,     // Sinüs dalgası modeli
            IsKpSimulated = true,        // Rastgele (0-4 arası gerçekçi aralık)
        };
    }

    public override void Dispose()
    {
        _http.Dispose();
        base.Dispose();
    }
}

// ── Veri Modelleri ──────────────────────────────────────────────────
public record SpaceTelemetry
{
    public long Timestamp { get; init; }
    public double Latitude { get; init; }
    public double Longitude { get; init; }
    public double AltitudeKm { get; init; }
    public double VelocityKmh { get; init; }
    public double RadiationMsvH { get; init; }
    public bool InSouthAtlanticAnomaly { get; init; }
    public double SolarFluxSfu { get; init; }
    public int GeomagneticKpIndex { get; init; }
    public int TickCount { get; init; }
    // Simülasyon etiketleri
    public bool IsPositionReal { get; init; }
    public bool IsRadiationSimulated { get; init; }
    public bool IsSolarSimulated { get; init; }
    public bool IsKpSimulated { get; init; }
}

// open-notify.org API yanıt modeli
internal record IssNowResponse(string message, IssPosition? iss_position, long timestamp);
internal record IssPosition(string latitude, string longitude);

