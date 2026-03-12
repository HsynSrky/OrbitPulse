import { useTelemetry } from '../hooks/useTelemetry';
import { Activity, Wifi, WifiOff, Zap, Gauge, Navigation, Radio } from 'lucide-react';
import { useState, useEffect } from 'react';

/**
 * TelemetryWidget — SignalR'dan gelen canlı ISS telemetri verisini
 * sağ üst köşede fütüristik floating panel olarak gösterir.
 */
export default function TelemetryWidget() {
    const { telemetry, connected, error } = useTelemetry();
    const [flash, setFlash] = useState(false);
    const [collapsed, setCollapsed] = useState(false);

    // Veri gelince kısa flash efekti
    useEffect(() => {
        if (!telemetry) return;
        setFlash(true);
        const t = setTimeout(() => setFlash(false), 400);
        return () => clearTimeout(t);
    }, [telemetry?.tickCount]);

    const fmt = (v, decimals = 1) =>
        v !== undefined && v !== null ? Number(v).toFixed(decimals) : '—';

    const radiationColor = !telemetry ? 'text-space-500' :
        telemetry.inSouthAtlanticAnomaly ? 'text-red-400' :
            telemetry.radiationMsvH > 1 ? 'text-neon-amber' : 'text-neon-green';

    const kpColor = !telemetry ? 'text-space-500' :
        telemetry.geomagneticKpIndex >= 5 ? 'text-red-400' :
            telemetry.geomagneticKpIndex >= 3 ? 'text-neon-amber' : 'text-neon-green';

    return (
        <div
            className="fixed top-4 right-4 z-50 select-none"
            style={{ fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}
        >
            {/* Ana kart */}
            <div
                className={`
                    backdrop-blur-xl bg-black/60 border rounded-2xl shadow-2xl
                    transition-all duration-300 overflow-hidden
                    ${connected
                        ? 'border-neon-cyan/30 shadow-neon-cyan/10'
                        : 'border-space-700/50 shadow-black/50'}
                    ${flash ? 'border-neon-cyan/60' : ''}
                `}
                style={{ minWidth: collapsed ? 'auto' : '220px' }}
            >
                {/* Header */}
                <button
                    onClick={() => setCollapsed(c => !c)}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/5 transition-colors"
                >
                    {/* Canlı indikatör */}
                    <div className="relative flex items-center justify-center">
                        <div className={`w-2 h-2 rounded-full ${connected ? 'bg-neon-cyan' : error ? 'bg-red-500' : 'bg-neon-amber'
                            }`} />
                        {connected && (
                            <div className="absolute w-2 h-2 rounded-full bg-neon-cyan animate-ping opacity-75" />
                        )}
                    </div>

                    {!collapsed && (
                        <>
                            <span className="text-[9px] uppercase tracking-widest text-neon-cyan font-bold flex-1 text-left">
                                ISS Telemetri
                            </span>
                            <span className={`text-[8px] uppercase tracking-wider ${connected ? 'text-neon-cyan' : 'text-space-500'
                                }`}>
                                {connected ? '● LIVE' : error ? '✕ OFFLINE' : '○ BAĞL...'}
                            </span>
                        </>
                    )}
                </button>

                {/* Veri satırları */}
                {!collapsed && (
                    <div className="px-3 pb-3 space-y-2">
                        {/* Hız */}
                        <Row
                            icon={<Gauge size={10} />}
                            label="Hız"
                            value={telemetry ? `${Number(fmt(telemetry.velocityKmh, 0)).toLocaleString('tr-TR')} km/h` : '—'}
                            color="text-neon-amber"
                        />
                        {/* İrtifa */}
                        <Row
                            icon={<Navigation size={10} />}
                            label="İrtifa"
                            value={telemetry ? `${fmt(telemetry.altitudeKm)} km` : '—'}
                            color="text-neon-blue"
                        />
                        {/* Radyasyon */}
                        <Row
                            icon={<Activity size={10} />}
                            label="Radyasyon"
                            value={telemetry ? `${fmt(telemetry.radiationMsvH, 3)} mSv/h` : '—'}
                            color={radiationColor}
                            blink={telemetry?.inSouthAtlanticAnomaly}
                            simulated={telemetry?.isRadiationSimulated}
                        />
                        {/* Solar Flux */}
                        <Row
                            icon={<Zap size={10} />}
                            label="Solar"
                            value={telemetry ? `${fmt(telemetry.solarFluxSfu)} sfu` : '—'}
                            color="text-neon-purple"
                            simulated={telemetry?.isSolarSimulated}
                        />
                        {/* Jeomanyetik Kp */}
                        <Row
                            icon={<Radio size={10} />}
                            label="Kp İndexi"
                            value={telemetry ? `${telemetry.geomagneticKpIndex}` : '—'}
                            color={kpColor}
                            simulated={telemetry?.isKpSimulated}
                        />

                        {/* SAA uyarı */}
                        {telemetry?.inSouthAtlanticAnomaly && (
                            <div className="mt-1 px-2 py-1 rounded-lg bg-red-500/15 border border-red-500/30 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                <span className="text-[8px] text-red-400 uppercase tracking-wider">Güney Atlantik Anomalisi</span>
                            </div>
                        )}

                        {/* Konum */}
                        {telemetry && (
                            <div className="mt-1 pt-2 border-t border-white/5 flex justify-between">
                                <span className="text-[8px] text-space-500">LAT</span>
                                <span className="text-[8px] text-space-400">{fmt(telemetry.latitude, 2)}°</span>
                                <span className="text-[8px] text-space-500">LON</span>
                                <span className="text-[8px] text-space-400">{fmt(telemetry.longitude, 2)}°</span>
                            </div>
                        )}

                        {/* Bağlantı hatası */}
                        {error && !connected && (
                            <div className="flex items-center gap-1.5 pt-1">
                                <WifiOff size={9} className="text-red-400 shrink-0" />
                                <span className="text-[8px] text-red-400">Backend bağlantısı yok</span>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

function Row({ icon, label, value, color, blink, simulated }) {
    return (
        <div className="flex items-center gap-2">
            <span className="text-space-600 shrink-0">{icon}</span>
            <span className="text-[9px] text-space-500 w-14 shrink-0">{label}</span>
            <span className={`text-[10px] font-bold ml-auto ${color} ${blink ? 'animate-pulse' : ''}`}>
                {value}
            </span>
            {simulated && (
                <span className="text-[7px] font-mono text-neon-amber opacity-70 shrink-0">SİM</span>
            )}
        </div>
    );
}
