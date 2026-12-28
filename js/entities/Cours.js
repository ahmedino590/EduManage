/**
 * Cours.js — Entité Cours (Classe ES6)
 */

class Cours {
    constructor(data = {}) {
        this.id           = data.id           || Utils.generateId('CRS');
        this.code         = data.code         || '';
        this.intitule     = data.intitule     || '';
        this.credits      = data.credits      || 0;
        this.coefficient  = data.coefficient  || 1;
        this.enseignantId = data.enseignantId || '';
        this.semestre     = data.semestre     || 'S1';
        this.heures       = data.heures       || 0;
    }

    /** Récupère le nom complet de l'enseignant lié */
    get enseignantName() {
        const list = storage.get('enseignants', []) || [];
        const ens = list.find(e => e.id === this.enseignantId);
        return ens ? `${ens.prenom} ${ens.nom}` : 'Non assigné';
    }

    validate() {
        const errors = {};

        if (!this.code.trim() || this.code.trim().length < 3)
            errors.code = 'Code obligatoire (min 3 caractères)';

        if (!this.intitule.trim() || this.intitule.trim().length < 3)
            errors.intitule = 'Intitulé obligatoire (min 3 caractères)';

        if (!this.credits || Number(this.credits) < 1 || Number(this.credits) > 10)
            errors.credits = 'Crédits entre 1 et 10';

        if (!this.coefficient || Number(this.coefficient) < 1 || Number(this.coefficient) > 10)
            errors.coefficient = 'Coefficient entre 1 et 10';

        if (!this.enseignantId)
            errors.enseignantId = 'Enseignant obligatoire';

        if (!this.semestre)
            errors.semestre = 'Semestre obligatoire';

        if (!this.heures || Number(this.heures) < 1)
            errors.heures = 'Heures obligatoires';

        return errors;
    }

    isValid() {
        return Object.keys(this.validate()).length === 0;
    }

    toJSON() {
        return {
            id: this.id,
            code: this.code,
            intitule: this.intitule,
            credits: Number(this.credits),
            coefficient: Number(this.coefficient),
            enseignantId: this.enseignantId,
            semestre: this.semestre,
            heures: Number(this.heures)
        };
    }

    static fromJSON(json) {
        return new Cours(json);
    }
}