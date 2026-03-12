const API_BASE = '/api/nasadata';

export const nasaApi = {
    /**
     * NASA APOD verisini çeker (ve backend'de kaydeder).
     * @param {string} [date] - yyyy-MM-dd formatında tarih
     */
    async fetchApod(date) {
        const params = date ? `?date=${date}` : '';
        const res = await fetch(`${API_BASE}/apod${params}`);
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || `APOD API hatası: ${res.status}`);
        }
        return res.json();
    },

    /**
     * NASA Asteroid verisini çeker (ve backend'de kaydeder).
     * @param {string} startDate - yyyy-MM-dd
     * @param {string} endDate - yyyy-MM-dd
     */
    async fetchAsteroids(startDate, endDate) {
        const res = await fetch(
            `${API_BASE}/asteroids?startDate=${startDate}&endDate=${endDate}`
        );
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || `Asteroid API hatası: ${res.status}`);
        }
        return res.json();
    },

    /** Veritabanındaki APOD geçmişi */
    async getApodHistory() {
        const res = await fetch(`${API_BASE}/apod/history`);
        if (!res.ok) throw new Error(`Geçmiş API hatası: ${res.status}`);
        return res.json();
    },

    /** Veritabanındaki asteroid geçmişi */
    async getAsteroidHistory() {
        const res = await fetch(`${API_BASE}/asteroids/history`);
        if (!res.ok) throw new Error(`Geçmiş API hatası: ${res.status}`);
        return res.json();
    },
};
