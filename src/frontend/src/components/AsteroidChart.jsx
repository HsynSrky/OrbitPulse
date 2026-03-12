import { useState } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Cell, Legend
} from 'recharts';

const COLORS = {
    hazardous: '#ef4444',
    safe: '#10b981',
    bar: '#7c3aed',
    barHover: '#a855f7',
};

function CustomTooltip({ active, payload }) {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
        <div className="bg-space-800/95 backdrop-blur-lg border border-nebula-500/30 rounded-xl p-4 shadow-xl text-sm">
            <p className="font-bold text-white mb-2">{d.name}</p>
            <div className="space-y-1 text-gray-300">
                <p>📏 Çap: <span className="text-comet-400">{d.diameterMin.toFixed(3)} – {d.diameterMax.toFixed(3)} km</span></p>
                <p>🚀 Hız: <span className="text-star-400">{d.velocity.toFixed(2)} km/s</span></p>
                <p>🎯 Uzaklık: <span className="text-nebula-300">{Number(d.missDistance).toLocaleString('tr-TR')} km</span></p>
                <p>
                    {d.isHazardous
                        ? <span className="text-danger-400">⚠️ Potansiyel Tehlike</span>
                        : <span className="text-safe-400">✅ Güvenli</span>}
                </p>
            </div>
        </div>
    );
}

export default function AsteroidChart({ data, loading, error, onFetch }) {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0];
    const [startDate, setStartDate] = useState(weekAgo);
    const [endDate, setEndDate] = useState(today);

    // Chart verisi oluştur
    const chartData = data?.asteroids
        ?.map((a) => ({
            name: a.name.replace(/[()]/g, '').substring(0, 20),
            fullName: a.name,
            missDistance: a.missDistanceKm,
            velocity: a.relativeVelocityKmPerSec,
            diameterMin: a.estimatedDiameterMinKm,
            diameterMax: a.estimatedDiameterMaxKm,
            isHazardous: a.isPotentiallyHazardous,
        }))
        ?.sort((a, b) => a.missDistance - b.missDistance)
        ?.slice(0, 15) || [];

    const hazardousCount = chartData.filter((d) => d.isHazardous).length;
    const safeCount = chartData.length - hazardousCount;

    if (loading) {
        return (
            <div className="glass-card p-8 animate-pulse-glow">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-3 h-3 rounded-full bg-star-400 animate-pulse" />
                    <h2 className="text-xl font-bold text-star-300">Asteroid Takibi</h2>
                </div>
                <div className="h-80 rounded-xl bg-space-600 animate-pulse" />
            </div>
        );
    }

    return (
        <div className="glass-card overflow-hidden animate-slide-up" style={{ animationDelay: '0.2s' }}>
            {/* Header */}
            <div className="p-6 pb-0">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-star-400 shadow-[0_0_10px_rgba(245,158,11,0.6)]" />
                        <h2 className="text-xl font-bold text-star-300">
                            ☄️ Yakın Geçiş Yapan Asteroidler
                        </h2>
                    </div>
                    <span className="text-xs text-space-400 font-mono">NASA NeoWs</span>
                </div>

                {/* Date Range */}
                <div className="flex gap-2 mb-5 flex-wrap">
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="flex-1 min-w-[140px] bg-space-700 border border-space-500 rounded-lg px-3 py-2 text-sm
                       text-gray-300 focus:outline-none focus:border-star-500 transition-colors"
                    />
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="flex-1 min-w-[140px] bg-space-700 border border-space-500 rounded-lg px-3 py-2 text-sm
                       text-gray-300 focus:outline-none focus:border-star-500 transition-colors"
                    />
                    <button
                        onClick={() => onFetch(startDate, endDate)}
                        className="px-5 py-2 bg-gradient-to-r from-star-500 to-star-400 rounded-lg
                       text-sm font-semibold text-space-900 hover:opacity-90 transition-opacity
                       shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                    >
                        Asteroid Ara
                    </button>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="mx-6 mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                    ⚠️ {error}
                </div>
            )}

            {/* Stats Bar */}
            {data && (
                <div className="mx-6 mb-4 flex gap-3">
                    <div className="flex-1 bg-space-700/50 rounded-lg p-3 text-center border border-space-500/30">
                        <p className="text-2xl font-bold text-white">{data.count}</p>
                        <p className="text-xs text-space-400">Toplam Asteroid</p>
                    </div>
                    <div className="flex-1 bg-danger-500/10 rounded-lg p-3 text-center border border-danger-500/20">
                        <p className="text-2xl font-bold text-danger-400">{hazardousCount}</p>
                        <p className="text-xs text-danger-400/70">Tehlikeli</p>
                    </div>
                    <div className="flex-1 bg-safe-500/10 rounded-lg p-3 text-center border border-safe-500/20">
                        <p className="text-2xl font-bold text-safe-400">{safeCount}</p>
                        <p className="text-xs text-safe-400/70">Güvenli</p>
                    </div>
                </div>
            )}

            {/* Chart */}
            {chartData.length > 0 && (
                <div className="px-6 pb-6">
                    <p className="text-xs text-space-400 mb-3">
                        Dünyaya en yakın geçiş yapan {chartData.length} asteroid (km cinsinden uzaklık)
                    </p>
                    <ResponsiveContainer width="100%" height={350}>
                        <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 60, left: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(61,75,114,0.3)" />
                            <XAxis
                                dataKey="name"
                                tick={{ fontSize: 10, fill: '#94a3b8' }}
                                angle={-40}
                                textAnchor="end"
                                height={70}
                            />
                            <YAxis
                                tick={{ fontSize: 11, fill: '#94a3b8' }}
                                tickFormatter={(v) =>
                                    v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : v
                                }
                                label={{
                                    value: 'Uzaklık (km)',
                                    angle: -90,
                                    position: 'insideLeft',
                                    style: { fontSize: 11, fill: '#64748b' },
                                }}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(124,58,237,0.1)' }} />
                            <Legend
                                formatter={() => 'Dünyaya Uzaklık'}
                                wrapperStyle={{ fontSize: 12, color: '#94a3b8' }}
                            />
                            <Bar dataKey="missDistance" name="Dünyaya Uzaklık (km)" radius={[6, 6, 0, 0]}>
                                {chartData.map((entry, idx) => (
                                    <Cell
                                        key={idx}
                                        fill={entry.isHazardous ? COLORS.hazardous : COLORS.safe}
                                        fillOpacity={0.8}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            {!data && !loading && !error && (
                <div className="p-8 text-center text-space-400">
                    <p className="text-4xl mb-3">☄️</p>
                    <p className="text-sm">Tarih aralığı seçin ve "Asteroid Ara" ile yakın geçiş yapan asteroitleri görün.</p>
                </div>
            )}
        </div>
    );
}
