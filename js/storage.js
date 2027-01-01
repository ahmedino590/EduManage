// js/storage.js — Accès centralisé au localStorage (la « base de données » du projet).
/**
 * StorageManager — Gestion centralisée du localStorage
 * Classe ES6 (bonus POO)
 * Préfixe "edumanage_" pour éviter les collisions
 */

// Toutes les lectures/écritures passent par cette classe : JSON.stringify pour écrire, JSON.parse pour lire.
class StorageManager {
    // Initialise l’objet avec les valeurs reçues ou par défaut.
    constructor(prefix = 'edumanage_') {
        this.prefix = prefix;
    }

    /**
     * Génère la clé complète
     * @param {string} key
     * @returns {string}
     */
    _key(key) {
        return `${this.prefix}${key}`;
    }

    /**
     * Enregistre une valeur (objet, tableau, primitive)
     * @param {string} key
     * @param {any} value
     */
    set(key, value) {
        try {
            // localStorage ne stocke que du texte : l'objet ou le tableau est converti en chaîne JSON.
            const serialized = JSON.stringify(value);
            localStorage.setItem(this._key(key), serialized);
            return true;
        } catch (error) {
            console.error(`[StorageManager] Erreur set(${key}):`, error);
            return false;
        }
    }

    /**
     * Récupère une valeur
     * @param {string} key
     * @param {any} defaultValue
     * @returns {any}
     */
    get(key, defaultValue = null) {
        try {
            // getItem renvoie null si la clé n'existe pas : on renvoie alors la valeur par défaut.
            const raw = localStorage.getItem(this._key(key));
            if (raw === null) return defaultValue;
            // JSON.parse reconvertit le texte en objet ; le try/catch protège contre un JSON abîmé.
            return JSON.parse(raw);
        } catch (error) {
            console.error(`[StorageManager] Erreur get(${key}):`, error);
            return defaultValue;
        }
    }

    /**
     * Supprime une clé
     * @param {string} key
     */
    remove(key) {
        localStorage.removeItem(this._key(key));
    }

    /**
     * Vérifie l'existence d'une clé
     * @param {string} key
     * @returns {boolean}
     */
    has(key) {
        return localStorage.getItem(this._key(key)) !== null;
    }

    /**
     * Vide toutes les clés préfixées
     */
    clearAll() {
        // On collecte d'abord les clés puis on les supprime : supprimer pendant la boucle décalerait les index.
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.prefix)) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
    }

    /**
     * Retourne toutes les clés préfixées
     * @returns {string[]}
     */
    keys() {
        const result = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.prefix)) {
                result.push(key.replace(this.prefix, ''));
            }
        }
        return result;
    }
}

// Instance unique exportée globalement
// Les autres fichiers l'utilisent directement : storage.get('cours', []), storage.set('cours', liste)...
const storage = new StorageManager('edumanage_');