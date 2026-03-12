export default function Header() {
    return (
        <header className="relative border-b border-space-600/50">
            <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                {/* Logo & Title */}
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-nebula-500 to-comet-500
                            flex items-center justify-center text-xl shadow-[0_0_20px_rgba(124,58,237,0.4)]">
                            🪐
                        </div>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold bg-gradient-to-r from-nebula-300 via-comet-300 to-star-300
                           bg-clip-text text-transparent">
                            Uzay Gözlem Merkezi
                        </h1>
                        <p className="text-[10px] text-space-400 font-mono tracking-widest uppercase">
                            NASA Veri Analizi Platformu
                        </p>
                    </div>
                </div>

                {/* Status */}
                <div className="flex items-center gap-4">
                    <div className="hidden sm:flex items-center gap-2 text-xs text-space-400 bg-space-700/50
                          px-3 py-1.5 rounded-full border border-space-500/30">
                        <div className="w-2 h-2 rounded-full bg-safe-500 animate-pulse" />
                        <span>API Bağlantısı Aktif</span>
                    </div>
                </div>
            </div>
        </header>
    );
}
