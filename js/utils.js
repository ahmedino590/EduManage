/**
 * utils.js — Fonctions utilitaires EduManage
 */

const Utils = {
    /**
     * Formate une date ISO en format local
     * @param {string} iso
     * @param {string} locale
     * @returns {string}
     */
    formatDate(iso, locale = 'fr-FR') {
        if (!iso) return '-';
        try {
            return new Date(iso).toLocaleDateString(locale, {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        } catch { return '-'; }
    },

    /**
     * Formate un nombre avec séparateur de milliers
     * @param {number} n
     * @returns {string}
     */
    formatNumber(n) {
        return new Intl.NumberFormat('fr-FR').format(n ?? 0);
    },

    /**
     * Formate un montant en DH
     */
    formatMoney(n) {
        return `${Utils.formatNumber(n)} DH`;
    },

    /**
     * Debounce — limite les appels
     * @param {Function} fn
     * @param {number} delay
     * @returns {Function}
     */
    debounce(fn, delay = 300) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    },

    /**
     * Génère un ID unique préfixé
     * @param {string} prefix
     * @returns {string}
     */
    generateId(prefix = 'ID') {
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `${prefix}${Date.now().toString().slice(-4)}${random}`;
    },

    /**
     * Initiales d'un nom complet
     * @param {string} name
     * @returns {string}
     */
    initials(name = '') {
        return name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map(w => w[0].toUpperCase())
            .join('');
    },

    /**
     * Échappe le HTML (prévention XSS)
     * @param {string} str
     * @returns {string}
     */
    escapeHtml(str = '') {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    /**
     * Retourne une couleur CSS selon la valeur
     */
    noteColor(note) {
        if (note >= 16) return '#16a34a';
        if (note >= 12) return '#0ea5e9';
        if (note >= 10) return '#f59e0b';
        return '#dc2626';
    }
};