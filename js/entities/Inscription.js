/**
 * Inscription.js — Entité Inscription (Classe ES6)
 * Relation : Inscription → Étudiant
 */

class Inscription {
    constructor(data = {}) {
        this.id              = data.id              || Utils.generateId('INS');
        this.etudiantId      = data.etudiantId      || '';
        this.filiere         = data.filiere         || '';
        this.anneeAcademique = data.anneeAcademique || '2025-2026';
        this.frais           = data.frais           ?? 0;
        this.statut          = data.statut          || 'En attente';
        this.dateInscription = data.dateInscription || new Date().toISOString().slice(0, 10);
    }

    /** Nom complet de l'étudiant lié */
    get etudiantName() {
        const list = storage.get('etudiants', []) || [];
        const e = list.find(x => x.id === this.etudiantId);
        return e ? `${e.prenom} ${e.nom}` : 'Étudiant inconnu';
    }

    get fraisFormatted() {
        return Utils.formatMoney(Number(this.frais));
    }

    validate() {
        const errors = {};

        if (!this.etudiantId)
            errors.etudiantId = 'Étudiant obligatoire';

        if (!this.filiere)
            errors.filiere = 'Filière obligatoire';

        if (!this.anneeAcademique)
            errors.anneeAcademique = 'Année académique obligatoire';

        if (this.frais === '' || isNaN(Number(this.frais)) || Number(this.frais) < 0)
            errors.frais = 'Frais invalides (≥ 0)';

        if (!this.statut)
            errors.statut = 'Statut obligatoire';

        if (!this.dateInscription)
            errors.dateInscription = 'Date obligatoire';

        return errors;
    }

    isValid() {
        return Object.keys(this.validate()).length === 0;
    }

    toJSON() {
        return {
            id: this.id,
            etudiantId: this.etudiantId,
            filiere: this.filiere,
            anneeAcademique: this.anneeAcademique,
            frais: Number(this.frais),
            statut: this.statut,
            dateInscription: this.dateInscription
        };
    }

    static fromJSON(json) {
        return new Inscription(json);
    }
}""