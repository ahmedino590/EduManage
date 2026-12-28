/**
 * Note.js — Entité Note (Classe ES6)
 * Relation : Note → Étudiant + Cours
 */

class Note {
    constructor(data = {}) {
        this.id          = data.id          || Utils.generateId('NOT');
        this.etudiantId  = data.etudiantId  || '';
        this.coursId     = data.coursId     || '';
        this.note        = data.note        ?? '';
        this.type        = data.type        || 'Examen';
        this.date        = data.date        || new Date().toISOString().slice(0, 10);
        this.coefficient = data.coefficient ?? 1;
    }

    /** Nom complet de l'étudiant lié */
    get etudiantName() {
        const list = storage.get('etudiants', []) || [];
        const e = list.find(x => x.id === this.etudiantId);
        return e ? `${e.prenom} ${e.nom}` : 'Étudiant inconnu';
    }

    /** Intitulé du cours lié */
    get coursName() {
        const list = storage.get('cours', []) || [];
        const c = list.find(x => x.id === this.coursId);
        return c ? `${c.code} — ${c.intitule}` : 'Cours inconnu';
    }

    /** Couleur CSS selon la note */
    get color() {
        const n = Number(this.note);
        if (n >= 16) return '#16a34a';
        if (n >= 12) return '#0ea5e9';
        if (n >= 10) return '#f59e0b';
        return '#dc2626';
    }

    /** Mention textuelle */
    get mention() {
        const n = Number(this.note);
        if (n >= 16) return 'Très bien';
        if (n >= 14) return 'Bien';
        if (n >= 12) return 'Assez bien';
        if (n >= 10) return 'Passable';
        return 'Insuffisant';
    }

    validate() {
        const errors = {};

        if (!this.etudiantId)
            errors.etudiantId = 'Étudiant obligatoire';

        if (!this.coursId)
            errors.coursId = 'Cours obligatoire';

        if (this.note === '' || isNaN(Number(this.note)))
            errors.note = 'Note obligatoire';
        else if (Number(this.note) < 0 || Number(this.note) > 20)
            errors.note = 'La note doit être entre 0 et 20';

        if (!this.type)
            errors.type = 'Type obligatoire';

        if (!this.date)
            errors.date = 'Date obligatoire';

        if (!this.coefficient || Number(this.coefficient) < 1)
            errors.coefficient = 'Coefficient ≥ 1';

        return errors;
    }

    isValid() {
        return Object.keys(this.validate()).length === 0;
    }

    toJSON() {
        return {
            id: this.id,
            etudiantId: this.etudiantId,
            coursId: this.coursId,
            note: Number(this.note),
            type: this.type,
            date: this.date,
            coefficient: Number(this.coefficient)
        };
    }

    static fromJSON(json) {
        return new Note(json);
    }
}