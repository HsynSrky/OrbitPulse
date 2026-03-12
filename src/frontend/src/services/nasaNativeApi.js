/**
 * NASA Open APIs — Doğrudan NASA API çağrıları (frontend'den)
 * Fallback API Key: DEMO_KEY (NASA'nın test amaçlı anahtarıdır, limitlidir)
 */
const NASA_KEY = import.meta.env.VITE_NASA_API_KEY || 'DEMO_KEY';
const NASA_BASE = 'https://api.nasa.gov';

async function get(endpoint, params = {}) {
    const url = new URL(NASA_BASE + endpoint);
    url.searchParams.set('api_key', NASA_KEY);
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) url.searchParams.set(k, v);
    });
    const res = await fetch(url.toString());
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `NASA API hatası: ${res.status}`);
    }
    return res.json();
}

// ──── APOD — Astronomy Picture of the Day ────
export const apodApi = {
    /** Belirli bir tarih veya bugünkü APOD */
    getApod: (date) => get('/planetary/apod', date ? { date } : {}),

    /** Tarih aralığında APOD listesi */
    getApodRange: (startDate, endDate) =>
        get('/planetary/apod', { start_date: startDate, end_date: endDate }),

    /** Rastgele N tane APOD */
    getRandomApods: (count = 5) => get('/planetary/apod', { count }),
};

// ──── NeoWs — Near Earth Objects ────
export const neoApi = {
    /** Tarih aralığındaki asteroidler (max 7 gün) */
    getFeed: (startDate, endDate) =>
        get('/neo/rest/v1/feed', { start_date: startDate, end_date: endDate }),

    /** Specific asteroid by ID */
    getById: (id) => get(`/neo/rest/v1/neo/${id}`),

    /** Browse tüm database */
    browse: (page = 0, size = 20) =>
        get('/neo/rest/v1/neo/browse', { page, size }),
};

// ──── DONKI — Space Weather Database ────
export const donkiApi = {
    /** CME — Coronal Mass Ejections */
    getCME: (startDate, endDate) =>
        get('/DONKI/CME', { startDate, endDate }),

    /** CME Analysis */
    getCMEAnalysis: (startDate, endDate) =>
        get('/DONKI/CMEAnalysis', { startDate, endDate }),

    /** GST — Geomagnetic Storm */
    getGST: (startDate, endDate) =>
        get('/DONKI/GST', { startDate, endDate }),

    /** IPS — Interplanetary Shock */
    getIPS: (startDate, endDate) =>
        get('/DONKI/IPS', { startDate, endDate }),

    /** FLR — Solar Flare */
    getFLR: (startDate, endDate) =>
        get('/DONKI/FLR', { startDate, endDate }),

    /** SEP — Solar Energetic Particle */
    getSEP: (startDate, endDate) =>
        get('/DONKI/SEP', { startDate, endDate }),

    /** HSS — High Speed Stream */
    getHSS: (startDate, endDate) =>
        get('/DONKI/HSS', { startDate, endDate }),

    /** Notifications */
    getNotifications: (type = 'all') =>
        get('/DONKI/notifications', { type }),
};

// ──── EPIC — Earth Polychromatic Imaging Camera ────
export const epicApi = {
    /** En son doğal renk Dünya fotoğrafları */
    getLatestNatural: () => get('/EPIC/api/natural'),

    /** Belirli tarihteki doğal renk fotoğrafları */
    getNaturalByDate: (date) => get(`/EPIC/api/natural/date/${date}`),

    /** En son enhanced (gerçekçi renk) fotoğrafı */
    getLatestEnhanced: () => get('/EPIC/api/enhanced'),

    /** EPIC fotoğraf URL'i oluştur */
    getImageUrl: (date, imageId, type = 'natural') => {
        const [year, month, day] = date.split('-');
        return `https://epic.gsfc.nasa.gov/archive/${type}/${year}/${month}/${day}/png/${imageId}.png`;
    },
};

// ──── Mars Rover Photos ────
export const marsRoverApi = {
    /** Curiosity'den en son fotoğraflar */
    getCuriosityLatest: () =>
        get('/mars-photos/api/v1/rovers/curiosity/latest_photos'),

    /** Perseverance en son (latest_photos endpoint) */
    getPerseveranceLatest: () =>
        get('/mars-photos/api/v1/rovers/perseverance/latest_photos'),

    /** Sol (Mars günü) bazında herhangi bir rover fotoğrafı */
    getRoverBySol: (rover, sol, page = 1) =>
        get(`/mars-photos/api/v1/rovers/${rover}/photos`, { sol, page }),

    /** Dünya tarihine göre herhangi bir rover fotoğrafı */
    getRoverByDate: (rover, earthDate, page = 1) =>
        get(`/mars-photos/api/v1/rovers/${rover}/photos`, { earth_date: earthDate, page }),

    /** Tüm rover bilgileri (manifest) */
    getRoverManifest: (rover) =>
        get(`/mars-photos/api/v1/manifests/${rover}`),
};

// ──── NASA Image & Video Library ────
export const nasaMediaApi = {
    /** NASA görselleri ve videolarını ara */
    search: (q, mediaType = 'image', yearStart, yearEnd) =>
        fetch(
            `https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=${mediaType}${yearStart ? `&year_start=${yearStart}` : ''}${yearEnd ? `&year_end=${yearEnd}` : ''}`
        ).then(r => r.json()),
};

// ──── Exoplanet Archive ────
export const exoplanetApi = {
    /** Doğrulanmış exoplanetler (CSV'den ilk 50) */
    getConfirmed: () =>
        fetch(
            'https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+pl_name,hostname,disc_year,pl_rade,pl_bmasse,pl_orbper,sy_dist,pl_eqt+from+pscomppars+where+disc_facility+like+%27%25Kepler%25%27+order+by+disc_year+desc&format=json'
        ).then(r => r.json()).catch(() => []),
};

// ──── Yardımcı: Son N günün tarih aralığı ────
export function getDateRange(daysBack = 7) {
    const end = new Date();
    const start = new Date(Date.now() - daysBack * 86400_000);
    const fmt = d => d.toISOString().split('T')[0];
    return { startDate: fmt(start), endDate: fmt(end) };
}
