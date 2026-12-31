// js/i18n.js — Traduction en français, arabe (droite à gauche) et anglais.
/**
 * i18n.js — Internationalisation EduManage
 * 3 langues : fr (défaut), ar (RTL), en
 * Corrigé : chemins relatifs fonctionnent depuis /pages/ et racine
 */

class I18nManager {
    // Initialise l’objet avec les valeurs reçues ou par défaut.
    constructor() {
        this.defaultLang = 'fr';
        this.supportedLangs = ['fr', 'ar', 'en'];
        this.rtlLangs = ['ar'];
        this.translations = {};
        this.currentLang = this.getLang();
        this.ready = this.loadTranslations();
    }

    /**
     * Retourne la langue actuelle (localStorage ou défaut)
     */
    getLang() {
        const stored = storage.get('lang');
        return this.supportedLangs.includes(stored) ? stored : this.defaultLang;
    }

    /**
     * Calcule le préfixe de chemin selon la page courante
     *   /dashboard.html      → ""
     *   /pages/etudiants.html → "../"
     */
    getBasePath() {
        return window.location.pathname.includes('/pages/') ? '../' : '';
    }

    /**
     * Charge le fichier JSON de traduction
     */
    async loadTranslations() {
        try {
            const base = this.getBasePath();
            const response = await fetch(`${base}data/locales/${this.currentLang}.json`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            this.translations = await response.json();
            this.applyTranslations();
            this.applyDirection();
            console.log(`✅ [I18n] Traductions chargées (${this.currentLang})`);
            return true;
        } catch (error) {
            console.error('[I18n] Erreur chargement traductions:', error);
            this.translations = {};
            return false;
        }
    }

    /**
     * Traduit une clé (ex: "auth.emailLabel")
     */
    t(key, fallback = key) {
        const keys = key.split('.');
        let value = this.translations;

        for (const k of keys) {
            if (value && typeof value === 'object' && k in value) {
                value = value[k];
            } else {
                return fallback;
            }
        }

        return typeof value === 'string' ? value : fallback;
    }

    /**
     * Change la langue
     */
    async setLang(lang) {
        if (!this.supportedLangs.includes(lang)) return;
        this.currentLang = lang;
        storage.set('lang', lang);
        await this.loadTranslations();
    }

    /**
     * Applique les traductions à tous les éléments [data-i18n]
     */
    applyTranslations() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.dataset.i18n;
            const translation = this.t(key);
            if (el.tagName === 'INPUT' && ['text', 'email', 'password', 'search'].includes(el.type)) {
                el.placeholder = translation;
            } else {
                el.textContent = translation;
            }
        });
    }

    /**
     * Applique la direction (ltr/rtl) et la police adaptée
     */
    applyDirection() {
        const isRtl = this.rtlLangs.includes(this.currentLang);
        const html = document.documentElement;

        html.setAttribute('lang', this.currentLang);
        html.setAttribute('dir', isRtl ? 'rtl' : 'ltr');

        if (isRtl) {
            document.body.style.fontFamily = "'Cairo', 'Poppins', sans-serif";
        } else {
            document.body.style.fontFamily = "'Poppins', 'Cairo', sans-serif";
        }
    }
}

// Instance globale
const i18n = new I18nManager();