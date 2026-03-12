using Microsoft.AspNetCore.SignalR;

namespace NasaIntegrationService.API.Hubs;

/// <summary>
/// Gerçek zamanlı uzay telemetri verilerini bağlı tüm React istemcilerine iletir.
/// React: connection.on("ReceiveTelemetry", handler)
/// </summary>
public class SpaceTelemetryHub : Hub
{
    private readonly ILogger<SpaceTelemetryHub> _logger;

    public SpaceTelemetryHub(ILogger<SpaceTelemetryHub> logger)
    {
        _logger = logger;
    }

    public override async Task OnConnectedAsync()
    {
        _logger.LogInformation("🛰️  Telemetri istemcisi bağlandı: {ConnectionId}", Context.ConnectionId);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        _logger.LogInformation("🔌 Telemetri istemcisi ayrıldı: {ConnectionId}", Context.ConnectionId);
        await base.OnDisconnectedAsync(exception);
    }
}
