/**
 * Enseignant.js — Entité Enseignant (Classe ES6)
 */

class Enseignant {
    constructor(data = {}) {
        this.id           = data.id           || Utils.generateId('ENS');
        this.nom          = data.nom          || '';
        this.prenom       = data.prenom       || '';
        this.email        = data.email        || '';
        this.telephone    = data.telephone    || '';
        this.specialite   = data.specialite   || '';
        this.grade        = data.grade        || '';
        this.dateEmbauche = data.dateEmbauche || '';
        this.statut       = data.statut       || 'Actif';
    }

    get fullName() {
        return `${this.prenom} ${this.nom}`.trim();
    }

    get anciennete() {
        if (!this.dateEmbauche) return '—';
        const start = new Date(this.dateEmbauche);
        const years = Math.floor((Date.now() - start.getTime()) / (365.25 * 24 * 3600 * 1000));
        return years + ' an(s)';
    }

    validate() {
        const errors = {};

        if (!this.nom.trim() || this.nom.trim().length < 2)
            errors.nom = 'Le nom doit contenir au moins 2 caractères';

        if (!this.prenom.trim() || this.prenom.trim().length < 2)
            errors.prenom = 'Le prénom doit contenir au moins 2 caractères';

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email))
            errors.email = 'Email invalide';

        if (!/^[0-9]{10}$/.test(this.telephone))
            errors.telephone = 'Téléphone : 10 chiffres requis';

        if (!this.specialite)
            errors.specialite = 'Spécialité obligatoire';

        if (!this.grade)
            errors.grade = 'Grade obligatoire';

        if (!this.dateEmbauche)
            errors.dateEmbauche = 'Date d\'embauche obligatoire';
        else if (new Date(this.dateEmbauche) > new Date())
            errors.dateEmbauche = 'La date doit être dans le passé';

        return errors;
    }

    isValid() {
        return Object.keys(this.validate()).length === 0;
    }

    toJSON() {
        return {
            id: this.id,
            nom: this.nom,
            prenom: this.prenom,
            email: this.email,
            telephone: this.telephone,
            specialite: this.specialite,
            grade: this.grade,
            dateEmbauche: this.dateEmbauche,
            statut: this.statut
        };
    }

    static fromJSON(json) {
        return new Enseignant(json);
    }
}