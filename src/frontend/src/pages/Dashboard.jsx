import { useState, useEffect, useCallback } from 'react';
import Header from '../components/Header';
import ApodCard from '../components/ApodCard';
import AsteroidChart from '../components/AsteroidChart';
import { nasaApi } from '../services/nasaApi';

export default function Dashboard() {
    // ──── APOD State ────
    const [apod, setApod] = useState(null);
    const [apodLoading, setApodLoading] = useState(false);
    const [apodError, setApodError] = useState(null);

    // ──── Asteroid State ────
    const [asteroids, setAsteroids] = useState(null);
    const [asteroidsLoading, setAsteroidsLoading] = useState(false);
    const [asteroidsError, setAsteroidsError] = useState(null);

    // ──── Fetch APOD ────
    const fetchApod = useCallback(async (date) => {
        setApodLoading(true);
        setApodError(null);
        try {
            const data = await nasaApi.fetchApod(date);
            setApod(data);
        } catch (err) {
            setApodError(err.message);
        } finally {
            setApodLoading(false);
        }
    }, []);

    // ──── Fetch Asteroids ────
    const fetchAsteroids = useCallback(async (startDate, endDate) => {
        setAsteroidsLoading(true);
        setAsteroidsError(null);
        try {
            const data = await nasaApi.fetchAsteroids(startDate, endDate);
            setAsteroids(data);
        } catch (err) {
            setAsteroidsError(err.message);
        } finally {
            setAsteroidsLoading(false);
        }
    }, []);

    // ──── Sayfa yüklendiğinde bugünün APOD verisini çek ────
    useEffect(() => {
        fetchApod();
    }, [fetchApod]);

    return (
        <div className="min-h-screen">
            <Header />

            {/* Stars Background */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
                {[...Array(60)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute bg-white rounded-full"
                        style={{
                            width: Math.random() * 2 + 1 + 'px',
                            height: Math.random() * 2 + 1 + 'px',
                            top: Math.random() * 100 + '%',
                            left: Math.random() * 100 + '%',
                            opacity: Math.random() * 0.5 + 0.1,
                            animation: `twinkle ${Math.random() * 4 + 2}s ease-in-out infinite`,
                            animationDelay: Math.random() * 3 + 's',
                        }}
                    />
                ))}
            </div>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-6 py-8">
                {/* Title Section */}
                <div className="mb-8 animate-slide-up">
                    <h2 className="text-3xl font-bold text-white mb-2">
                        🌍 Uzay Gösterge Paneli
                    </h2>
                    <p className="text-space-400 text-sm">
                        NASA'nın açık API'lerinden gerçek zamanlı veri çekin ve analiz edin.
                    </p>
                </div>

                {/* Dashboard Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <ApodCard
                        data={apod}
                        loading={apodLoading}
                        error={apodError}
                        onFetch={fetchApod}
                    />
                    <AsteroidChart
                        data={asteroids}
                        loading={asteroidsLoading}
                        error={asteroidsError}
                        onFetch={fetchAsteroids}
                    />
                </div>

                {/* Footer */}
                <footer className="mt-12 py-6 border-t border-space-600/30 text-center">
                    <p className="text-xs text-space-500">
                        Veri kaynağı: <a href="https://api.nasa.gov" target="_blank" rel="noreferrer"
                            className="text-nebula-400 hover:text-nebula-300 transition-colors">
                            NASA Open APIs
                        </a>
                        {' '} · NasaIntegrationService Mikroservis · Clean Architecture · .NET 8 + React
                    </p>
                </footer>
            </main>
        </div>
    );
}
