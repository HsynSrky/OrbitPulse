import { useEffect, useState, useRef } from 'react';
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';

// Docker: Nginx reverse proxy üzerinden, Local: Vite proxy üzerinden
const HUB_URL = import.meta.env.VITE_SIGNALR_URL || (window.location.port === '5173'
    ? 'http://localhost:5000/telemetryHub'   // Vite dev server
    : `${window.location.origin}/telemetryHub` // Docker Nginx / Production
);

/**
 * useTelemetry — SignalR ile C# backend'den canlı uzay telemetri verisi alır.
 *
 * @returns {{ telemetry, connected, error }}
 *   telemetry: Son gelen SpaceTelemetry nesnesi
 *   connected: boolean — hub bağlantısı aktif mi
 *   error: string | null — bağlantı hatası
 */
export function useTelemetry() {
    const [telemetry, setTelemetry] = useState(null);
    const [connected, setConnected] = useState(false);
    const [error, setError] = useState(null);
    const connRef = useRef(null);

    useEffect(() => {
        let mounted = true;

        const connection = new HubConnectionBuilder()
            .withUrl(HUB_URL)
            .withAutomaticReconnect([1000, 2000, 5000, 10000]) // artan aralıklarla yeniden bağlan
            .configureLogging(LogLevel.Warning)
            .build();

        connRef.current = connection;

        connection.on('ReceiveTelemetry', (data) => {
            if (mounted) setTelemetry(data);
        });

        connection.onreconnecting(() => {
            if (mounted) setConnected(false);
        });

        connection.onreconnected(() => {
            if (mounted) { setConnected(true); setError(null); }
        });

        connection.onclose(() => {
            if (mounted) setConnected(false);
        });

        // Bağlantı başlat
        connection.start()
            .then(() => {
                if (mounted) { setConnected(true); setError(null); }
            })
            .catch((err) => {
                if (mounted) {
                    setError('SignalR bağlantısı kurulamadı');
                    console.warn('[useTelemetry] Bağlantı hatası:', err);
                }
            });

        return () => {
            mounted = false;
            connection.stop().catch(() => { });
        };
    }, []);

    return { telemetry, connected, error };
}
