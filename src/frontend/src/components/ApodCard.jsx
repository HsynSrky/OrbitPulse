import { useState } from 'react';

export default function ApodCard({ data, loading, error, onFetch }) {
    const [date, setDate] = useState('');

    if (loading) {
        return (
            <div className="glass-card p-8 animate-pulse-glow">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-3 h-3 rounded-full bg-nebula-400 animate-pulse" />
                    <h2 className="text-xl font-bold text-nebula-300">
                        Günün Astronomi Fotoğrafı
                    </h2>
                </div>
                <div className="space-y-4">
                    <div className="h-64 rounded-xl bg-space-600 animate-pulse" />
                    <div className="h-4 w-3/4 rounded bg-space-600 animate-pulse" />
                    <div className="h-4 w-1/2 rounded bg-space-600 animate-pulse" />
                </div>
            </div>
        );
    }

    return (
        <div className="glass-card overflow-hidden animate-slide-up">
            {/* Header */}
            <div className="p-6 pb-0">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-nebula-400 shadow-[0_0_10px_rgba(168,85,247,0.6)]" />
                        <h2 className="text-xl font-bold text-nebula-300">
                            🔭 Günün Astronomi Fotoğrafı
                        </h2>
                    </div>
                    <span className="text-xs text-space-400 font-mono">NASA APOD</span>
                </div>

                {/* Date Input */}
                <div className="flex gap-2 mb-5">
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                        className="flex-1 bg-space-700 border border-space-500 rounded-lg px-3 py-2 text-sm
                       text-gray-300 focus:outline-none focus:border-nebula-500 transition-colors"
                    />
                    <button
                        onClick={() => onFetch(date || undefined)}
                        className="px-5 py-2 bg-gradient-to-r from-nebula-500 to-nebula-400 rounded-lg
                       text-sm font-semibold text-white hover:opacity-90 transition-opacity
                       shadow-[0_0_20px_rgba(124,58,237,0.3)]"
                    >
                        Getir
                    </button>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="mx-6 mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                    ⚠️ {error}
                </div>
            )}

            {/* Content */}
            {data && (
                <>
                    {/* Image */}
                    <div className="px-6">
                        {data.mediaType === 'image' ? (
                            <div className="relative group overflow-hidden rounded-xl">
                                <img
                                    src={data.hdUrl || data.url}
                                    alt={data.title}
                                    className="w-full h-72 object-cover rounded-xl transition-transform duration-500
                             group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-space-900/80 via-transparent to-transparent" />
                                {data.copyright && (
                                    <span className="absolute bottom-3 right-3 text-xs text-gray-400 bg-space-900/60
                                   backdrop-blur-sm px-2 py-1 rounded-md">
                                        © {data.copyright}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <div className="relative rounded-xl overflow-hidden">
                                <iframe
                                    src={data.url}
                                    title={data.title}
                                    className="w-full h-72 rounded-xl border-0"
                                    allowFullScreen
                                />
                            </div>
                        )}
                    </div>

                    {/* Title & Explanation */}
                    <div className="p-6 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-white">{data.title}</h3>
                            <span className="text-xs text-comet-400 font-mono bg-comet-500/10 px-2 py-1 rounded">
                                {data.date}
                            </span>
                        </div>
                        <p className="text-sm text-gray-400 leading-relaxed line-clamp-4">
                            {data.explanation}
                        </p>
                    </div>
                </>
            )}

            {!data && !loading && !error && (
                <div className="p-8 text-center text-space-400">
                    <p className="text-4xl mb-3">🌌</p>
                    <p className="text-sm">Bir tarih seçin veya bugünün fotoğrafını görüntülemek için "Getir" butonuna tıklayın.</p>
                </div>
            )}
        </div>
    );
}
