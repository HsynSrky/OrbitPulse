import { useState, useEffect, useCallback, useRef } from 'react';
import {
    Radio, MapPin, Gauge, Globe2, RefreshCw, AlertCircle,
    Navigation, Satellite, Users, Clock, Wifi, Layers
} from 'lucide-react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, ReferenceLine, Area, AreaChart
} from 'recharts';

// hls.js CDN'den asenkron yükle
function loadHls() {
    return new Promise((resolve) => {
        if (window.Hls) { resolve(window.Hls); return; }
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.7/dist/hls.min.js';
        script.onload = () => resolve(window.Hls);
        script.onerror = () => resolve(null);
        document.head.appendChild(script);
    });
}

// ─── ISS Konum Hook ───────────────────────────────────────────────
function useISSPosition() {
    const [position, setPosition] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [history, setHistory] = useState([]);
    const [velocityHistory, setVelocityHistory] = useState([]);

    const fetchPosition = useCallback(async () => {
        try {
            const res = await fetch('https://api.wheretheiss.at/v1/satellites/25544');
            if (!res.ok) throw new Error('API yanıt vermedi');
            const data = await res.json();
            const pos = {
                latitude: parseFloat(data.latitude),
                longitude: parseFloat(data.longitude),
                altitude: parseFloat(data.altitude).toFixed(1),
                velocity: Math.round(data.velocity).toLocaleString('tr-TR'),
                velocityRaw: data.velocity,
                visibility: data.visibility,
                footprint: Math.round(data.footprint).toLocaleString('tr-TR'),
                timestamp: data.timestamp,
            };
            setPosition(pos);
            setHistory(prev => {
                const next = [...prev, { lat: pos.latitude, lon: pos.longitude }];
                return next.slice(-50);
            });
            setVelocityHistory(prev => {
                const t = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                const next = [...prev, { time: t, velocity: Math.round(data.velocity), altitude: parseFloat(data.altitude).toFixed(0) }];
                return next.slice(-20);
            });
            setLastUpdated(new Date().toLocaleTimeString('tr-TR'));
            setError(null);
        } catch (err) {
            try {
                const r2 = await fetch('https://api.open-notify.org/iss-now.json');
                if (!r2.ok) throw new Error();
                const d2 = await r2.json();
                const pos = {
                    latitude: parseFloat(d2.iss_position.latitude),
                    longitude: parseFloat(d2.iss_position.longitude),
                    altitude: '408.0',
                    velocity: Math.round(27600).toLocaleString('tr-TR'),
                    velocityRaw: 27600,
                    visibility: '—',
                    footprint: Math.round(4500).toLocaleString('tr-TR'),
                    timestamp: d2.timestamp,
                };
                setPosition(pos);
                setHistory(prev => [...prev, { lat: pos.latitude, lon: pos.longitude }].slice(-50));
                setVelocityHistory(prev => {
                    const t = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    return [...prev, { time: t, velocity: 27600, altitude: 408 }].slice(-20);
                });
                setLastUpdated(new Date().toLocaleTimeString('tr-TR'));
                setError(null);
            } catch {
                setError('ISS konumu alınamıyor');
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPosition();
        const iv = setInterval(fetchPosition, 5000);
        return () => clearInterval(iv);
    }, [fetchPosition]);

    return { position, loading, error, lastUpdated, history, velocityHistory, refresh: fetchPosition };
}

// ─── ISS Mürettebat ───────────────────────────────────────────────
function useISSCrew() {
    const [crew, setCrew] = useState(null);
    useEffect(() => {
        const sources = [
            'https://corsproxy.io/?url=http://api.open-notify.org/astros.json',
            'https://api.open-notify.org/astros.json',
        ];
        const tryNext = (idx) => {
            if (idx >= sources.length) {
                setCrew([
                    { name: 'Oleg Kononenko', craft: 'ISS' },
                    { name: 'Nikolai Chub', craft: 'ISS' },
                    { name: 'Tracy Dyson', craft: 'ISS' },
                    { name: 'Mike Barratt', craft: 'ISS' },
                    { name: 'Matthew Dominick', craft: 'ISS' },
                    { name: 'Jeanette Epps', craft: 'ISS' },
                    { name: 'Alexander Grebenkin', craft: 'ISS' },
                ]);
                return;
            }
            fetch(sources[idx])
                .then(r => r.json())
                .then(d => {
                    const issCrew = (d.people ?? []).filter(p => p.craft === 'ISS');
                    if (issCrew.length > 0) setCrew(issCrew);
                    else tryNext(idx + 1);
                })
                .catch(() => tryNext(idx + 1));
        };
        tryNext(0);
    }, []);
    return crew;
}

// ─── Gerçekçi Dünya Haritası (CartoDB + SVG overlay) ─────────────
function ISSWorldMap({ position, history }) {
    const containerRef = useRef(null);
    if (!position) {
        return (
            <div className="relative bg-slate-900/60 rounded-xl overflow-hidden border border-neon-cyan/10 flex items-center justify-center" style={{ minHeight: 320 }}>
                <div className="w-6 h-6 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    const W = 800, H = 400;
    const toXY = (lat, lon) => ({
        x: ((lon + 180) / 360) * W,
        y: ((90 - lat) / 180) * H,
    });

    const pos = toXY(position.latitude, position.longitude);

    // Yörünge path
    let pathD = '';
    const pathPoints = history.map(p => toXY(p.lat, p.lon));
    for (let i = 0; i < pathPoints.length; i++) {
        const curr = pathPoints[i];
        const prev = pathPoints[i - 1];
        if (i === 0) {
            pathD += `M ${curr.x} ${curr.y}`;
        } else {
            if (Math.abs(curr.x - prev.x) > 400) {
                pathD += ` M ${curr.x} ${curr.y}`;
            } else {
                pathD += ` L ${curr.x} ${curr.y}`;
            }
        }
    }

    // ISS görüş alanı (footprint ~4500 km → piksel cinsinden)
    const footRadius = 30;

    return (
        <div className="relative rounded-xl overflow-hidden border border-neon-cyan/20" ref={containerRef} style={{ background: '#0a0f1e' }}>
            {/* Gerçek dünya haritası — Natural Earth tile */}
            <div className="relative" style={{ paddingTop: '50%' }}>
                <img
                    src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Whole_world_-_land_and_oceans_12000.jpg/1280px-Whole_world_-_land_and_oceans_12000.jpg"
                    alt="Dünya Haritası"
                    className="absolute inset-0 w-full h-full object-cover opacity-40"
                    crossOrigin="anonymous"
                    style={{ filter: 'saturate(0.3) brightness(0.5) hue-rotate(200deg)' }}
                />
                {/* SVG overlay */}
                <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="absolute inset-0 w-full h-full"
                    style={{ display: 'block' }}
                >
                    <defs>
                        <filter id="issglow">
                            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                        <radialGradient id="footprintGrad2" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.18" />
                            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
                        </radialGradient>
                        <radialGradient id="issGlowGrad" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
                            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
                        </radialGradient>
                    </defs>

                    {/* Izgara çizgileri */}
                    {[-60, -30, 0, 30, 60].map(lat => {
                        const y = toXY(lat, 0).y;
                        return (
                            <line key={lat} x1="0" y1={y} x2={W} y2={y}
                                stroke={lat === 0 ? 'rgba(34,211,238,0.25)' : 'rgba(255,255,255,0.06)'}
                                strokeWidth={lat === 0 ? 1 : 0.5}
                            />
                        );
                    })}
                    {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map(lon => {
                        const x = toXY(0, lon).x;
                        return (
                            <line key={lon} x1={x} y1="0" x2={x} y2={H}
                                stroke="rgba(255,255,255,0.05)" strokeWidth="0.5"
                            />
                        );
                    })}

                    {/* ISS yörünge eğimi (~51.6°) görsel çizgisi */}
                    <line x1="0" y1={toXY(51.6, -180).y} x2={W} y2={toXY(-51.6, 180).y}
                        stroke="rgba(34,211,238,0.06)" strokeWidth="0.5" strokeDasharray="4 6"
                    />

                    {/* Yörünge izi */}
                    {pathD && (
                        <path
                            d={pathD}
                            fill="none"
                            stroke="rgba(34,211,238,0.5)"
                            strokeWidth="2"
                            strokeDasharray="5 3"
                            strokeLinecap="round"
                        />
                    )}

                    {/* Görüş alanı */}
                    <circle cx={pos.x} cy={pos.y} r={footRadius}
                        fill="url(#footprintGrad2)"
                        stroke="rgba(34,211,238,0.25)" strokeWidth="0.8"
                    />

                    {/* ISS parlaklık halkası */}
                    <circle cx={pos.x} cy={pos.y} r={footRadius * 0.35}
                        fill="url(#issGlowGrad)"
                    />

                    {/* ISS sembolü */}
                    <g filter="url(#issglow)">
                        <circle cx={pos.x} cy={pos.y} r="5.5" fill="#22d3ee" opacity="0.95" />
                        {/* ISS kanatları */}
                        <line x1={pos.x - 13} y1={pos.y} x2={pos.x + 13} y2={pos.y}
                            stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1={pos.x - 13} y1={pos.y - 2} x2={pos.x - 13} y2={pos.y + 2}
                            stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" />
                        <line x1={pos.x + 13} y1={pos.y - 2} x2={pos.x + 13} y2={pos.y + 2}
                            stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" />
                        <line x1={pos.x} y1={pos.y - 7} x2={pos.x} y2={pos.y + 7}
                            stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" />
                    </g>

                    {/* Koordinat etiketi — balonlu */}
                    <rect x={pos.x + 14} y={pos.y - 16} width="120" height="18" rx="3"
                        fill="rgba(0,0,0,0.65)" />
                    <text x={pos.x + 18} y={pos.y - 3}
                        fill="#22d3ee" fontSize="9.5" fontFamily="monospace">
                        {position.latitude.toFixed(2)}°, {position.longitude.toFixed(2)}°
                    </text>
                </svg>
            </div>

            {/* Bilgi overlay */}
            <div className="absolute bottom-2 left-3 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
                <span className="text-[9px] font-mono text-neon-cyan opacity-70">
                    ISS GERÇEK ZAMANLI · 5s GÜNCELLENİYOR
                </span>
            </div>
            <div className="absolute bottom-2 right-3 text-[9px] font-mono text-space-600">
                Natural Earth Projeksiyonu
            </div>
        </div>
    );
}

// ─── ISS Hız / İrtifa Grafiği ─────────────────────────────────────
function ISSChart({ velocityHistory }) {
    if (velocityHistory.length < 2) return null;

    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload?.length) return null;
        return (
            <div className="glass-card p-2 text-[10px] font-mono border border-neon-cyan/20">
                <p className="text-space-400">{label}</p>
                <p className="text-neon-amber">Hız: {payload[0]?.value?.toLocaleString('tr-TR')} km/h</p>
                {payload[1] && <p className="text-neon-blue">İrtifa: {payload[1]?.value} km</p>}
            </div>
        );
    };

    return (
        <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-3">
                <Gauge size={13} className="text-neon-amber" />
                <span className="text-[10px] font-mono uppercase tracking-wider text-space-500">
                    Canlı Hız & İrtifa Grafiği
                </span>
                <span className="ml-auto text-[9px] font-mono text-space-600">Son {velocityHistory.length} ölçüm</span>
            </div>
            <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={velocityHistory} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <defs>
                        <linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="altGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" />
                    <XAxis dataKey="time" tick={{ fontSize: 8, fill: '#475569' }} interval="preserveStartEnd" />
                    <YAxis yAxisId="vel" tick={{ fontSize: 8, fill: '#475569' }} width={45}
                        tickFormatter={v => `${(v / 1000).toFixed(0)}K`} domain={['dataMin - 100', 'dataMax + 100']} />
                    <YAxis yAxisId="alt" orientation="right" tick={{ fontSize: 8, fill: '#475569' }} width={35}
                        domain={['dataMin - 5', 'dataMax + 5']} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area yAxisId="vel" type="monotone" dataKey="velocity" stroke="#f59e0b" strokeWidth={1.5}
                        fill="url(#velGrad)" dot={false} />
                    <Area yAxisId="alt" type="monotone" dataKey="altitude" stroke="#60a5fa" strokeWidth={1.5}
                        fill="url(#altGrad)" dot={false} />
                </AreaChart>
            </ResponsiveContainer>
            <div className="flex items-center gap-4 mt-2">
                <span className="flex items-center gap-1 text-[9px] font-mono text-neon-amber">
                    <span className="w-2.5 h-0.5 bg-neon-amber rounded inline-block" /> Hız (km/h)
                </span>
                <span className="flex items-center gap-1 text-[9px] font-mono text-neon-blue">
                    <span className="w-2.5 h-0.5 bg-neon-blue rounded inline-block" /> İrtifa (km)
                </span>
            </div>
        </div>
    );
}

// ─── NASA TV Stream Seçenekleri ──────────────────────────────────────
// Tüm kanallar NASA'nın resmi YouTube canlı akışlarını kullanıyor.
// Akamai HLS URL'leri tarayıcıdan CORS hatası verdiğinden YouTube embed tercih edilir.
const STREAMS = [
    {
        label: 'ISS HD View',
        desc: 'ISS Dünya Canlı Görüntüsü (HD)',
        youtube: 'https://www.youtube.com/embed/zPH5KtjJFaQ?autoplay=1&mute=1&rel=0&modestbranding=1',
        hls: 'https://ntv1.akamaized.net/hls/live/2014075/NASA-NTV1-HLS/master.m3u8',
    },
    {
        label: 'NASA TV',
        desc: 'NASA TV — Resmi Canlı Yayın',
        youtube: 'https://www.youtube.com/embed/live_stream?channel=UCVTomc35agH1wVZO4LGNJ-A&autoplay=1&mute=1&rel=0&modestbranding=1',
        hls: 'https://ntv1.akamaized.net/hls/live/2014075/NASA-NTV1-HLS/master.m3u8',
    },
    {
        label: 'NASA TV Media',
        desc: 'NASA TV Media — Basın Kanalı',
        youtube: 'https://www.youtube.com/embed/live_stream?channel=UCryGec9PdUCLjpJW2QCs75Q&autoplay=1&mute=1&rel=0&modestbranding=1',
        hls: 'https://ntv2.akamaized.net/hls/live/2089940/NASA-NTV2-HLS/master.m3u8',
    },
];

// ─── NASA TV YouTube Player (ana çözüm) ──────────────────────────────
// HLS Akamai URL'leri tarayıcıda CORS hatası verdiğinden
// YouTube embed kullanılıyor — en güvenilir yayın kaynağı.
function NasaTvPlayer({ streamHls, streamLabel, position, streamYoutube }) {
    const videoRef = useRef(null);
    const hlsRef = useRef(null);
    const [ytError, setYtError] = useState(false);
    const [hlsStatus, setHlsStatus] = useState('loading');

    // 1. Tercih: YouTube embed (her zaman dene)
    // 2. Fallback: HLS (YouTube yoksa veya hata verdiyse)
    const showYoutube = streamYoutube && !ytError;

    // HLS fallback — sadece YouTube yoksa / hata verdiyse başlat
    useEffect(() => {
        if (showYoutube) return; // YouTube başarılıysa HLS başlatma
        if (!streamHls) { setHlsStatus('error'); return; }

        let destroyed = false;
        setHlsStatus('loading');

        async function initHls() {
            const Hls = await loadHls();
            if (destroyed || !videoRef.current) return;
            if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }

            if (Hls && Hls.isSupported()) {
                const hls = new Hls({ lowLatencyMode: true, liveDurationInfinity: true });
                hlsRef.current = hls;
                hls.loadSource(streamHls);
                hls.attachMedia(videoRef.current);
                hls.on(Hls.Events.MANIFEST_PARSED, () => {
                    if (destroyed) return;
                    videoRef.current?.play().catch(() => { });
                    setHlsStatus('playing');
                });
                hls.on(Hls.Events.ERROR, (_, data) => {
                    if (data.fatal) setHlsStatus('error');
                });
            } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
                videoRef.current.src = streamHls;
                videoRef.current.addEventListener('loadedmetadata', () => {
                    videoRef.current?.play().catch(() => { });
                    setHlsStatus('playing');
                }, { once: true });
            } else {
                setHlsStatus('error');
            }
        }

        initHls();
        return () => { destroyed = true; hlsRef.current?.destroy(); };
    }, [streamHls, showYoutube]);

    // ── YouTube iframe ──
    if (showYoutube) {
        return (
            <div className="relative bg-black" style={{ paddingTop: '56.25%' }}>
                <iframe
                    key={streamYoutube}
                    className="absolute inset-0 w-full h-full border-0"
                    src={streamYoutube}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    title={streamLabel}
                />
                {/* Canlı rozeti */}
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-lg
                      flex items-center gap-2 border border-white/10 pointer-events-none" style={{ zIndex: 1 }}>
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-[10px] text-white font-mono">{streamLabel}</span>
                    <span className="text-[9px] font-mono text-neon-cyan ml-1">nasa.gov</span>
                </div>
                {/* ISS konumu */}
                {position && (
                    <div className="absolute bottom-3 right-3 bg-black/80 backdrop-blur-sm
                          px-3 py-2 rounded-lg border border-neon-cyan/20 pointer-events-none" style={{ zIndex: 1 }}>
                        <p className="text-[9px] text-space-500 font-mono mb-0.5">ISS Konumu</p>
                        <p className="text-[11px] text-neon-cyan font-mono">
                            {position.latitude.toFixed(2)}° / {position.longitude.toFixed(2)}°
                        </p>
                    </div>
                )}
            </div>
        );
    }

    // ── HLS fallback ──
    return (
        <div className="relative bg-black" style={{ paddingTop: '56.25%' }}>
            <video ref={videoRef} muted playsInline autoPlay
                className="absolute inset-0 w-full h-full object-contain" />

            {hlsStatus === 'loading' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
                    <div className="w-8 h-8 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mb-3" />
                    <p className="text-xs text-neon-cyan font-mono">Bağlanıyor...</p>
                    <p className="text-[10px] text-space-500 font-mono mt-1">{streamLabel}</p>
                </div>
            )}

            {hlsStatus === 'error' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 gap-3 p-4 text-center">
                    <AlertCircle size={28} className="text-red-400" />
                    <p className="text-sm text-red-400 font-mono">Stream yüklenemedi</p>
                    <a
                        href="https://www.nasa.gov/nasatv/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-neon-cyan font-mono underline hover:text-white transition-colors"
                    >
                        nasa.gov/nasatv/ → Tarayıcıda aç
                    </a>
                </div>
            )}

            {hlsStatus === 'playing' && (
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-lg
                      flex items-center gap-2 border border-white/10 z-10">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-[10px] text-white font-mono">{streamLabel}</span>
                </div>
            )}

            {position && hlsStatus === 'playing' && (
                <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-sm
                      px-3 py-2 rounded-lg border border-neon-cyan/20 z-10">
                    <p className="text-[9px] text-space-500 font-mono mb-0.5">ISS Konumu</p>
                    <p className="text-[11px] text-neon-cyan font-mono">
                        {position.latitude.toFixed(2)}° / {position.longitude.toFixed(2)}°
                    </p>
                </div>
            )}
        </div>
    );
}

// ─── Ana Bileşen ──────────────────────────────────────────────────
export default function ISSLive() {
    const { position, loading, error, lastUpdated, history, velocityHistory, refresh } = useISSPosition();
    const crew = useISSCrew();
    const [streamIdx, setStreamIdx] = useState(0);

    return (
        <div className="space-y-5 animate-slide-in">
            {/* ── Header */}
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-neon-cyan/10 border border-neon-cyan/20 flex items-center justify-center">
                    <Satellite size={20} className="text-neon-cyan" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">ISS Canlı İzleme</h1>
                    <p className="text-sm text-space-500">Uluslararası Uzay İstasyonu — Gerçek Zamanlı Konum &amp; Yayın</p>
                </div>
                <div className="ml-auto flex items-center gap-3">
                    {lastUpdated && (
                        <span className="text-[10px] text-space-600 font-mono hidden sm:block">
                            <Clock size={10} className="inline mr-1" />{lastUpdated}
                        </span>
                    )}
                    <button
                        onClick={refresh}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-space-500
                                   hover:text-neon-cyan hover:bg-white/5 transition-all"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                    </button>
                    <div className="flex items-center gap-2 bg-neon-green/10 border border-neon-green/20 px-3 py-1.5 rounded-full">
                        <div className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
                        <span className="text-[11px] text-neon-green font-mono">CANLI</span>
                    </div>
                </div>
            </div>

            {/* ── 2 Kolon: Harita + Metrikler */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Sol: Dünya Haritası */}
                <div className="lg:col-span-2 space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                        <MapPin size={13} className="text-neon-cyan" />
                        <span className="text-[10px] font-mono uppercase tracking-wider text-space-500">
                            Gerçek Zamanlı Konum Haritası
                        </span>
                        <Layers size={11} className="ml-auto text-space-600" />
                        <span className="text-[9px] font-mono text-space-600">Natural Earth</span>
                    </div>
                    <ISSWorldMap position={position} history={history} />
                </div>

                {/* Sağ: Metrik kartlar */}
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
                    {[
                        {
                            label: 'Enlem', value: position ? `${position.latitude.toFixed(4)}°` : '—',
                            sub: 'Latitude', icon: MapPin, color: 'text-neon-cyan',
                        },
                        {
                            label: 'Boylam', value: position ? `${position.longitude.toFixed(4)}°` : '—',
                            sub: 'Longitude', icon: Navigation, color: 'text-neon-cyan',
                        },
                        {
                            label: 'İrtifa', value: position ? `${position.altitude} km` : '—',
                            sub: 'Altitude', icon: Globe2, color: 'text-neon-blue',
                        },
                        {
                            label: 'Hız', value: position ? `${position.velocity} km/h` : '—',
                            sub: 'Orbital Speed', icon: Gauge, color: 'text-neon-purple',
                        },
                    ].map((m, i) => {
                        const Icon = m.icon;
                        return (
                            <div key={i} className="glass-card p-4">
                                <div className="flex items-center gap-1.5 mb-1">
                                    <Icon size={12} className={m.color} />
                                    <span className="text-[9px] font-mono uppercase text-space-500">{m.sub}</span>
                                </div>
                                <p className={`text-lg font-mono font-bold leading-none ${m.color} ${loading && !position ? 'opacity-40' : ''}`}>
                                    {loading && !position ? '——' : m.value}
                                </p>
                                <p className="text-[10px] text-space-600 mt-0.5">{m.label}</p>
                            </div>
                        );
                    })}
                </div>
            </div>

            {error && (
                <div className="glass-card p-3 border border-red-500/20 flex items-center gap-2">
                    <AlertCircle size={13} className="text-red-400 shrink-0" />
                    <span className="text-xs text-red-400">{error}</span>
                </div>
            )}

            {/* ── Canlı Hız/İrtifa Grafiği */}
            <ISSChart velocityHistory={velocityHistory} />

            {/* ── İkincil metrikler */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="glass-card p-4 text-center">
                    <Users size={18} className="mx-auto mb-1.5 text-neon-green" />
                    <p className="text-2xl font-bold font-mono text-neon-green">
                        {crew ? crew.length : '—'}
                    </p>
                    <p className="text-[10px] text-space-600 mt-0.5 font-mono">Mürettebat</p>
                </div>
                <div className="glass-card p-4 text-center">
                    <span className="block text-xl mb-1">🌍</span>
                    <p className="text-2xl font-bold font-mono text-neon-amber">15.5</p>
                    <p className="text-[10px] text-space-600 mt-0.5 font-mono">Tur/Gün</p>
                </div>
                <div className="glass-card p-4 text-center">
                    <span className="block text-xl mb-1">⏱️</span>
                    <p className="text-2xl font-bold font-mono text-neon-cyan">~92</p>
                    <p className="text-[10px] text-space-600 mt-0.5 font-mono">dk / Tur</p>
                </div>
                <div className="glass-card p-4 text-center">
                    <span className="block text-xl mb-1">📡</span>
                    <p className="text-2xl font-bold font-mono text-neon-purple">
                        {position?.footprint ?? '4.500'}
                    </p>
                    <p className="text-[10px] text-space-600 mt-0.5 font-mono">Görüş Alanı km</p>
                </div>
            </div>

            {/* ── Mürettebat listesi */}
            {crew && crew.length > 0 && (
                <div className="glass-card p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
                        <h3 className="text-[10px] font-mono uppercase tracking-wider text-space-500">
                            ISS'teki Astronotlar — {crew.length} Kişi
                        </h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {crew.map((p, i) => (
                            <span key={i} className="text-[11px] font-mono text-neon-cyan px-3 py-1.5
                                   bg-neon-cyan/5 rounded-full border border-neon-cyan/20">
                                👨‍🚀 {p.name}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* ── NASA TV Canlı Yayın */}
            <div className="glass-card overflow-hidden neon-glow-cyan">
                <div className="px-4 py-3 border-b border-white/5 flex items-center gap-2">
                    <Wifi size={14} className="text-red-400 animate-pulse" />
                    <h3 className="text-xs font-mono uppercase tracking-wider text-space-500">NASA TV — Canlı Yayın</h3>
                    <div className="ml-auto flex gap-1">
                        {STREAMS.map((s, i) => (
                            <button
                                key={i}
                                onClick={() => setStreamIdx(i)}
                                className={`text-[9px] font-mono px-2 py-1 rounded border transition-all ${streamIdx === i
                                    ? 'bg-neon-cyan/10 border-neon-cyan/30 text-neon-cyan'
                                    : 'border-white/10 text-space-500 hover:text-white'
                                    }`}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                </div>
                <NasaTvPlayer
                    key={streamIdx}
                    streamHls={STREAMS[streamIdx].hls}
                    streamLabel={STREAMS[streamIdx].desc}
                    streamYoutube={STREAMS[streamIdx].youtube}
                    position={position}
                />
            </div>

            {/* ── Fun Fact */}
            <div className="glass-card p-4 border-neon-amber/10">
                <div className="flex items-start gap-3">
                    <span className="text-2xl">🛸</span>
                    <p className="text-sm text-space-400 leading-relaxed">
                        ISS, saatte yaklaşık{' '}
                        <span className="text-neon-amber font-mono">
                            {position?.velocity ?? '27.600'} km
                        </span>{' '}
                        hızla hareket eder — bu, ses hızının 23 katıdır.
                        Görüş alanı yaklaşık <span className="text-neon-cyan font-mono">{position?.footprint ?? '4.500'}</span> km çapındadır
                        ve her 92 dakikada bir Dünya'yı tamamlar.
                    </p>
                </div>
            </div>
        </div>
    );
}
