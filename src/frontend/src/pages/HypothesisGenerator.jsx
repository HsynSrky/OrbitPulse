import { useState, useEffect, useCallback } from 'react';
import {
    Lightbulb, Sparkles, Brain, FlaskConical, Telescope, Camera,
    ChevronLeft, ChevronRight, RefreshCw, Search, Atom, Loader2,
    Globe, Zap, BarChart2, TrendingUp, Star
} from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    RadarChart, PolarGrid, PolarAngleAxis, Radar,
    Cell, Legend, ScatterChart, Scatter, ZAxis
} from 'recharts';

const domains = [
    { id: 'astro', label: 'Astrofizik', icon: Telescope, color: 'text-neon-cyan' },
    { id: 'bio', label: 'Biyoloji', icon: FlaskConical, color: 'text-neon-green' },
    { id: 'ai', label: 'Yapay Zeka', icon: Brain, color: 'text-neon-purple' },
];

const sampleHypotheses = [
    {
        title: 'Nöral Ağlarla Ekzogezegen Atmosfer Analizi',
        domains: ['Astrofizik', 'Yapay Zeka'],
        description: 'Derin öğrenme modelleri kullanarak transit fotometri verilerinden ekzogezegen atmosfer bileşimlerinin otomatik sınıflandırılması.',
        confidence: 78,
    },
    {
        title: 'Ekstremofil DNA Paternleri ve Astrobiyoloji',
        domains: ['Biyoloji', 'Astrofizik'],
        description: 'Dünya\'daki aşırı ortamlarda yaşayan organizmaların gen ekspresyon paternlerinin, Mars benzeri koşullar altında modellenmesi.',
        confidence: 64,
    },
    {
        title: 'Gravitasyonel Dalga Sinyallerinin ML Tespiti',
        domains: ['Astrofizik', 'Yapay Zeka'],
        description: 'LIGO verilerinden gravitasyonel dalga sinyallerinin gerçek zamanlı tespiti için transformatör tabanlı mimari önerisi.',
        confidence: 85,
    },
    {
        title: 'Mars Yüzey Mikrobiyomu Simülasyonu',
        domains: ['Biyoloji', 'Yapay Zeka'],
        description: 'Curiosity verilerini kullanarak Mars yüzeyindeki potansiyel mikrobiyom varlığının makine öğrenmesi ile modellenmesi.',
        confidence: 52,
    },
];

// ─── NASA Mars Rover Photos API ───────────────────────────────────────────
const NASA_KEY = import.meta.env.VITE_NASA_API_KEY || 'DEMO_KEY';

const ROVER_TABS = [
    {
        label: 'Curiosity',
        rover: 'curiosity',
        camera: null, // tümü
        desc: 'NASA/JPL-Caltech · Sol bazlı gerçek fotoğraflar',
    },
    {
        label: 'Perseverance',
        rover: 'perseverance',
        camera: null,
        desc: 'NASA/JPL-Caltech · 2021\'den itibaren gerçek fotoğraflar',
    },
    {
        label: 'Navcam',
        rover: 'curiosity',
        camera: 'NAVCAM',
        desc: 'Navigasyon kamerası görüntüleri',
    },
    {
        label: 'Mastcam',
        rover: 'curiosity',
        camera: 'MAST',
        desc: 'Gövde kamerası yüksek çözünürlüklü görüntüler',
    },
];

// ─── NASA'nın CDN'indeki bilinen Mars rover fotoğrafları (fallback) ──────────
// Bu URL'ler NASA/JPL arşivinden gerçek fotoğraflar — API erişilemediğinde kullanılır
const FALLBACK_PHOTOS = {
    curiosity: [
        { id: 'c1', rover: 'Curiosity', camera: 'Mast Camera', sol: 4102, date: '2024-01-15', imgUrl: 'https://mars.nasa.gov/msl/multimedia/images/?ImageID=10070' },
        { id: 'c2', rover: 'Curiosity', camera: 'Navigation Camera', sol: 4010, date: '2023-10-15', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/04010/opgs/edr/ncam/NLB_755660424EDR_F1010658NCAM00353M_.JPG' },
        { id: 'c3', rover: 'Curiosity', camera: 'Mast Camera', sol: 3896, date: '2023-06-22', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03896/opgs/edr/mcam/0389MR0209480030902822C00_DXXX.jpg' },
        { id: 'c4', rover: 'Curiosity', camera: 'Navigation Camera', sol: 3800, date: '2023-03-17', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03800/opgs/edr/ncam/NLB_726613978EDR_F0910456NCAM00353M_.JPG' },
        { id: 'c5', rover: 'Curiosity', camera: 'Front Hazard Camera', sol: 3700, date: '2022-12-07', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03700/opgs/edr/fcam/FLB_713380811EDR_F0881332FHAZ00337M_.JPG' },
        { id: 'c6', rover: 'Curiosity', camera: 'Mast Camera', sol: 3600, date: '2022-08-29', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03600/opgs/edr/mcam/0360MR0194950000901744C00_DXXX.jpg' },
    ],
    perseverance: [
        { id: 'p1', rover: 'Perseverance', camera: 'Mastcam-Z Right', sol: 1000, date: '2023-11-17', imgUrl: 'https://mars.nasa.gov/mars2020/multimedia/raw-images/ZR0_1000_0749119806_820ECM_N0481814ZCAM05119_1100LMJ01.png' },
        { id: 'p2', rover: 'Perseverance', camera: 'Left Navigation Camera', sol: 900, date: '2023-08-10', imgUrl: 'https://mars.nasa.gov/mars2020/multimedia/raw-images/NLF_0900_0741773379_191ECM_N0440000NCAM00500_04_1I5J01.png' },
        { id: 'p3', rover: 'Perseverance', camera: 'Front Right Hazard Camera', sol: 800, date: '2023-05-01', imgUrl: 'https://mars.nasa.gov/mars2020/multimedia/raw-images/FRF_0800_0733260780_682ECM_N0391222FHAZ00100_01_1I5J01.png' },
        { id: 'p4', rover: 'Perseverance', camera: 'Mastcam-Z Left', sol: 700, date: '2023-01-22', imgUrl: 'https://mars.nasa.gov/mars2020/multimedia/raw-images/ZL0_0700_0724625680_620ECM_N0340000ZCAM05120_1100LMJ01.png' },
        { id: 'p5', rover: 'Perseverance', camera: 'Right Navigation Camera', sol: 600, date: '2022-10-14', imgUrl: 'https://mars.nasa.gov/mars2020/multimedia/raw-images/NRF_0600_0715952840_572ECM_N0290000NCAM00500_04_1I5J01.png' },
        { id: 'p6', rover: 'Perseverance', camera: 'Rear Left Hazard Camera', sol: 500, date: '2022-07-07', imgUrl: 'https://mars.nasa.gov/mars2020/multimedia/raw-images/RLF_0500_0707155839_569ECM_N0240000RHAZ00010_01_1I5J01.png' },
    ],
    navcam: [
        { id: 'n1', rover: 'Curiosity', camera: 'Navigation Camera', sol: 4000, date: '2023-10-05', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/04000/opgs/edr/ncam/NLB_754502011EDR_F1001194NCAM00353M_.JPG' },
        { id: 'n2', rover: 'Curiosity', camera: 'Navigation Camera', sol: 3900, date: '2023-07-01', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03900/opgs/edr/ncam/NLB_740066671EDR_F0911494NCAM00353M_.JPG' },
        { id: 'n3', rover: 'Curiosity', camera: 'Navigation Camera', sol: 3500, date: '2022-05-22', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03500/opgs/edr/ncam/NLB_700340395EDR_F0862196NCAM01355M_.JPG' },
        { id: 'n4', rover: 'Curiosity', camera: 'Navigation Camera', sol: 3000, date: '2020-12-15', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03000/opgs/edr/ncam/NLB_643491494EDR_F0731194NCAM00353M_.JPG' },
    ],
    mastcam: [
        { id: 'm1', rover: 'Curiosity', camera: 'Mast Camera', sol: 4050, date: '2023-11-23', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/04050/opgs/edr/mcam/0405MR0213400010903648C00_DXXX.jpg' },
        { id: 'm2', rover: 'Curiosity', camera: 'Mast Camera', sol: 3950, date: '2023-08-15', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03950/opgs/edr/mcam/0395MR0211850040903162C00_DXXX.jpg' },
        { id: 'm3', rover: 'Curiosity', camera: 'Mast Camera', sol: 3850, date: '2023-05-07', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03850/opgs/edr/mcam/0385MR0209880020902998C00_DXXX.jpg' },
        { id: 'm4', rover: 'Curiosity', camera: 'Mast Camera', sol: 3750, date: '2023-01-27', imgUrl: 'https://mars.nasa.gov/msl-raw-images/proj/msl/redops/ods/surface/sol/03750/opgs/edr/mcam/0375MR0207400070902488C00_DXXX.jpg' },
    ],
};

function getFallbackPhotos(rover, camera) {
    let key;
    if (camera === 'NAVCAM') key = 'navcam';
    else if (camera === 'MAST') key = 'mastcam';
    else if (rover === 'perseverance') key = 'perseverance';
    else key = 'curiosity';
    return (FALLBACK_PHOTOS[key] ?? FALLBACK_PHOTOS.curiosity).map(p => ({
        ...p,
        center: 'NASA/JPL-Caltech',
        description: `Sol ${p.sol} · ${p.camera} · ${p.date}`,
        isFallback: true,
    }));
}

async function fetchRoverPhotos(rover, camera) {
    try {
        // 1. Adım: Belirli bir sol aralığını direkt dene (manifest gerektirmeden)
        // Curiosity: ~4100+ sol, Perseverance: ~1000+ sol
        const startSol = rover === 'perseverance' ? 1000 : 4000;
        let photos = [];

        for (let offset = 0; offset <= 20 && photos.length === 0; offset++) {
            const sol = Math.max(1, startSol - offset * 10);
            let solUrl = `https://api.nasa.gov/mars-photos/api/v1/rovers/${rover}/photos?sol=${sol}&api_key=${NASA_KEY}&page=1`;
            if (camera) solUrl += `&camera=${camera}`;
            try {
                const solRes = await fetch(solUrl, { signal: AbortSignal.timeout(5000) });
                if (solRes.ok) {
                    const solData = await solRes.json();
                    photos = solData.photos ?? [];
                }
            } catch {
                // bu offset'teki sol başarısız, bir sonrakini dene
            }
        }

        if (photos.length === 0) {
            // API erişilemiyor — fallback kullan
            return getFallbackPhotos(rover, camera);
        }

        return photos.slice(0, 16).map(p => ({
            id: p.id,
            title: `${p.rover?.name} · ${p.camera?.full_name ?? p.camera?.name}`,
            date: p.earth_date,
            sol: p.sol,
            imgUrl: p.img_src,
            camera: p.camera?.full_name ?? p.camera?.name,
            rover: p.rover?.name,
            center: 'NASA/JPL-Caltech',
            description: `Sol ${p.sol} · ${p.camera?.full_name ?? p.camera?.name} · ${p.earth_date}`,
        }));
    } catch {
        return getFallbackPhotos(rover, camera);
    }
}


// ─── Mars Rover Fotoğraf Galerisi ─────────────────────────────────────────
function MarsGallery() {
    const [photos, setPhotos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(0);
    const [roverTab, setRoverTab] = useState(0);
    const [isFallback, setIsFallback] = useState(false);

    const loadPhotos = useCallback(async (tabIdx) => {
        setLoading(true);
        setSelected(0);
        const tab = ROVER_TABS[tabIdx];
        const data = await fetchRoverPhotos(tab.rover, tab.camera);
        setPhotos(data);
        setIsFallback(data[0]?.isFallback === true);
        setLoading(false);
    }, []);

    useEffect(() => { loadPhotos(0); }, [loadPhotos]);

    const handleTabChange = (idx) => {
        setRoverTab(idx);
        loadPhotos(idx);
    };

    const handleRefresh = () => loadPhotos(roverTab);

    const current = photos[selected];

    return (
        <div className="glass-card overflow-hidden">
            <div className="p-4 border-b border-white/5">
                <div className="flex items-center gap-2 mb-2">
                    <Camera size={14} className="text-neon-amber" />
                    <h3 className="text-xs font-mono uppercase tracking-wider text-space-500">
                        NASA Mars Rover Fotoğrafları
                    </h3>
                    {isFallback ? (
                        <span className="ml-auto text-[9px] font-mono text-neon-amber bg-neon-amber/10 border border-neon-amber/20 px-2 py-0.5 rounded-full">
                            ◉ ARŞIV · NASA/JPL
                        </span>
                    ) : (
                        <span className="ml-auto text-[9px] font-mono text-neon-green bg-neon-green/10 border border-neon-green/20 px-2 py-0.5 rounded-full">
                            ● LIVE DATA
                        </span>
                    )}
                    <button onClick={handleRefresh}
                        className="text-[9px] font-mono text-space-500 hover:text-neon-amber transition-colors
                                   flex items-center gap-1 px-2 py-1 rounded border border-white/10 hover:border-neon-amber/30">
                        <RefreshCw size={9} className={loading ? 'animate-spin' : ''} /> Yenile
                    </button>
                </div>
                <p className="text-[9px] text-space-600 font-mono mb-3">
                    {ROVER_TABS[roverTab]?.desc}
                </p>
                <div className="flex gap-1 flex-wrap">
                    {ROVER_TABS.map((t, i) => (
                        <button key={i} onClick={() => handleTabChange(i)}
                            className={`text-[10px] font-mono px-2.5 py-1 rounded-full border transition-all ${roverTab === i
                                ? 'bg-neon-amber/10 border-neon-amber/30 text-neon-amber'
                                : 'border-white/10 text-space-500 hover:text-white'
                                }`}>
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="h-64 flex items-center justify-center gap-3">
                    <RefreshCw size={16} className="text-neon-amber animate-spin" />
                    <span className="text-sm text-space-500">Mars rover fotoğrafları yükleniyor...</span>
                </div>
            ) : photos.length === 0 ? (
                <div className="h-48 flex items-center justify-center flex-col gap-2">
                    <Camera size={32} className="text-space-700" />
                    <p className="text-space-500 text-sm">Bu kamera için fotoğraf bulunamadı</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2">
                    <div className="relative bg-black overflow-hidden" style={{ minHeight: '280px' }}>
                        {current?.imgUrl ? (
                            <img
                                src={current.imgUrl}
                                key={current.imgUrl}
                                alt={current.title}
                                className="w-full h-full object-cover"
                                style={{ maxHeight: '360px', minHeight: '260px' }}
                                onError={e => { e.target.style.display = 'none'; }}
                            />
                        ) : (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <Camera size={48} className="text-space-700" />
                            </div>
                        )}
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4">
                            <p className="text-[10px] font-mono text-neon-amber">{current?.center}</p>
                            <p className="text-xs text-white font-medium line-clamp-1">{current?.rover} · {current?.camera}</p>
                            <p className="text-[10px] text-space-400">Sol {current?.sol} · {current?.date}</p>
                        </div>
                        <button onClick={() => setSelected(i => Math.max(0, i - 1))} disabled={selected === 0}
                            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center
                                       bg-black/50 backdrop-blur-sm rounded-full border border-white/10 text-white
                                       disabled:opacity-30 hover:bg-black/70 transition-all">
                            <ChevronLeft size={16} />
                        </button>
                        <button onClick={() => setSelected(i => Math.min(photos.length - 1, i + 1))} disabled={selected === photos.length - 1}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center
                                       bg-black/50 backdrop-blur-sm rounded-full border border-white/10 text-white
                                       disabled:opacity-30 hover:bg-black/70 transition-all">
                            <ChevronRight size={16} />
                        </button>
                        <div className="absolute top-3 right-3 bg-black/60 px-2 py-0.5 rounded text-[9px] font-mono text-space-400">
                            {selected + 1}/{photos.length}
                        </div>
                    </div>

                    <div className="p-4 space-y-3">
                        <div>
                            <p className="text-[10px] text-space-600 font-mono uppercase mb-1">Fotoğraf Bilgisi</p>
                            <p className="text-[11px] text-space-400 leading-relaxed">
                                {current?.description}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] text-space-600 font-mono mb-2">
                                {selected + 1}/{photos.length} fotoğraf · nasa.gov/mars-photos API
                            </p>
                            <div className="grid grid-cols-6 gap-1">
                                {photos.map((p, i) => (
                                    <button key={i} onClick={() => setSelected(i)}
                                        className={`aspect-square overflow-hidden rounded border transition-all ${i === selected
                                            ? 'border-neon-amber opacity-100'
                                            : 'border-white/10 opacity-50 hover:opacity-80'
                                            }`}>
                                        <img src={p.imgUrl} alt="" className="w-full h-full object-cover"
                                            loading="lazy"
                                            onError={e => { e.target.parentElement.style.background = '#1e293b'; e.target.style.display = 'none'; }} />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Exoplanet Habitabilite Chart ─────────────────────────────────────────
function ExoplanetChart({ planets }) {
    if (!planets || planets.length < 2) return null;

    const data = planets
        .filter(p => p.habitabilityScore)
        .slice(0, 8)
        .map(p => ({
            name: p.planetName?.length > 12 ? p.planetName.slice(0, 12) + '…' : p.planetName,
            score: Math.round(p.habitabilityScore ?? 0),
            radiation: Math.round((p.radiationLevelWm2 ?? 500) / 100),
        }))
        .sort((a, b) => b.score - a.score);

    if (data.length === 0) return null;

    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload?.length) return null;
        return (
            <div className="glass-card p-2 text-[10px] font-mono border border-white/10">
                <p className="text-white mb-1">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.fill || p.color }}>{p.name}: {p.value}</p>
                ))}
            </div>
        );
    };

    return (
        <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
                <BarChart2 size={13} className="text-neon-cyan" />
                <span className="text-[10px] font-mono uppercase tracking-wider text-space-500">
                    Ötegezegen Habitabilite Skoru — NASA Exoplanet Archive
                </span>
            </div>
            <ResponsiveContainer width="100%" height={Math.max(200, data.length * 30)}>
                <BarChart data={data} layout="vertical" margin={{ top: 4, right: 50, bottom: 4, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" horizontal={false} />
                    <YAxis
                        type="category"
                        dataKey="name"
                        width={120}
                        tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'monospace' }}
                        tickLine={false}
                    />
                    <XAxis
                        type="number"
                        domain={[0, 100]}
                        tick={{ fontSize: 9, fill: '#475569' }}
                        tickFormatter={v => `${v}%`}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(34,211,238,0.04)' }} />
                    <Bar dataKey="score" name="Habitabilite %" radius={[0, 4, 4, 0]} maxBarSize={18}>
                        {data.map((entry, i) => (
                            <Cell key={i}
                                fill={entry.score >= 80 ? '#34d399' : entry.score >= 60 ? '#f59e0b' : '#a78bfa'}
                                fillOpacity={0.8}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

// ─── Exoplanet + Gemini Hipotez Paneli ────────────────────────────────────
function ExoplanetHypothesisPanel() {
    const [planets, setPlanets] = useState([]);
    const [selectedPlanet, setSelectedPlanet] = useState('');
    const [hypothesis, setHypothesis] = useState(null);
    const [loadingPlanets, setLoadingPlanets] = useState(true);
    const [loadingHyp, setLoadingHyp] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetch(`/api/hypothesis/exoplanets?count=10`)
            .then(r => r.json())
            .then(d => {
                const list = d.exoplanets ?? [];
                setPlanets(list);
                if (list.length > 0) setSelectedPlanet(list[0].planetName);
            })
            .catch(() => {
                const fallback = ['TRAPPIST-1e', 'Kepler-442b', 'TOI-700d', 'Proxima Centauri b', 'LHS 1140b'];
                setPlanets(fallback.map(n => ({ planetName: n })));
                setSelectedPlanet(fallback[0]);
            })
            .finally(() => setLoadingPlanets(false));
    }, []);

    const generateHypothesis = async () => {
        if (!selectedPlanet) return;
        setLoadingHyp(true);
        setHypothesis(null);
        setError(null);
        try {
            const res = await fetch(`/api/hypothesis/generate?planet=${encodeURIComponent(selectedPlanet)}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setHypothesis(data);
        } catch (e) {
            setError(`Backend bağlantı hatası: ${e.message}. Backend'ı çalıştırıp tekrar dene.`);
        } finally {
            setLoadingHyp(false);
        }
    };

    const planet = planets.find(p => p.planetName === selectedPlanet);

    return (
        <div className="space-y-4">
            <div className="glass-card p-5 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                    <div className="w-8 h-8 rounded-lg bg-neon-purple/10 border border-neon-purple/20 flex items-center justify-center">
                        <Atom size={16} className="text-neon-purple" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-white">Ötegezegen Hipotez Ajanı</h3>
                        <p className="text-[10px] text-space-500 font-mono">Gemini AI • Astrobiyoloji × Genetik</p>
                    </div>
                    <div className="ml-auto flex items-center gap-1.5 text-[10px] text-neon-purple font-mono
                                   bg-neon-purple/10 border border-neon-purple/20 px-2.5 py-1 rounded-full">
                        <Zap size={10} /> AI POWERED
                    </div>
                </div>

                <div>
                    <label className="text-[10px] font-mono uppercase text-space-500 mb-2 block">
                        Ötegezegen Seç — NASA Exoplanet Archive
                    </label>
                    {loadingPlanets ? (
                        <div className="flex items-center gap-2 text-space-500 text-xs">
                            <Loader2 size={12} className="animate-spin" /> Gezegenler yükleniyor...
                        </div>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {planets.map(p => (
                                <button key={p.planetName} onClick={() => setSelectedPlanet(p.planetName)}
                                    className={`text-[10px] font-mono px-3 py-1.5 rounded-full border transition-all flex items-center gap-1.5
                                        ${selectedPlanet === p.planetName
                                            ? 'bg-neon-purple/15 border-neon-purple/40 text-neon-purple'
                                            : 'border-white/10 text-space-400 hover:text-white hover:border-white/25'
                                        }`}>
                                    <Globe size={9} />
                                    {p.planetName}
                                    {p.habitabilityScore && (
                                        <span className={`ml-1 px-1 rounded text-[9px] ${p.habitabilityScore > 80 ? 'text-neon-green' :
                                            p.habitabilityScore > 60 ? 'text-neon-amber' : 'text-space-500'
                                            }`}>
                                            {p.habitabilityScore.toFixed(0)}%
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {planet?.radiationLevelWm2 && (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                        {[
                            { label: 'Radyasyon', value: `${planet.radiationLevelWm2.toFixed(0)} W/m²`, color: 'text-red-400' },
                            { label: 'Atmosfer', value: planet.atmosphereType?.split('(')[0]?.trim(), color: 'text-neon-cyan' },
                            { label: 'Habitabilite', value: `${planet.habitabilityScore?.toFixed(1)}/100`, color: 'text-neon-green' },
                        ].map(({ label, value, color }) => (
                            <div key={label} className="bg-white/3 rounded-lg p-2.5 text-center">
                                <p className="text-[9px] text-space-500 font-mono mb-1">{label}</p>
                                <p className={`font-mono font-bold text-[11px] ${color}`}>{value}</p>
                            </div>
                        ))}
                    </div>
                )}

                <button onClick={generateHypothesis} disabled={loadingHyp || !selectedPlanet}
                    className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl
                               bg-gradient-to-r from-neon-purple/80 to-indigo-600/80
                               hover:from-neon-purple hover:to-indigo-600
                               disabled:opacity-50 disabled:cursor-not-allowed
                               text-white font-semibold text-sm transition-all duration-300
                               border border-neon-purple/30 shadow-lg shadow-neon-purple/10">
                    {loadingHyp ? (
                        <><Loader2 size={16} className="animate-spin" /> Gemini AI'ye gönderiliyor...</>
                    ) : (
                        <><Sparkles size={16} /> {selectedPlanet} için Hipotez Üret</>
                    )}
                </button>

                {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400 font-mono">{error}</div>
                )}

                {hypothesis && (
                    <div className="space-y-3 animate-slide-in">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className={`px-2 py-0.5 rounded text-[9px] font-mono border ${hypothesis.confidenceTag === 'HIGH' ? 'text-neon-green border-neon-green/30 bg-neon-green/10' :
                                    hypothesis.confidenceTag === 'MEDIUM' ? 'text-neon-amber border-neon-amber/30 bg-neon-amber/10' :
                                        'text-red-400 border-red-400/30 bg-red-400/10'
                                    }`}>
                                    {hypothesis.confidenceTag} CONFIDENCE
                                </div>
                                <span className="text-[10px] text-space-500 font-mono">{hypothesis.source}</span>
                            </div>
                            <span className="text-[9px] text-space-600 font-mono">
                                {new Date(hypothesis.generatedAt).toLocaleTimeString('tr-TR')}
                            </span>
                        </div>
                        <div className="bg-space-900/60 rounded-xl border border-neon-purple/20 p-4 max-h-96 overflow-y-auto">
                            <pre className="text-xs text-space-300 leading-relaxed whitespace-pre-wrap font-mono">
                                {hypothesis.generatedHypothesis}
                            </pre>
                        </div>
                        <p className="text-[9px] text-space-600 font-mono italic">⚠️ {hypothesis.disclaimer}</p>
                    </div>
                )}
            </div>

            {/* Habitabilite chart — planets loaded */}
            <ExoplanetChart planets={planets} />
        </div>
    );
}

// ─── Güven Skoru Karşılaştırma Chart ────────────────────────────────────
function ConfidenceChart() {
    const data = sampleHypotheses.map(h => ({
        name: h.title.length > 22 ? h.title.slice(0, 22) + '…' : h.title,
        score: h.confidence,
        domains: h.domains.join(' + '),
    }));

    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload?.length) return null;
        const item = sampleHypotheses.find(h => h.title.startsWith(label?.replace('…', '')));
        return (
            <div className="glass-card p-3 text-[10px] font-mono border border-white/10 max-w-[220px]">
                <p className="text-white mb-1 text-[11px]">{item?.title ?? label}</p>
                <p className="text-neon-cyan mb-1">{item?.domains?.join(' • ')}</p>
                <p className={`font-bold ${payload[0].value >= 80 ? 'text-neon-green' : payload[0].value >= 60 ? 'text-neon-amber' : 'text-red-400'}`}>
                    Güven: %{payload[0].value}
                </p>
            </div>
        );
    };

    return (
        <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
                <TrendingUp size={13} className="text-neon-cyan" />
                <span className="text-[10px] font-mono uppercase tracking-wider text-space-500">
                    Hipotez Güven Skoru Karşılaştırması
                </span>
            </div>
            <ResponsiveContainer width="100%" height={Math.max(160, data.length * 36)}>
                <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 9, fill: '#475569' }} tickFormatter={v => `${v}%`} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#64748b', fontFamily: 'monospace' }} width={160} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(34,211,238,0.04)' }} />
                    <Bar dataKey="score" name="Güven %" radius={[0, 4, 4, 0]} maxBarSize={18}>
                        {data.map((entry, i) => (
                            <Cell key={i}
                                fill={entry.score >= 80 ? '#34d399' : entry.score >= 60 ? '#f59e0b' : '#a78bfa'}
                                fillOpacity={0.8}
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default function HypothesisGenerator() {
    const [selectedDomains, setSelectedDomains] = useState([]);

    const toggleDomain = (id) => {
        setSelectedDomains(prev =>
            prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
        );
    };

    const filtered = selectedDomains.length === 0
        ? sampleHypotheses
        : sampleHypotheses.filter(h =>
            selectedDomains.some(d => {
                const label = domains.find(dom => dom.id === d)?.label;
                return h.domains.includes(label);
            })
        );

    return (
        <div className="space-y-6 animate-slide-in">
            {/* Header */}
            <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-neon-amber/10 border border-neon-amber/20
                        flex items-center justify-center">
                    <Lightbulb size={20} className="text-neon-amber" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">Disiplinlerarası Hipotez Üretici</h1>
                    <p className="text-sm text-space-500">NASA görev verileri ve araştırma hipotezleri</p>
                </div>
            </div>

            {/* Mars Galerisi — NASA Image Library */}
            <section>
                <h2 className="text-[10px] font-mono uppercase tracking-wider text-space-500 mb-3 flex items-center gap-2">
                    <Camera size={11} className="text-neon-amber" /> NASA Image Library — Mars Görev Galerileri
                    <span className="text-[9px] font-mono text-space-700">(Yenile → farklı fotoğraflar)</span>
                </h2>
                <MarsGallery />
            </section>

            {/* Ötegezegen + Gemini Hipotez Paneli */}
            <section>
                <h2 className="text-[10px] font-mono uppercase tracking-wider text-space-500 mb-3 flex items-center gap-2">
                    <Atom size={11} className="text-neon-purple" /> Ötegezegen AI Hipotez Ajanı
                </h2>
                <ExoplanetHypothesisPanel />
            </section>

            {/* Güven Skoru Chart */}
            <section>
                <h2 className="text-[10px] font-mono uppercase tracking-wider text-space-500 mb-3 flex items-center gap-2">
                    <BarChart2 size={11} className="text-neon-cyan" /> Hipotez Güven Analizi
                </h2>
                <ConfidenceChart />
            </section>

            {/* Domain Selector */}
            <div className="glass-card p-5">
                <h3 className="text-xs font-mono uppercase tracking-wider text-space-500 mb-4">
                    Araştırma Alanı Filtrele
                </h3>
                <div className="flex flex-wrap gap-3">
                    {domains.map((domain) => {
                        const Icon = domain.icon;
                        const sel = selectedDomains.includes(domain.id);
                        return (
                            <button key={domain.id} onClick={() => toggleDomain(domain.id)}
                                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border transition-all duration-200
                    ${sel ? 'bg-white/8 border-white/15' : 'bg-white/2 border-white/5 hover:bg-white/5 hover:border-white/10'}`}>
                                <Icon size={18} className={sel ? domain.color : 'text-space-500'} />
                                <span className={`text-sm font-medium ${sel ? 'text-white' : 'text-space-400'}`}>
                                    {domain.label}
                                </span>
                            </button>
                        );
                    })}
                    {selectedDomains.length >= 2 && (
                        <button className="px-6 py-3 bg-gradient-to-r from-neon-amber to-orange-500 rounded-xl
                                 text-sm font-semibold text-space-950 hover:opacity-90 transition-all
                                 flex items-center gap-2">
                            <Sparkles size={16} /> Hipotez Üret
                        </button>
                    )}
                </div>
            </div>

            {/* Hipotezler */}
            <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-space-500 mb-4">
                    {selectedDomains.length > 0 ? `Filtreli Hipotezler (${filtered.length})` : 'Tüm Örnek Hipotezler'}
                </h3>
                <div className="space-y-4">
                    {filtered.map((hyp, i) => (
                        <div key={i} className="glass-card p-5 animate-slide-in" style={{ animationDelay: `${i * 0.08}s` }}>
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Lightbulb size={14} className="text-neon-amber shrink-0" />
                                        <h4 className="text-sm font-semibold text-white">{hyp.title}</h4>
                                    </div>
                                    <p className="text-xs text-space-400 leading-relaxed mb-3">{hyp.description}</p>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        {hyp.domains.map((d, j) => (
                                            <span key={j} className="text-[10px] font-mono text-neon-cyan px-2 py-0.5
                                               bg-neon-cyan/10 rounded-full border border-neon-cyan/20">
                                                {d}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="text-right shrink-0">
                                    <div className="text-xs text-space-500 mb-1 font-mono">Güven</div>
                                    <div className={`text-xl font-bold font-mono
                    ${hyp.confidence >= 80 ? 'text-neon-green' : hyp.confidence >= 60 ? 'text-neon-amber' : 'text-danger'}`}>
                                        %{hyp.confidence}
                                    </div>
                                    <div className="h-1.5 w-20 rounded-full bg-space-800 overflow-hidden mt-2">
                                        <div
                                            className={`h-full rounded-full ${hyp.confidence >= 80 ? 'bg-neon-green' : hyp.confidence >= 60 ? 'bg-neon-amber' : 'bg-danger'}`}
                                            style={{ width: `${hyp.confidence}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
