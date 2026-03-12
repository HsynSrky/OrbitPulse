import { useState, useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TelemetryWidget from './TelemetryWidget';

// Yıldızlar bir kez hesaplanır, her render'da yeniden oluşturulmaz
function StarField() {
    const stars = useMemo(
        () =>
            Array.from({ length: 100 }, (_, i) => ({
                id: i,
                width: Math.random() * 2 + 0.5,
                top: Math.random() * 100,
                left: Math.random() * 100,
                opacity: Math.random() * 0.5 + 0.1,
                duration: Math.random() * 5 + 3,
                delay: Math.random() * 4,
            })),
        []
    );

    return (
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
            {stars.map((s) => (
                <div
                    key={s.id}
                    className="absolute bg-white rounded-full"
                    style={{
                        width: s.width + 'px',
                        height: s.width + 'px',
                        top: s.top + '%',
                        left: s.left + '%',
                        opacity: s.opacity,
                        animation: `twinkle ${s.duration}s ease-in-out infinite`,
                        animationDelay: s.delay + 's',
                    }}
                />
            ))}
            {/* Nebula gradient overlays */}
            <div className="absolute top-0 right-0 w-[700px] h-[700px] rounded-full
                    bg-gradient-to-br from-purple-900/12 to-transparent blur-3xl" />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] rounded-full
                    bg-gradient-to-tr from-cyan-900/10 to-transparent blur-3xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
                    w-[800px] h-[800px] rounded-full
                    bg-gradient-to-br from-indigo-900/5 to-transparent blur-3xl" />
        </div>
    );
}

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    return (
        <div className="min-h-screen bg-space-950 relative">
            <StarField />

            <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />

            <main
                className={`transition-all duration-300 ease-in-out min-h-screen
          ${sidebarOpen ? 'ml-72' : 'ml-20'}
        `}
            >
                <div className="p-6 lg:p-8">
                    <Outlet />
                </div>
            </main>

            {/* Canlı telemetri widget — tüm sayfalarda sağ üstte sabit */}
            <TelemetryWidget />
        </div>
    );
}
