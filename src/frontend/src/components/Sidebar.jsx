import { NavLink } from 'react-router-dom';
import {
    Menu, X, ShieldAlert, Radio, Dna, Lightbulb
} from 'lucide-react';

const navItems = [
    {
        to: '/',
        label: 'Ana Panel',
        subtitle: 'Kozmik Tehdit',
        icon: ShieldAlert,
        color: 'text-red-400',
        glow: 'group-hover:shadow-[0_0_12px_rgba(248,113,113,0.3)]',
    },
    {
        to: '/iss-live',
        label: 'ISS Canlı Gözlem',
        subtitle: 'Canlı Yayın',
        icon: Radio,
        color: 'text-neon-cyan',
        glow: 'group-hover:shadow-[0_0_12px_rgba(34,211,238,0.3)]',
    },
    {
        to: '/astro-bio',
        label: 'Astro-Biyolojik',
        subtitle: 'Analiz',
        icon: Dna,
        color: 'text-neon-purple',
        glow: 'group-hover:shadow-[0_0_12px_rgba(168,85,247,0.3)]',
    },
    {
        to: '/hypothesis',
        label: 'Hipotez Üretici',
        subtitle: 'Disiplinlerarası',
        icon: Lightbulb,
        color: 'text-neon-amber',
        glow: 'group-hover:shadow-[0_0_12px_rgba(251,191,36,0.3)]',
    },
];

export default function Sidebar({ isOpen, onToggle }) {
    return (
        <>
            {/* Overlay (mobile) */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
                    onClick={onToggle}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
          fixed top-0 left-0 h-screen z-50 glass-sidebar flex flex-col
          transition-all duration-300 ease-in-out
          ${isOpen ? 'w-72' : 'w-20'}
        `}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-4 h-16 border-b border-white/5">
                    {isOpen && (
                        <div className="flex items-center gap-2.5 animate-fade-in">
                            <img
                                src="/orbitpulse-logo.png"
                                alt="OrbitPulse"
                                className="w-9 h-9 rounded-lg object-cover shadow-[0_0_15px_rgba(34,211,238,0.3)]"
                            />
                            <div>
                                <h1 className="text-sm font-bold tracking-wide bg-gradient-to-r from-neon-cyan to-neon-purple
                               bg-clip-text text-transparent">
                                    OrbitPulse
                                </h1>
                                <p className="text-[9px] text-space-500 tracking-[0.2em] uppercase font-mono">
                                    Space Command
                                </p>
                            </div>
                        </div>
                    )}
                    <button
                        onClick={onToggle}
                        className="w-10 h-10 flex items-center justify-center rounded-lg
                       text-space-500 hover:text-neon-cyan hover:bg-white/5
                       transition-all duration-200"
                    >
                        {isOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === '/'}
                                className={({ isActive }) => `
                  group flex items-center gap-3 px-3 py-3 rounded-xl
                  transition-all duration-200 relative
                  ${isActive
                                        ? 'bg-white/8 border border-white/10'
                                        : 'hover:bg-white/4 border border-transparent'
                                    }
                `}
                            >
                                {({ isActive }) => (
                                    <>
                                        {/* Active indicator */}
                                        {isActive && (
                                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-8
                                      bg-gradient-to-b from-neon-cyan to-neon-purple rounded-full" />
                                        )}
                                        <div className={`
                      w-10 h-10 rounded-xl flex items-center justify-center shrink-0
                      transition-all duration-200
                      ${isActive
                                                ? 'bg-white/10 ' + item.glow.replace('group-hover:', '')
                                                : 'bg-white/4 ' + item.glow
                                            }
                    `}>
                                            <Icon
                                                size={20}
                                                className={`transition-colors duration-200
                          ${isActive ? item.color : 'text-space-500 group-hover:' + item.color}
                        `}
                                            />
                                        </div>
                                        {isOpen && (
                                            <div className="animate-fade-in overflow-hidden">
                                                <p className={`text-sm font-medium truncate transition-colors
                          ${isActive ? 'text-white' : 'text-space-400 group-hover:text-white'}
                        `}>
                                                    {item.label}
                                                </p>
                                                <p className="text-[10px] text-space-600 truncate">
                                                    {item.subtitle}
                                                </p>
                                            </div>
                                        )}
                                    </>
                                )}
                            </NavLink>
                        );
                    })}
                </nav>

                {/* Footer */}
                {isOpen && (
                    <div className="px-4 py-4 border-t border-white/5 animate-fade-in">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
                            <span className="text-[11px] text-space-500 font-mono">
                                Tüm Sistemler Aktif
                            </span>
                        </div>
                    </div>
                )}
            </aside>
        </>
    );
}
