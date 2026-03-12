import { useState, useCallback, useEffect } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Cell, ScatterChart, Scatter, ZAxis,
} from 'recharts';
import {
    ShieldAlert, Search, AlertTriangle, ShieldCheck, Crosshair, Zap, Star, ExternalLink
} from 'lucide-react';
import { nasaApi } from '../services/nasaApi';
import { apodApi } from '../services/nasaNativeApi';

function CustomTooltip({ active, payload }) {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
        <div className="glass-card p-4 text-sm border border-white/10 max-w-[260px]">
            <p className="font-bold text-white mb-2 truncate">{d.fullName}</p>
            <div className="space-y-1.5">
                <p className="text-space-400">📏 Çap: <span className="text-neon-cyan">{d.diameterMin.toFixed(3)} – {d.diameterMax.toFixed(3)} km</span></p>
                <p className="text-space-400">🚀 Hız: <span className="text-neon-amber">{d.velocity.toFixed(2)} km/s</span></p>
                <p className="text-space-400">🎯 Mesafe: <span className="text-neon-purple">{Number(d.missDistance).toLocaleString('tr-TR')} km</span></p>
                <p className="text-space-400">⚡ Parlaklık: <span className="text-neon-blue">{d.magnitude?.toFixed(1) ?? '—'} mag</span></p>
                <p>{d.isHazardous
                    ? <span className="text-danger">⚠️ Potansiyel Tehlikeli Nesne</span>
                    : <span className="text-safe">✅ Güvenli Yörünge</span>}</p>
            </div>
        </div>
    );
}

// APOD banner — tam resim gösterimli
function ApodMiniCard({ apod }) {
    if (!apod) return null;
    // NASA API snake_case döndürür: media_type, hdurl, url
    const isImage = apod.media_type === 'image' || apod.mediaType === 'image';
    const imgUrl = apod.hdurl || apod.url;

    return (
        <div className="glass-card overflow-hidden">
            {isImage ? (
                <div className="relative" style={{ minHeight: '220px' }}>
                    <img
                        src={imgUrl}
                        alt={apod.title}
                        className="w-full object-cover"
                        style={{ maxHeight: '280px', width: '100%', display: 'block' }}
                        onError={e => { e.target.style.display = 'none'; }}
                    />
                    {/* Karanlık gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    {/* İçerik */}
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                        <div className="flex items-center gap-2 mb-1">
                            <Star size={12} className="text-neon-amber shrink-0" />
                            <p className="text-[10px] font-mono text-neon-amber uppercase tracking-wider">NASA — Günün Fotoğrafı</p>
                            {apod.date && (
                                <span className="ml-auto text-[9px] font-mono text-space-500">{apod.date}</span>
                            )}
                        </div>
                        <h4 className="text-sm font-bold text-white mb-1">{apod.title}</h4>
                        <p className="text-[11px] text-space-300 line-clamp-2 leading-relaxed">{apod.explanation}</p>
                        {apod.copyright && (
                            <p className="text-[10px] text-space-600 mt-1">© {apod.copyright}</p>
                        )}
                    </div>
                </div>
            ) : (
                // Video / diğer medya türleri
                <div className="flex gap-0">
                    {apod.url && (
                        <div className="w-40 shrink-0 overflow-hidden bg-black">
                            <iframe
                                src={apod.url}
                                title={apod.title}
                                className="w-full h-full"
                                style={{ minHeight: '100px', border: 0 }}
                                allowFullScreen
                            />
                        </div>
                    )}
                    <div className="p-4 flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <Star size={12} className="text-neon-amber shrink-0" />
                            <p className="text-[10px] font-mono text-space-500 uppercase tracking-wider">Günün İçeriği</p>
                        </div>
                        <h4 className="text-sm font-semibold text-white truncate mb-1">{apod.title}</h4>
                        <p className="text-[11px] text-space-400 line-clamp-3 leading-relaxed">{apod.explanation}</p>
                        {apod.copyright && (
                            <p className="text-[10px] text-space-600 mt-1">© {apod.copyright}</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function CosmicThreat() {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0];
    const [startDate, setStartDate] = useState(weekAgo);
    const [endDate, setEndDate] = useState(today);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [apod, setApod] = useState(null);
    const [chartType, setChartType] = useState('bar'); // 'bar' | 'scatter'

    // APOD'u sayfa açılışında çek
    useEffect(() => {
        apodApi.getApod()
            .then(d => setApod(d))
            .catch(() => { });
    }, []);

    const fetchAsteroids = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await nasaApi.fetchAsteroids(startDate, endDate);
            setData(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [startDate, endDate]);

    const chartData = data?.asteroids
        ?.map((a) => ({
            name: a.name.replace(/[()]/g, '').trim().substring(0, 12),
            fullName: a.name,
            missDistance: parseFloat(a.missDistanceKm),
            velocity: parseFloat(a.relativeVelocityKmPerSec),
            diameterMin: parseFloat(a.estimatedDiameterMinKm),
            diameterMax: parseFloat(a.estimatedDiameterMaxKm),
            magnitude: a.absoluteMagnitude,
            isHazardous: a.isPotentiallyHazardous,
            closeApproachDate: a.closeApproachDate,
        }))
        ?.sort((a, b) => a.missDistance - b.missDistance)
        ?.slice(0, 20) || [];

    const hazardousCount = chartData.filter(d => d.isHazardous).length;
    const safeCount = chartData.length - hazardousCount;
    const closestKm = chartData[0]?.missDistance;
    const fastestKms = chartData.reduce((max, d) => Math.max(max, d.velocity), 0);

    return (
        <div className="space-y-6 animate-slide-in">
            {/* Page Header */}
            <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20
                        flex items-center justify-center">
                    <ShieldAlert size={20} className="text-red-400" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">Kozmik Tehdit Paneli</h1>
                    <p className="text-sm text-space-500">Yakın Dünya Nesnelerini (NEO) izle ve analiz et</p>
                </div>
            </div>

            {/* APOD Banner */}
            {apod && <ApodMiniCard apod={apod} />}

            {/* Search Bar */}
            <div className="glass-card p-5">
                <div className="flex flex-wrap items-end gap-4">
                    <div className="flex-1 min-w-[150px]">
                        <label className="block text-[11px] text-space-500 font-mono uppercase tracking-wider mb-1.5">
                            Başlangıç Tarihi
                        </label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full bg-space-900 border border-space-700 rounded-lg px-3 py-2.5 text-sm
                         text-gray-300 focus:outline-none focus:border-neon-cyan/50 transition-colors"
                        />
                    </div>
                    <div className="flex-1 min-w-[150px]">
                        <label className="block text-[11px] text-space-500 font-mono uppercase tracking-wider mb-1.5">
                            Bitiş Tarihi
                        </label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full bg-space-900 border border-space-700 rounded-lg px-3 py-2.5 text-sm
                         text-gray-300 focus:outline-none focus:border-neon-cyan/50 transition-colors"
                        />
                    </div>
                    <button
                        onClick={fetchAsteroids}
                        disabled={loading}
                        className="px-6 py-2.5 bg-gradient-to-r from-red-600 to-red-500 rounded-lg text-sm
                       font-semibold text-white hover:opacity-90 transition-all disabled:opacity-50
                       shadow-[0_0_20px_rgba(239,68,68,0.2)] flex items-center gap-2"
                    >
                        <Search size={16} />
                        {loading ? 'Taranıyor...' : 'Tehdit Tara'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="glass-card p-4 border-danger/30 flex items-center gap-3">
                    <AlertTriangle size={18} className="text-danger shrink-0" />
                    <p className="text-sm text-danger">{error}</p>
                </div>
            )}

            {/* Stats */}
            {data && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-slide-in">
                    <div className="glass-card p-5 text-center neon-border-cyan">
                        <Crosshair size={22} className="mx-auto mb-2 text-neon-cyan" />
                        <p className="text-3xl font-bold text-white">{data.count}</p>
                        <p className="text-xs text-space-500 mt-1 font-mono uppercase">Tespit</p>
                    </div>
                    <div className="glass-card p-5 text-center border-danger/20">
                        <AlertTriangle size={22} className="mx-auto mb-2 text-danger" />
                        <p className="text-3xl font-bold text-danger">{hazardousCount}</p>
                        <p className="text-xs text-space-500 mt-1 font-mono uppercase">Tehlikeli</p>
                    </div>
                    <div className="glass-card p-5 text-center border-safe/20">
                        <ShieldCheck size={22} className="mx-auto mb-2 text-safe" />
                        <p className="text-3xl font-bold text-safe">{safeCount}</p>
                        <p className="text-xs text-space-500 mt-1 font-mono uppercase">Güvenli</p>
                    </div>
                    <div className="glass-card p-5 text-center">
                        <Zap size={22} className="mx-auto mb-2 text-neon-amber" />
                        <p className="text-2xl font-bold text-neon-amber font-mono">
                            {fastestKms.toFixed(1)}
                        </p>
                        <p className="text-xs text-space-500 mt-1 font-mono uppercase">km/s maks hız</p>
                    </div>
                </div>
            )}

            {/* En yakın asteroid özeti */}
            {closestKm && (
                <div className="glass-card p-4 flex items-center gap-3 neon-border-cyan animate-slide-in">
                    <div className="w-8 h-8 rounded-lg bg-neon-cyan/10 flex items-center justify-center shrink-0">
                        <Crosshair size={16} className="text-neon-cyan" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs text-space-500 font-mono uppercase">En Yakın Asteroid</p>
                        <p className="text-sm text-white font-semibold truncate">{chartData[0]?.fullName}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-lg font-mono neon-text-cyan">
                            {closestKm >= 1e6
                                ? `${(closestKm / 1e6).toFixed(2)}M km`
                                : `${(closestKm / 1000).toFixed(1)}K km`}
                        </p>
                        {chartData[0]?.isHazardous && (
                            <span className="text-[10px] text-danger font-mono">⚠ TEHLİKELİ</span>
                        )}
                    </div>
                </div>
            )}

            {/* Chart */}
            {chartData.length > 0 && (
                <div className="glass-card p-6 animate-slide-in" style={{ animationDelay: '0.15s' }}>
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Zap size={16} className="text-neon-cyan" />
                            <h3 className="text-sm font-semibold text-white">
                                En Yakın {chartData.length} Asteroid — Dünya Uzaklığı (km)
                            </h3>
                        </div>
                        <div className="flex items-center gap-4 text-[11px] font-mono">
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-sm bg-danger" /> Tehlikeli
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-sm bg-safe" /> Güvenli
                            </span>
                        </div>
                    </div>
                    <ResponsiveContainer width="100%" height={Math.max(320, chartData.length * 32)}>
                        <BarChart
                            data={chartData}
                            layout="vertical"
                            margin={{ top: 4, right: 60, bottom: 4, left: 8 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.15)" horizontal={false} />
                            {/* İsimler sol YAxis — taşma yok */}
                            <YAxis
                                type="category"
                                dataKey="name"
                                width={110}
                                tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'monospace' }}
                                tickLine={false}
                            />
                            {/* Değerler alt XAxis */}
                            <XAxis
                                type="number"
                                tick={{ fontSize: 9, fill: '#64748b' }}
                                tickFormatter={(v) =>
                                    v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : String(v)
                                }
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(34,211,238,0.05)' }} />
                            <Bar dataKey="missDistance" radius={[0, 4, 4, 0]} maxBarSize={22}>
                                {chartData.map((entry, idx) => (
                                    <Cell key={idx} fill={entry.isHazardous ? '#ef4444' : '#10b981'} fillOpacity={0.85} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* Asteroid tablosu — tam detay */}
            {chartData.length > 0 && (
                <div className="glass-card overflow-hidden animate-slide-in" style={{ animationDelay: '0.2s' }}>
                    <div className="px-5 py-3 border-b border-white/5">
                        <h3 className="text-sm font-semibold text-white">Detaylı Asteroid Listesi</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b border-white/5">
                                    {['Ad', 'Tarih', 'Mesafe (km)', 'Hız (km/s)', 'Çap Min', 'Çap Max', 'Durum'].map(h => (
                                        <th key={h} className="px-4 py-2.5 text-left font-mono text-space-500 uppercase tracking-wider whitespace-nowrap">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {chartData.map((a, i) => (
                                    <tr key={i} className={`border-b border-white/3 hover:bg-white/2 transition-colors ${a.isHazardous ? 'bg-red-500/2' : ''}`}>
                                        <td className="px-4 py-2.5 font-medium whitespace-nowrap" style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis' }} title={a.fullName}>
                                            <span className="text-white">{a.fullName.replace(/[()]/g, '').trim()}</span>
                                        </td>
                                        <td className="px-4 py-2.5 text-space-400 font-mono whitespace-nowrap">{a.closeApproachDate}</td>
                                        <td className="px-4 py-2.5 text-neon-cyan font-mono whitespace-nowrap">
                                            {a.missDistance >= 1e6
                                                ? `${(a.missDistance / 1e6).toFixed(2)}M`
                                                : `${(a.missDistance / 1000).toFixed(1)}K`}
                                        </td>
                                        <td className="px-4 py-2.5 text-neon-amber font-mono">{a.velocity.toFixed(2)}</td>
                                        <td className="px-4 py-2.5 text-space-400 font-mono">{a.diameterMin.toFixed(3)}</td>
                                        <td className="px-4 py-2.5 text-space-400 font-mono">{a.diameterMax.toFixed(3)}</td>
                                        <td className="px-4 py-2.5">
                                            {a.isHazardous
                                                ? <span className="text-danger text-[10px] font-mono px-2 py-0.5 bg-danger/10 rounded-full border border-danger/20">⚠ TEHLİKELİ</span>
                                                : <span className="text-safe text-[10px] font-mono px-2 py-0.5 bg-safe/10 rounded-full border border-safe/20">✓ GÜVENLİ</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {!data && !loading && (
                <div className="glass-card p-12 text-center animate-fade-in">
                    <ShieldAlert size={48} className="mx-auto mb-4 text-space-600" />
                    <p className="text-space-500 text-sm">Tehdit taraması başlatmak için tarih aralığı seçin.</p>
                    <p className="text-space-600 text-xs mt-1 font-mono">NASA NeoWs API — max 7 günlük aralık</p>
                </div>
            )}
        </div>
    );
}
