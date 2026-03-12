import { useState, useEffect, useRef, useCallback } from 'react';
import {
    Dna, FlaskConical, Microscope, Atom, Bug, Droplets, Sun, Zap, Radio, Globe,
    RefreshCw, ChevronLeft, ChevronRight, AlertCircle, BarChart2, TrendingUp, Wind
} from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    RadarChart, PolarGrid, PolarAngleAxis, Radar,
    AreaChart, Area, LineChart, Line, ReferenceLine, Cell, Legend
} from 'recharts';
import { donkiApi, epicApi, getDateRange } from '../services/nasaNativeApi';
import DigitalTwinPanel from '../components/DigitalTwinPanel';

const NASA_KEY = import.meta.env.VITE_NASA_API_KEY || 'DEMO_KEY';

// ══════════════════════════════════════════════════════════
// DONKI Uzay Havası + Grafik
// ══════════════════════════════════════════════════════════
function SpaceWeatherPanel() {
    const [weather, setWeather] = useState({ flares: [], cme: [], gst: [], loading: true });
    const [chartData, setChartData] = useState([]);

    useEffect(() => {
        const { startDate, endDate } = getDateRange(30);
        Promise.all([
            donkiApi.getFLR(startDate, endDate).catch(() => []),
            donkiApi.getCME(startDate, endDate).catch(() => []),
            donkiApi.getGST(startDate, endDate).catch(() => []),
        ]).then(([flares, cme, gst]) => {
            setWeather({ flares: flares ?? [], cme: cme ?? [], gst: gst ?? [], loading: false });

            // Son 10 güne göre grupla
            const byDay = {};
            for (let i = 9; i >= 0; i--) {
                const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
                byDay[d] = { date: d.slice(5), flares: 0, cme: 0, gst: 0 };
            }
            (flares ?? []).forEach(f => {
                const d = f.peakTime?.split('T')[0];
                if (d && byDay[d]) byDay[d].flares++;
            });
            (cme ?? []).forEach(c => {
                const d = c.startTime?.split('T')[0];
                if (d && byDay[d]) byDay[d].cme++;
            });
            (gst ?? []).forEach(g => {
                const d = g.startTime?.split('T')[0];
                if (d && byDay[d]) byDay[d].gst++;
            });
            setChartData(Object.values(byDay));
        });
    }, []);

    const flareColor = (cls) => {
        if (!cls) return 'text-space-500';
        if (cls.startsWith('X')) return 'text-red-400';
        if (cls.startsWith('M')) return 'text-neon-amber';
        return 'text-neon-green';
    };

    const panels = [
        {
            icon: Sun, label: 'Güneş Patlaması', sub: 'FLR', count: weather.flares.length,
            color: 'text-neon-amber', border: 'border-neon-amber/20',
            recent: weather.flares.slice(-3).reverse(),
            render: (f, i) => (
                <div key={i} className="flex justify-between py-1.5 border-b border-white/4 last:border-0">
                    <span className={`text-[10px] font-mono font-bold ${flareColor(f.classType)}`}>{f.classType ?? '—'}</span>
                    <span className="text-[10px] text-space-500 font-mono">{f.peakTime?.split('T')[0] ?? '—'}</span>
                </div>
            ),
        },
        {
            icon: Radio, label: 'Koronal Kütle', sub: 'CME', count: weather.cme.length,
            color: 'text-neon-purple', border: 'border-neon-purple/20',
            recent: weather.cme.slice(-3).reverse(),
            render: (c, i) => (
                <div key={i} className="flex justify-between py-1.5 border-b border-white/4 last:border-0">
                    <span className="text-[10px] font-mono text-neon-cyan">{c.catalog ?? 'CME'}</span>
                    <span className="text-[10px] text-space-500 font-mono">{c.startTime?.split('T')[0] ?? '—'}</span>
                </div>
            ),
        },
        {
            icon: Zap, label: 'Jeomanyetik Fırtına', sub: 'GST', count: weather.gst.length,
            color: 'text-neon-cyan', border: 'border-neon-cyan/20',
            recent: weather.gst.slice(-3).reverse(),
            render: (g, i) => (
                <div key={i} className="flex justify-between py-1.5 border-b border-white/4 last:border-0">
                    <span className="text-[10px] font-mono text-neon-cyan">Kp: {g.allKpIndex?.[0]?.kpIndex ?? '—'}</span>
                    <span className="text-[10px] text-space-500 font-mono">{g.startTime?.split('T')[0] ?? '—'}</span>
                </div>
            ),
        },
    ];

    if (weather.loading) {
        return (
            <div className="glass-card p-8 flex items-center justify-center gap-3">
                <RefreshCw size={16} className="text-neon-cyan animate-spin" />
                <span className="text-sm text-space-500">DONKI uzay havası verisi yükleniyor...</span>
            </div>
        );
    }

    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload?.length) return null;
        return (
            <div className="glass-card p-2 text-[10px] font-mono border border-white/10">
                <p className="text-space-400 mb-1">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.color }}>{p.name}: {p.value}</p>
                ))}
            </div>
        );
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {panels.map((p, i) => {
                    const Icon = p.icon;
                    return (
                        <div key={i} className={`glass-card p-5 ${p.border}`} style={{ animationDelay: `${i * 0.08}s` }}>
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <Icon size={14} className={p.color} />
                                    <span className="text-[10px] font-mono uppercase text-space-500">{p.sub}</span>
                                </div>
                                <span className={`text-2xl font-bold font-mono ${p.color}`}>{p.count}</span>
                            </div>
                            <p className="text-[9px] text-space-700 font-mono mb-3">{p.label} · Son 30 Gün</p>
                            {p.recent.length > 0
                                ? p.recent.map((r, j) => p.render(r, j))
                                : <p className="text-[10px] text-space-600">Kayıt yok</p>}
                        </div>
                    );
                })}
            </div>

            {/* Günlük aktivite grafiği */}
            {chartData.length > 0 && (
                <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <BarChart2 size={13} className="text-neon-amber" />
                        <span className="text-[10px] font-mono uppercase tracking-wider text-space-500">
                            Günlük Güneş Aktivitesi — Son 10 Gün
                        </span>
                    </div>
                    <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" />
                            <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#475569' }} />
                            <YAxis tick={{ fontSize: 9, fill: '#475569' }} allowDecimals={false} />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(34,211,238,0.04)' }} />
                            <Legend wrapperStyle={{ fontSize: 9, fontFamily: 'monospace', color: '#64748b' }} />
                            <Bar dataKey="flares" name="FLR" fill="#f59e0b" fillOpacity={0.8} radius={[3, 3, 0, 0]} />
                            <Bar dataKey="cme" name="CME" fill="#a78bfa" fillOpacity={0.8} radius={[3, 3, 0, 0]} />
                            <Bar dataKey="gst" name="GST" fill="#22d3ee" fillOpacity={0.8} radius={[3, 3, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
}

// ══════════════════════════════════════════════════════════
// EPIC Dünya Fotoğrafları — Rastgele Tarih
// ══════════════════════════════════════════════════════════
function EpicPanel() {
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(0);
    const [error, setError] = useState(null);
    const [currentDate, setCurrentDate] = useState(null);

    const availableDates = useRef([]);

    // Kullanılabilir tarihleri çek, sonra rastgele bir tarih seç
    const loadRandomDate = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            // EPIC kullanılabilir tarihleri listesi
            if (availableDates.current.length === 0) {
                const res = await fetch(
                    `https://api.nasa.gov/EPIC/api/natural/available?api_key=${NASA_KEY}`
                );
                if (res.ok) {
                    const dates = await res.json();
                    availableDates.current = dates;
                }
            }

            let targetDate = null;
            if (availableDates.current.length > 0) {
                // Son 30 gün içindeki tarihlerdan rastgele seç
                const recentDates = availableDates.current.slice(-30);
                targetDate = recentDates[Math.floor(Math.random() * recentDates.length)];
            }

            let data;
            if (targetDate) {
                const dateStr = targetDate.replace(/-/g, '/');
                const res2 = await fetch(
                    `https://api.nasa.gov/EPIC/api/natural/date/${dateStr}?api_key=${NASA_KEY}`
                );
                data = res2.ok ? await res2.json() : null;
                setCurrentDate(targetDate);
            }

            if (!data || data.length === 0) {
                data = await epicApi.getLatestNatural();
                setCurrentDate(null);
            }

            const imgs = (data ?? []).slice(0, 10).map(img => ({
                ...img,
                url: epicApi.getImageUrl(img.date.split(' ')[0], img.image),
            }));
            if (imgs.length === 0) throw new Error('Görüntü yok');
            setImages(imgs);
            setSelected(0);
        } catch {
            // NASA Image Library fallback
            try {
                const r = await fetch(
                    `https://images-api.nasa.gov/search?q=earth+from+space&media_type=image&year_start=2023&page=${Math.floor(Math.random() * 5) + 1}`
                );
                const d = await r.json();
                const items = d.collection?.items ?? [];
                const fallback = items.slice(0, 10).map(item => ({
                    image: item.data?.[0]?.nasa_id,
                    url: item.links?.find(l => l.rel === 'preview')?.href ?? '',
                    date: item.data?.[0]?.date_created?.split('T')[0] ?? '—',
                    caption: item.data?.[0]?.title ?? 'Dünya Görüntüsü',
                    centroid_coordinates: { lat: null, lon: null },
                }));
                setImages(fallback);
                setSelected(0);
            } catch {
                setError('EPIC ve yedek API ulaşılamıyor');
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadRandomDate(); }, [loadRandomDate]);

    if (loading) return (
        <div className="glass-card p-8 flex items-center justify-center gap-3">
            <RefreshCw size={16} className="text-neon-blue animate-spin" />
            <span className="text-sm text-space-500">Dünya görüntüleri yükleniyor...</span>
        </div>
    );

    if (error || !images.length) return (
        <div className="glass-card p-6 text-center">
            <AlertCircle size={24} className="mx-auto mb-2 text-space-600" />
            <p className="text-space-500 text-sm">{error || 'Şu an EPIC görüntüsü mevcut değil.'}</p>
        </div>
    );

    const current = images[selected];

    return (
        <div className="glass-card overflow-hidden">
            <div className="p-4 border-b border-white/5 flex items-center gap-2">
                <Globe size={14} className="text-neon-blue" />
                <h3 className="text-xs font-mono uppercase tracking-wider text-space-500">NASA EPIC — Dünya Görüntüleri</h3>
                <span className="ml-auto text-[10px] font-mono text-neon-cyan">
                    {currentDate ?? current?.date?.split(' ')[0] ?? ''}
                </span>
                <button
                    onClick={loadRandomDate}
                    className="ml-2 text-[9px] font-mono text-space-500 hover:text-neon-blue transition-colors
                               flex items-center gap-1 px-2 py-1 rounded border border-white/10 hover:border-neon-blue/30"
                >
                    <RefreshCw size={9} /> Yenile
                </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2">
                {/* Ana görüntü */}
                <div className="relative bg-black overflow-hidden" style={{ minHeight: '280px' }}>
                    <img
                        src={current?.url}
                        alt="Dünya"
                        key={current?.url}
                        className="w-full h-full object-cover transition-opacity duration-500"
                        style={{ maxHeight: '340px', opacity: 1 }}
                        onError={e => { e.target.parentElement.style.background = '#0f172a'; e.target.style.display = 'none'; }}
                    />
                    {current?.centroid_coordinates?.lat && (
                        <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/10">
                            <p className="text-[10px] font-mono text-neon-blue">
                                {parseFloat(current.centroid_coordinates.lat).toFixed(1)}° / {parseFloat(current.centroid_coordinates.lon).toFixed(1)}°
                            </p>
                        </div>
                    )}
                    <div className="absolute top-3 right-3 flex gap-2">
                        <button onClick={() => setSelected(s => Math.max(0, s - 1))}
                            disabled={selected === 0}
                            className="w-7 h-7 rounded-full bg-black/60 border border-white/10 flex items-center justify-center
                                       text-white hover:bg-neon-blue/20 disabled:opacity-30 transition-all">
                            <ChevronLeft size={14} />
                        </button>
                        <button onClick={() => setSelected(s => Math.min(images.length - 1, s + 1))}
                            disabled={selected === images.length - 1}
                            className="w-7 h-7 rounded-full bg-black/60 border border-white/10 flex items-center justify-center
                                       text-white hover:bg-neon-blue/20 disabled:opacity-30 transition-all">
                            <ChevronRight size={14} />
                        </button>
                    </div>
                    <div className="absolute bottom-3 right-3 bg-black/70 px-2 py-0.5 rounded text-[9px] font-mono text-space-500">
                        {selected + 1} / {images.length}
                    </div>
                </div>
                {/* Thumbnail grid */}
                <div className="grid grid-cols-5 auto-rows-fr">
                    {images.map((img, i) => (
                        <button
                            key={i}
                            onClick={() => setSelected(i)}
                            className={`overflow-hidden border-2 transition-all aspect-square ${i === selected
                                ? 'border-neon-blue'
                                : 'border-transparent opacity-50 hover:opacity-80'
                                }`}
                        >
                            <img
                                src={img.url} alt=""
                                className="w-full h-full object-cover"
                                loading="lazy"
                                onError={e => { e.target.parentElement.style.background = '#1e293b'; e.target.style.display = 'none'; }}
                            />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ══════════════════════════════════════════════════════════
// Biyolojik Habitabilite Radar Grafiği
// ══════════════════════════════════════════════════════════
const HABITAT_WORLDS = [
    { subject: 'Su', Earth: 100, Mars: 15, Europa: 90, Enceladus: 85, Titan: 40 },
    { subject: 'Atmosfer', Earth: 100, Mars: 12, Europa: 5, Enceladus: 20, Titan: 95 },
    { subject: 'Enerji', Earth: 100, Mars: 45, Europa: 60, Enceladus: 70, Titan: 55 },
    { subject: 'Kimya', Earth: 100, Mars: 35, Europa: 75, Enceladus: 80, Titan: 65 },
    { subject: 'Stabilite', Earth: 100, Mars: 30, Europa: 70, Enceladus: 65, Titan: 60 },
    { subject: 'Manyetosfer', Earth: 100, Mars: 5, Europa: 80, Enceladus: 30, Titan: 45 },
];

const COLORS = { Earth: '#22d3ee', Mars: '#f97316', Europa: '#a78bfa', Enceladus: '#34d399', Titan: '#fbbf24' };

function HabitabilityRadar() {
    return (
        <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
                <span className="text-base">🌍</span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-space-500">
                    Habitabilite Karşılaştırması — Güneş Sistemi Dünyaları
                </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <ResponsiveContainer width="100%" height={260}>
                    <RadarChart data={HABITAT_WORLDS} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                        <PolarGrid stroke="rgba(100,116,139,0.15)" />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'monospace' }} />
                        {Object.keys(COLORS).map(key => (
                            <Radar key={key} name={key} dataKey={key}
                                stroke={COLORS[key]} fill={COLORS[key]} fillOpacity={0.08} strokeWidth={1.5}
                                dot={{ r: 3, fill: COLORS[key] }}
                            />
                        ))}
                        <Legend wrapperStyle={{ fontSize: 10, fontFamily: 'monospace', color: '#64748b' }} />
                    </RadarChart>
                </ResponsiveContainer>
                <div className="space-y-2.5">
                    {[
                        { name: 'Dünya', icon: '🌍', key: 'Earth', score: 100, desc: 'Yaşam standardı referans noktası' },
                        { name: 'Europa', icon: '🌊', key: 'Europa', score: 76, desc: 'Buz altı okyanus — yüksek potansiyel' },
                        { name: 'Enceladus', icon: '💎', key: 'Enceladus', score: 70, desc: 'Hidrotermal aktivite gözlemlendi' },
                        { name: 'Titan', icon: '🟤', key: 'Titan', score: 62, desc: 'Sıvı metan gölleri' },
                        { name: 'Mars', icon: '🔴', key: 'Mars', score: 24, desc: 'Eski su kanıtları mevcut' },
                    ].map(w => (
                        <div key={w.key} className="flex items-center gap-3">
                            <span className="text-sm">{w.icon}</span>
                            <div className="flex-1">
                                <div className="flex justify-between items-center mb-0.5">
                                    <span className="text-[10px] font-mono text-white">{w.name}</span>
                                    <span className="text-[10px] font-mono" style={{ color: COLORS[w.key] }}>{w.score}%</span>
                                </div>
                                <div className="h-1 rounded-full bg-space-800 overflow-hidden">
                                    <div className="h-full rounded-full transition-all duration-1000"
                                        style={{ width: `${w.score}%`, backgroundColor: COLORS[w.key], opacity: 0.7 }} />
                                </div>
                                <p className="text-[9px] text-space-600 mt-0.5">{w.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ══════════════════════════════════════════════════════════
// Araştırma Modülleri — Canlı Simülasyon
// ══════════════════════════════════════════════════════════
const MODULE_CONFIGS = [
    {
        icon: FlaskConical, title: 'Ekstremofil Analizi', border: 'border-neon-amber/20',
        color: 'text-neon-amber', bgColor: 'bg-neon-amber',
        description: 'Aşırı koşullarda yaşayan organizmaların karşılaştırmalı analizi.',
        metric: 'Örnek', unit: 'Aktif', max: 12, speed: 800,
    },
    {
        icon: Microscope, title: 'Biyobelirteç Tarama', border: 'border-neon-purple/20',
        color: 'text-neon-purple', bgColor: 'bg-neon-purple',
        description: 'Mars ve Europa örneklerindeki potansiyel biyobelirteçlerin spektroskopik analizi.',
        metric: 'Sinyal', unit: 'İşleniyor', max: 8, speed: 1200,
    },
    {
        icon: Atom, title: 'Amino Asit Sentezi', border: 'border-neon-cyan/20',
        color: 'text-neon-cyan', bgColor: 'bg-neon-cyan',
        description: 'Uzay ortamında abiyotik amino asit sentez simülasyonu.',
        metric: 'Reaksiyon', unit: 'Tamamlandı', max: 20, speed: 500,
    },
    {
        icon: Bug, title: 'Mikrogravite Etkileri', border: 'border-neon-green/20',
        color: 'text-neon-green', bgColor: 'bg-neon-green',
        description: 'Mikroorganizmaların mikrogravite ortamındaki davranış değişikliklerinin izlenmesi.',
        metric: 'Gözlem', unit: 'Kayıt', max: 15, speed: 2000,
    },
    {
        icon: Droplets, title: 'Sıvı Su İzleri', border: 'border-neon-blue/20',
        color: 'text-neon-blue', bgColor: 'bg-neon-blue',
        description: 'Enceladus ve Europa buz katmanlarının altındaki okyanus verilerinin analizi.',
        metric: 'Kanıt', unit: 'Analiz', max: 7, speed: 1500,
    },
    {
        icon: Wind, title: 'Atmosfer Analizi', border: 'border-red-500/20',
        color: 'text-red-400', bgColor: 'bg-red-400',
        description: 'Exoplanet atmosferlerindeki biyosignature gazlarının tespiti ve sınıflandırılması.',
        metric: 'Spektrum', unit: 'Taranıyor', max: 25, speed: 900,
    },
];

function LiveModule({ config, donkiData }) {
    const Icon = config.icon;
    const [count, setCount] = useState(0);
    const [progress, setProgress] = useState(20);
    const [pulseActive, setPulseActive] = useState(false);
    const [log, setLog] = useState([]);
    const [graphData, setGraphData] = useState([]);
    const intervalRef = useRef(null);

    const logMessages = [
        'Veri akışı bağlı • analiz başlatılıyor',
        'Örnek işlendi • sonuç kaydedildi',
        'Anormallik tespit edildi • paket gönderildi',
        'Kalibrasyon tamamlandı • bekleniyor',
        'Yeni veri paketi alındı • işleniyor',
        'Referans değer güncellendi',
        'Güneş aktivitesi uyarısı algılandı',
        'Sinyal-gürültü oranı optimize edildi',
    ];

    const boost = donkiData
        ? Math.min(3, (donkiData.flares?.length ?? 0) * 0.02 + (donkiData.cme?.length ?? 0) * 0.01)
        : 1;

    useEffect(() => {
        intervalRef.current = setInterval(() => {
            const val = Math.floor(50 + Math.random() * 50);
            setGraphData(prev => [...prev, { t: Date.now(), v: val }].slice(-12));
            setCount(prev => {
                const next = prev >= config.max ? 0 : prev + 1;
                return next;
            });
            setProgress(prev => {
                const next = prev + (2 + Math.random() * 3) * boost;
                return next >= 100 ? 10 : next;
            });
            if (Math.random() > 0.5) {
                const msg = logMessages[Math.floor(Math.random() * logMessages.length)];
                const time = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                setLog(prev => [`[${time}] ${msg}`, ...prev].slice(0, 4));
            }
            setPulseActive(p => !p);
        }, config.speed);
        return () => clearInterval(intervalRef.current);
    }, [boost]);

    return (
        <div className={`glass-card p-5 ${config.border} relative overflow-hidden`}>
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${config.bgColor} ${pulseActive ? 'animate-pulse' : 'opacity-30'}`} />
                <span className={`text-[9px] font-mono ${config.color} uppercase`}>Aktif</span>
            </div>

            <div className="flex items-start gap-3 mb-3">
                <Icon size={20} className={config.color} />
                <div>
                    <h3 className="text-sm font-semibold text-white">{config.title}</h3>
                    <p className="text-[10px] text-space-500 mt-0.5">{config.description}</p>
                </div>
            </div>

            {/* Mini sparkline grafiği */}
            {graphData.length > 2 && (
                <div className="mb-3 -mx-1">
                    <ResponsiveContainer width="100%" height={36}>
                        <AreaChart data={graphData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                            <defs>
                                <linearGradient id={`grad_${config.title}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={config.bgColor.replace('bg-', '#').replace('neon-amber', 'f59e0b').replace('neon-purple', 'a78bfa').replace('neon-cyan', '22d3ee').replace('neon-green', '34d399').replace('neon-blue', '60a5fa').replace('red-400', 'f87171')} stopOpacity={0.3} />
                                    <stop offset="95%" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <Area type="monotone" dataKey="v" stroke="currentColor"
                                strokeWidth={1.5} fill={`url(#grad_${config.title})`}
                                className={config.color} dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* İlerleme çubuğu */}
            <div className="mb-3">
                <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[9px] font-mono text-space-600 uppercase">İşlem İlerlemesi</span>
                    <span className={`text-[9px] font-mono ${config.color}`}>{Math.round(progress)}%</span>
                </div>
                <div className="h-1 rounded-full bg-space-800 overflow-hidden">
                    <div
                        className={`h-full rounded-full ${config.bgColor} opacity-70 transition-all duration-500`}
                        style={{ width: `${Math.round(progress)}%` }}
                    />
                </div>
            </div>

            <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] text-space-600 font-mono">{config.unit}</span>
                <span className={`text-xl font-bold font-mono ${config.color}`}>
                    {count} / {config.max}
                </span>
            </div>

            <div className="space-y-0.5">
                {log.slice(0, 2).map((l, i) => (
                    <p key={i} className="text-[9px] font-mono text-space-600 truncate opacity-80">{l}</p>
                ))}
                {log.length === 0 && (
                    <p className="text-[9px] font-mono text-space-600">Sistem başlatılıyor...</p>
                )}
            </div>
        </div>
    );
}

// ══════════════════════════════════════════════════════════
// Biyolojik Bileşik Dağılımı
// ══════════════════════════════════════════════════════════
function BioCompoundsChart() {
    const data = [
        { name: 'Su (H₂O)', earth: 100, mars: 12, europa: 95, fill: '#22d3ee' },
        { name: 'CO₂', earth: 0.04, mars: 95, europa: 1, fill: '#f97316' },
        { name: 'CH₄', earth: 0.0002, mars: 0.05, europa: 2, fill: '#a78bfa' },
        { name: 'O₂', earth: 21, mars: 0.1, europa: 60, fill: '#34d399' },
        { name: 'N₂', earth: 78, mars: 2.6, europa: 0, fill: '#fbbf24' },
        { name: 'Tuz', earth: 3.5, mars: 8, europa: 80, fill: '#60a5fa' },
    ];

    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload?.length) return null;
        return (
            <div className="glass-card p-2 text-[10px] font-mono border border-white/10">
                <p className="text-white mb-1 font-bold">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.color }}>
                        {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}%
                    </p>
                ))}
            </div>
        );
    };

    return (
        <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
                <TrendingUp size={13} className="text-neon-cyan" />
                <span className="text-[10px] font-mono uppercase tracking-wider text-space-500">
                    Atmosfer & Okyanus Bileşik Analizi (%)
                </span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
                <BarChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" />
                    <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#475569', fontFamily: 'monospace' }} />
                    <YAxis tick={{ fontSize: 9, fill: '#475569' }} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(34,211,238,0.04)' }} />
                    <Bar dataKey="earth" name="Dünya" fill="#22d3ee" fillOpacity={0.7} radius={[2, 2, 0, 0]} />
                    <Bar dataKey="mars" name="Mars" fill="#f97316" fillOpacity={0.7} radius={[2, 2, 0, 0]} />
                    <Bar dataKey="europa" name="Europa" fill="#a78bfa" fillOpacity={0.7} radius={[2, 2, 0, 0]} />
                    <Legend wrapperStyle={{ fontSize: 9, fontFamily: 'monospace', color: '#64748b' }} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default function AstroBio() {
    const [donkiData, setDonkiData] = useState(null);

    useEffect(() => {
        const { startDate, endDate } = getDateRange(30);
        Promise.all([
            donkiApi.getFLR(startDate, endDate).catch(() => []),
            donkiApi.getCME(startDate, endDate).catch(() => []),
        ]).then(([flares, cme]) => setDonkiData({ flares, cme }));
    }, []);

    return (
        <div className="space-y-6 animate-slide-in">
            {/* Header */}
            <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-neon-purple/10 border border-neon-purple/20
                        flex items-center justify-center">
                    <Dna size={20} className="text-neon-purple" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">Astro-Biyolojik Analiz</h1>
                    <p className="text-sm text-space-500">Uzayda yaşam arayışı, uzay havası ve Dünya gözlemi</p>
                </div>
            </div>

            {/* DONKI Uzay Havası */}
            <section>
                <h2 className="text-[10px] font-mono uppercase tracking-wider text-space-500 mb-3 flex items-center gap-2">
                    <Sun size={11} className="text-neon-amber" /> NASA DONKI — Güneş & Uzay Havası · Son 30 Gün
                </h2>
                <SpaceWeatherPanel />
            </section>

            {/* Habitabilite Radar */}
            <section>
                <h2 className="text-[10px] font-mono uppercase tracking-wider text-space-500 mb-3 flex items-center gap-2">
                    <BarChart2 size={11} className="text-neon-purple" /> Güneş Sistemi Habitabilite Analizi
                </h2>
                <HabitabilityRadar />
            </section>

            {/* Bileşik Analizi */}
            <section>
                <h2 className="text-[10px] font-mono uppercase tracking-wider text-space-500 mb-3 flex items-center gap-2">
                    <TrendingUp size={11} className="text-neon-cyan" /> Atmosfer & Okyanus Bileşik Dağılımı
                </h2>
                <BioCompoundsChart />
            </section>

            {/* EPIC */}
            <section>
                <h2 className="text-[10px] font-mono uppercase tracking-wider text-space-500 mb-3 flex items-center gap-2">
                    <Globe size={11} className="text-neon-blue" /> NASA EPIC — Gerçek Zamanlı Dünya Görüntüleri
                    <span className="text-[9px] font-mono text-space-700">(Her yenile farklı tarih)</span>
                </h2>
                <EpicPanel />
            </section>

            {/* Aktif Araştırma Modülleri */}
            <section>
                <h2 className="text-[10px] font-mono uppercase tracking-wider text-space-500 mb-3 flex items-center gap-2">
                    <Dna size={11} className="text-neon-purple" />
                    Aktif Araştırma Modülleri — Canlı Simülasyon
                    {donkiData && (
                        <span className="text-[9px] text-neon-amber ml-2 font-mono">
                            ({donkiData.flares?.length}+ güneş patlaması · {donkiData.cme?.length}+ CME etkisi)
                        </span>
                    )}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {MODULE_CONFIGS.map((cfg, i) => (
                        <LiveModule key={i} config={cfg} donkiData={donkiData} />
                    ))}
                </div>
                <p className="text-[10px] text-space-600 font-mono mt-2">
                    * Modül hızları NASA DONKI güneş patlaması ve CME frekansından etkilenmektedir. Sparkline grafikler canlı güncellenir.
                </p>
            </section>

            {/* ── Astronot Dijital İkiz Bölümü ── */}
            <section className="space-y-4">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <Atom size={14} className="text-neon-cyan" />
                    Astronot Biyometrik Dijital İkiz
                    <span className="text-[9px] font-mono text-neon-cyan bg-neon-cyan/10 border border-neon-cyan/20
                                    px-2 py-0.5 rounded-full ml-1">
                        SignalR • CANLI
                    </span>
                </h2>
                <DigitalTwinPanel />
            </section>
        </div>
    );
}
