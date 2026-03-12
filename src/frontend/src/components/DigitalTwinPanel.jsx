import { useMemo } from 'react';
import { useTelemetry } from '../hooks/useTelemetry';
import { Activity, AlertTriangle, Dna, ShieldAlert, Atom, Zap, Radio } from 'lucide-react';

// ─── Sabitler ────────────────────────────────────────────────────────────────
const RAD_MAX_MSV = 5;       // 5 mSv/h = %100 radyasyon yükü
const CRITICAL_THRESHOLD = 60; // %60 → Kırmızı Alarm

// ─── Yardımcı: radyasyonu 0–100 skalasına normalize et ──────────────────────
function normalize(rad) {
    return Math.min(100, Math.max(0, (rad / RAD_MAX_MSV) * 100));
}

// ─── SVG Astronot Silüeti ────────────────────────────────────────────────────
function AstronautSilhouette({ critical, radPct }) {
    const glowColor = critical ? '#ef4444' : '#22d3ee';
    const bodyColor = critical ? 'rgba(239,68,68,0.15)' : 'rgba(34,211,238,0.12)';

    return (
        <svg viewBox="0 0 120 220" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <radialGradient id="bodyGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={glowColor} stopOpacity="0.3" />
                    <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
                </radialGradient>
                <filter id="glow">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                {/* Tarama çizgileri (hologram efekti) */}
                <pattern id="scanlines" width="2" height="4" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="2" y2="0" stroke={glowColor} strokeWidth="0.3" strokeOpacity="0.2" />
                </pattern>
            </defs>

            {/* Arka plan glow */}
            <ellipse cx="60" cy="110" rx="55" ry="90" fill={bodyColor} />
            <rect x="5" y="20" width="110" height="180" fill="url(#scanlines)" opacity="0.5" />

            {/* Kask */}
            <ellipse cx="60" cy="40" rx="28" ry="32" fill="none" stroke={glowColor} strokeWidth="2"
                filter="url(#glow)" />
            <ellipse cx="60" cy="40" rx="20" ry="22" fill={bodyColor} stroke={glowColor} strokeWidth="0.5" />
            {/* Kask vizörü */}
            <ellipse cx="60" cy="38" rx="13" ry="10" fill="rgba(0,0,0,0.6)" stroke={glowColor} strokeWidth="1" />
            {/* Vizör yansıması */}
            <ellipse cx="54" cy="33" rx="4" ry="3" fill={glowColor} opacity="0.3" />

            {/* Boyun */}
            <rect x="53" y="70" width="14" height="12" rx="2" fill="none" stroke={glowColor} strokeWidth="1.5" />

            {/* Gövde (uzay kıyafeti) */}
            <rect x="32" y="82" width="56" height="70" rx="12" fill="none" stroke={glowColor} strokeWidth="2"
                filter="url(#glow)" />
            <rect x="36" y="86" width="48" height="62" rx="8" fill={bodyColor} />

            {/* Göğüs PLSS (taşınabilir hayat destek sistemi) */}
            <rect x="44" y="95" width="32" height="22" rx="4" fill="none" stroke={glowColor} strokeWidth="1" />
            {/* PLSS LED'leri */}
            {[0, 1, 2].map(i => (
                <circle key={i} cx={50 + i * 10} cy="115" r="3"
                    fill={critical ? '#ef4444' : i === 0 ? '#22d3ee' : i === 1 ? '#a78bfa' : '#34d399'}
                    opacity={critical ? 1 : 0.85}>
                    {critical && <animate attributeName="opacity" values="1;0.2;1" dur="0.8s" repeatCount="indefinite" />}
                </circle>
            ))}

            {/* Kollar */}
            <rect x="10" y="84" width="20" height="50" rx="8" fill="none" stroke={glowColor} strokeWidth="1.5" />
            <rect x="90" y="84" width="20" height="50" rx="8" fill="none" stroke={glowColor} strokeWidth="1.5" />
            {/* Eldivenler */}
            <ellipse cx="20" cy="140" rx="10" ry="7" fill="none" stroke={glowColor} strokeWidth="1.5" />
            <ellipse cx="100" cy="140" rx="10" ry="7" fill="none" stroke={glowColor} strokeWidth="1.5" />

            {/* Bacaklar */}
            <rect x="36" y="152" width="20" height="50" rx="8" fill="none" stroke={glowColor} strokeWidth="1.5" />
            <rect x="64" y="152" width="20" height="50" rx="8" fill="none" stroke={glowColor} strokeWidth="1.5" />
            {/* Botlar */}
            <ellipse cx="46" cy="205" rx="12" ry="6" fill="none" stroke={glowColor} strokeWidth="1.5" />
            <ellipse cx="74" cy="205" rx="12" ry="6" fill="none" stroke={glowColor} strokeWidth="1.5" />

            {/* Radyasyon seviyesi göstergesi — gövde üzerinde kayan dalgalar */}
            {radPct > 30 && (
                <>
                    <circle cx="60" cy="110" r={20 + radPct * 0.4} fill="none"
                        stroke={critical ? '#ef4444' : '#22d3ee'} strokeWidth="0.5" opacity="0.4">
                        <animate attributeName="r" values={`${20 + radPct * 0.4};${30 + radPct * 0.4};${20 + radPct * 0.4}`}
                            dur="2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.4;0;0.4" dur="2s" repeatCount="indefinite" />
                    </circle>
                    {radPct > 50 && (
                        <circle cx="60" cy="110" r={10 + radPct * 0.3} fill="none"
                            stroke={critical ? '#dc2626' : '#67e8f9'} strokeWidth="0.8" opacity="0.6">
                            <animate attributeName="r" values={`${10 + radPct * 0.3};${22 + radPct * 0.3};${10 + radPct * 0.3}`}
                                dur="1.4s" repeatCount="indefinite" />
                            <animate attributeName="opacity" values="0.6;0;0.6" dur="1.4s" repeatCount="indefinite" />
                        </circle>
                    )}
                </>
            )}

            {/* DNA sarmalı — bacaklar arasında */}
            {[0, 1, 2, 3, 4].map(i => (
                <line key={i}
                    x1={42 + Math.sin(i * 1.2) * 8} y1={155 + i * 10}
                    x2={56 - Math.sin(i * 1.2) * 8} y2={155 + i * 10}
                    stroke={critical ? '#ef4444' : '#a78bfa'} strokeWidth="1" opacity="0.7" />
            ))}
        </svg>
    );
}

// ─── Biyometrik Çubuk ────────────────────────────────────────────────────────
function BiometricBar({ label, value, maxVal = 100, icon, colorClass, bgClass, unit = '%', sublabel, blink }) {
    const pct = Math.min(100, Math.max(0, (value / maxVal) * 100));
    return (
        <div className={`rounded-xl border p-3 backdrop-blur-sm transition-all duration-700
            ${blink ? 'border-red-500/60 bg-red-950/30 animate-pulse' : `${bgClass} border-white/10`}`}>
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <span className={colorClass}>{icon}</span>
                    <span className="text-[10px] font-mono font-bold text-white uppercase tracking-wider">{label}</span>
                </div>
                <div className="text-right">
                    <span className={`text-sm font-bold font-mono ${colorClass}`}>
                        {typeof value === 'number' ? value.toFixed(1) : value}{unit}
                    </span>
                </div>
            </div>
            {/* Progress bar */}
            <div className="relative h-2 rounded-full bg-black/40 overflow-hidden">
                <div
                    className={`absolute inset-y-0 left-0 rounded-full transition-all duration-700 ${blink ? 'bg-red-500' : colorClass.replace('text-', 'bg-')
                        }`}
                    style={{ width: `${pct}%` }}
                />
                {/* Parlama efekti */}
                <div
                    className="absolute inset-y-0 left-0 rounded-full opacity-40 blur-sm transition-all duration-700"
                    style={{
                        width: `${pct}%`,
                        background: blink ? 'rgb(239,68,68)' : undefined,
                        backgroundColor: blink ? undefined : 'currentColor',
                    }}
                />
            </div>
            {sublabel && (
                <p className="text-[9px] font-mono text-space-500 mt-1">{sublabel}</p>
            )}
        </div>
    );
}

// ─── DNA Sarmalı Görsel ──────────────────────────────────────────────────────
function DnaHelix({ critical, radPct }) {
    const color = critical ? '#ef4444' : '#a78bfa';
    const color2 = critical ? '#dc2626' : '#22d3ee';
    const count = 10;
    return (
        <svg viewBox="0 0 60 200" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            {Array.from({ length: count }).map((_, i) => {
                const y = 10 + i * 18;
                const x1 = 30 + Math.sin((i / count) * Math.PI * 4) * 22;
                const x2 = 30 - Math.sin((i / count) * Math.PI * 4) * 22;
                return (
                    <g key={i}>
                        <circle cx={x1} cy={y} r={critical ? 5 : 4} fill={color} opacity={0.85}>
                            {critical && <animate attributeName="r" values="4;6;4" dur={`${0.5 + i * 0.1}s`} repeatCount="indefinite" />}
                        </circle>
                        <circle cx={x2} cy={y} r={critical ? 5 : 4} fill={color2} opacity={0.85}>
                            {critical && <animate attributeName="r" values="4;6;4" dur={`${0.6 + i * 0.1}s`} repeatCount="indefinite" />}
                        </circle>
                        <line x1={x1} y1={y} x2={x2} y2={y} stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
                    </g>
                );
            })}
        </svg>
    );
}

// ─── Ana Bileşen ─────────────────────────────────────────────────────────────
export default function DigitalTwinPanel() {
    const { telemetry, connected } = useTelemetry();

    const radMsv = telemetry?.radiationMsvH ?? 0;
    const radPct = useMemo(() => normalize(radMsv), [radMsv]);
    const inSaa = telemetry?.inSouthAtlanticAnomaly ?? false;
    const kp = telemetry?.geomagneticKpIndex ?? 0;

    // Biyometrik hesaplamalar
    const dnaIntegrity = Math.max(0, 100 - radPct * 0.65 - kp * 2).toFixed(1);
    const cellularStress = Math.min(100, radPct * 0.8 + kp * 3 + (inSaa ? 15 : 0)).toFixed(1);
    const radLoad = radPct.toFixed(1);

    // Kritik eşiği
    const isCritical = radPct > CRITICAL_THRESHOLD || inSaa;
    const isWarning = radPct > 30 && !isCritical;

    // Renk hesapla — stres seviyesi için
    const stressColor = isCritical ? 'text-red-400' : isWarning ? 'text-neon-amber' : 'text-neon-blue';
    const stressBg = isCritical ? 'bg-red-950/40' : isWarning ? 'bg-amber-950/30' : 'bg-blue-950/30';

    const dnaColor = parseFloat(dnaIntegrity) < 60 ? 'text-red-400' :
        parseFloat(dnaIntegrity) < 80 ? 'text-neon-amber' : 'text-neon-green';

    return (
        <div className="relative">
            {/* ── Kırmızı Alarm Kenar Efekti ── */}
            {isCritical && (
                <>
                    <div className="fixed inset-0 pointer-events-none z-40">
                        <div className="absolute inset-x-0 top-0 h-2 bg-red-500 animate-pulse opacity-80" />
                        <div className="absolute inset-x-0 bottom-0 h-2 bg-red-500 animate-pulse opacity-80" />
                        <div className="absolute inset-y-0 left-0 w-2 bg-red-500 animate-pulse opacity-80" />
                        <div className="absolute inset-y-0 right-0 w-2 bg-red-500 animate-pulse opacity-80" />
                    </div>
                    {/* Kırmızı vignette */}
                    <div className="fixed inset-0 pointer-events-none z-30"
                        style={{
                            background: 'radial-gradient(ellipse at center, transparent 50%, rgba(239,68,68,0.18) 100%)',
                            animation: 'pulse 1s infinite',
                        }} />
                </>
            )}

            {/* ── Kritik Uyarı Banner ── */}
            {isCritical && (
                <div className="mb-4 p-3 rounded-xl border border-red-500/60 bg-red-950/50
                                flex items-center gap-3 animate-pulse">
                    <ShieldAlert size={20} className="text-red-400 shrink-0" />
                    <div>
                        <p className="text-sm font-bold text-red-400 font-mono tracking-wide">
                            ⚠ KRİTİK UYARI: {inSaa ? 'Güney Atlantik Anomalisi' : 'Güneş Fırtınası Etkisi'}
                        </p>
                        <p className="text-[10px] text-red-300/80 font-mono">
                            DNA Onarım Mekanizmaları Zorlanıyor — Anlık Radyasyon: {radMsv.toFixed(3)} mSv/h
                        </p>
                    </div>
                    <div className="ml-auto flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                        <span className="text-[9px] font-mono text-red-400 uppercase tracking-widest">ALARM</span>
                    </div>
                </div>
            )}

            {/* ── Ana Grid ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* ─ Sol: Astronot Silüeti ─ */}
                <div className={`glass-card p-4 flex flex-col items-center justify-center gap-3 relative
                    transition-all duration-500
                    ${isCritical ? 'border-red-500/40 shadow-lg shadow-red-500/10' : 'neon-border-cyan'}`}>

                    <div className="flex items-center gap-2 self-start w-full pb-2 border-b border-white/5">
                        <Atom size={13} className={isCritical ? 'text-red-400' : 'text-neon-cyan'} />
                        <span className="text-[9px] font-mono uppercase tracking-widest text-space-500">
                            Astronot Dijital İkiz · ISS Mürettebatı
                        </span>
                        <div className="ml-auto flex items-center gap-1">
                            <div className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-neon-cyan animate-pulse' : 'bg-space-600'}`} />
                            <span className={`text-[8px] font-mono ${connected ? 'text-neon-cyan' : 'text-space-600'}`}>
                                {connected ? 'LIVE' : 'OFF'}
                            </span>
                        </div>
                    </div>

                    {/* Astronot SVG */}
                    <div className="w-32 h-52 relative">
                        <AstronautSilhouette critical={isCritical} radPct={radPct} />
                    </div>

                    {/* Durum rozeti */}
                    <div className={`px-3 py-1.5 rounded-full border text-[9px] font-mono uppercase tracking-widest
                        ${isCritical
                            ? 'border-red-500/40 bg-red-500/10 text-red-400 animate-pulse'
                            : isWarning
                                ? 'border-neon-amber/40 bg-neon-amber/10 text-neon-amber'
                                : 'border-neon-green/40 bg-neon-green/10 text-neon-green'}`}>
                        {isCritical ? '⚠ KRİTİK' : isWarning ? '⚡ DİKKAT' : '✓ NORMAL'}
                    </div>

                    {/* Anlık konum */}
                    {telemetry && (
                        <div className="w-full text-center text-[8px] font-mono text-space-500">
                            ISS {telemetry.latitude?.toFixed(1)}°N / {telemetry.longitude?.toFixed(1)}°E
                            · {telemetry.altitudeKm?.toFixed(0)} km
                        </div>
                    )}
                </div>

                {/* ─ Orta: Biyometrik Barlar ─ */}
                <div className={`glass-card p-4 space-y-4 transition-all duration-500
                    ${isCritical ? 'border-red-500/30' : ''}`}>
                    <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                        <Activity size={13} className={isCritical ? 'text-red-400' : 'text-neon-green'} />
                        <span className="text-[9px] font-mono uppercase tracking-widest text-space-500">
                            Biyometrik Göstergeler
                        </span>
                    </div>

                    {/* DNA Bütünlüğü */}
                    <BiometricBar
                        label="DNA Bütünlüğü"
                        icon={<Dna size={11} />}
                        value={parseFloat(dnaIntegrity)}
                        colorClass={dnaColor}
                        bgClass="bg-green-950/20"
                        sublabel={`Radyasyon hasar eşiği: ${parseFloat(dnaIntegrity) < 70 ? '⚠ Kritik seviyede' : 'Normal aralıkta'}`}
                        blink={parseFloat(dnaIntegrity) < 60}
                    />

                    {/* Hücresel Stres */}
                    <BiometricBar
                        label="Hücresel Stres"
                        icon={<AlertTriangle size={11} />}
                        value={parseFloat(cellularStress)}
                        colorClass={stressColor}
                        bgClass={stressBg}
                        sublabel={`Kp İndeksi: ${kp} · SAA: ${inSaa ? 'İÇİNDE ⚠' : 'Dışında'}`}
                        blink={isCritical}
                    />

                    {/* Radyasyon Emilim Yükü */}
                    <BiometricBar
                        label="Radyasyon Yükü"
                        icon={<Zap size={11} />}
                        value={parseFloat(radLoad)}
                        colorClass={isCritical ? 'text-red-400' : isWarning ? 'text-neon-amber' : 'text-neon-purple'}
                        bgClass="bg-purple-950/20"
                        sublabel={`${radMsv.toFixed(3)} mSv/h · Limit: ${RAD_MAX_MSV} mSv/h`}
                        blink={isCritical}
                    />

                    {/* Anlık snapshot */}
                    <div className="pt-2 border-t border-white/5 grid grid-cols-2 gap-2">
                        {[
                            { label: 'Hız', value: telemetry ? `${Math.round(telemetry.velocityKmh / 1000)}K km/h` : '—', color: 'text-neon-amber' },
                            { label: 'Solar', value: telemetry ? `${telemetry.solarFluxSfu?.toFixed(0)} sfu` : '—', color: 'text-neon-cyan' },
                        ].map(({ label, value, color }) => (
                            <div key={label} className="text-center bg-white/3 rounded-lg p-2">
                                <p className="text-[8px] text-space-500 font-mono">{label}</p>
                                <p className={`text-[11px] font-bold font-mono ${color}`}>{value}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ─ Sağ: DNA Sarmalı + Olay Günlüğü ─ */}
                <div className={`glass-card p-4 flex flex-col gap-4 transition-all duration-500
                    ${isCritical ? 'border-red-500/30' : ''}`}>
                    <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                        <Radio size={13} className={isCritical ? 'text-red-400' : 'text-neon-purple'} />
                        <span className="text-[9px] font-mono uppercase tracking-widest text-space-500">
                            DNA Sarmalı Analizi
                        </span>
                    </div>

                    {/* DNA helix görsel */}
                    <div className="flex-1 flex items-center justify-center">
                        <div className="h-48 w-16">
                            <DnaHelix critical={isCritical} radPct={radPct} />
                        </div>
                    </div>

                    {/* Etki tablosu */}
                    <div className="space-y-2">
                        <p className="text-[9px] font-mono text-space-500 uppercase tracking-wider">Biyolojik Etki Modeli</p>
                        {[
                            { organ: 'Kemik İliği', impact: Math.min(100, radPct * 0.5).toFixed(0), color: isCritical ? '#ef4444' : '#a78bfa' },
                            { organ: 'Lens (Göz)', impact: Math.min(100, radPct * 0.3).toFixed(0), color: isCritical ? '#ef4444' : '#22d3ee' },
                            { organ: 'Bağışıklık', impact: Math.min(100, radPct * 0.6 + kp * 2).toFixed(0), color: isCritical ? '#ef4444' : '#34d399' },
                        ].map(({ organ, impact, color }) => (
                            <div key={organ} className="flex items-center gap-2">
                                <span className="text-[9px] text-space-400 w-20 font-mono">{organ}</span>
                                <div className="flex-1 h-1.5 rounded-full bg-black/30 overflow-hidden">
                                    <div className="h-full rounded-full transition-all duration-700"
                                        style={{ width: `${impact}%`, backgroundColor: color }} />
                                </div>
                                <span className="text-[9px] font-mono" style={{ color }}>{impact}%</span>
                            </div>
                        ))}
                    </div>

                    {/* Son olay */}
                    <div className={`rounded-lg border p-2 text-[9px] font-mono
                        ${isCritical ? 'border-red-500/30 bg-red-950/20 text-red-300' : 'border-white/5 text-space-400'}`}>
                        <span className="font-bold">{isCritical ? '⚠ OLAY:' : '✓ DURUM:'} </span>
                        {isCritical
                            ? `Güçlü radyasyon akışı tespit edildi. Tüm mürettebat korunma protokolüne alınıyor.`
                            : `Biyometrik parametreler normal aralıkta. İzleme devam ediyor.`}
                    </div>
                </div>
            </div>
        </div>
    );
}
