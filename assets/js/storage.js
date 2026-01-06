// Récupère et parse un tableau depuis localStorage, retourne [] si absent
function getData(key) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        console.error('[storage] getData parse error for', key, e);
        return [];
    }
}

// Sauvegarde un tableau / objet dans localStorage
function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (e) {
        console.error('[storage] saveData error for', key, e);
        return false;
    }
}

// Génère un id unique pour les enregistrements
function generateId(prefix = 'id') {
    const t = Date.now();
    const r = Math.random().toString(36).substr(2, 6);
    return `${prefix}_${t}_${r}`;
}

// Exports globaux (compatibilité avec l'architecture demandée)
window.storage = {
    getData,
    saveData,
    generateId
};
