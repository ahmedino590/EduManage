/**
 * Etudiant.js — Entité Étudiant (Classe ES6)
 * Bonus POO : classe + méthodes
 */

class Etudiant {
    constructor(data = {}) {
        this.id           = data.id           || Utils.generateId('ETU');
        this.nom          = data.nom          || '';
        this.prenom       = data.prenom       || '';
        this.email        = data.email        || '';
        this.dateNaissance = data.dateNaissance || '';
        this.genre        = data.genre        || 'M';
        this.telephone    = data.telephone    || '';
        this.adresse      = data.adresse      || '';
        this.filiere      = data.filiere      || '';
        this.niveau       = data.niveau       || '';
        this.statut       = data.statut       || 'Actif';
        this.dateInscription = data.dateInscription || new Date().toISOString().slice(0, 10);
    }

    /** Nom complet */
    get fullName() {
        return `${this.prenom} ${this.nom}`.trim();
    }

    /** Âge calculé */
    get age() {
        if (!this.dateNaissance) return '—';
        const birth = new Date(this.dateNaissance);
        const diff = Date.now() - birth.getTime();
        return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
    }

    /** Validation complète — retourne un objet d'erreurs */
    validate() {
        const errors = {};

        if (!this.nom.trim() || this.nom.trim().length < 2)
            errors.nom = 'Le nom doit contenir au moins 2 caractères';

        if (!this.prenom.trim() || this.prenom.trim().length < 2)
            errors.prenom = 'Le prénom doit contenir au moins 2 caractères';

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email))
            errors.email = 'Email invalide';

        if (!this.dateNaissance)
            errors.dateNaissance = 'Date de naissance obligatoire';
        else if (new Date(this.dateNaissance) >= new Date())
            errors.dateNaissance = 'La date doit être dans le passé';

        if (!/^[0-9]{10}$/.test(this.telephone))
            errors.telephone = 'Téléphone : 10 chiffres requis';

        if (!this.filiere)
            errors.filiere = 'Filière obligatoire';

        if (!this.niveau)
            errors.niveau = 'Niveau obligatoire';

        if (!this.adresse.trim())
            errors.adresse = 'Adresse obligatoire';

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
            dateNaissance: this.dateNaissance,
            genre: this.genre,
            telephone: this.telephone,
            adresse: this.adresse,
            filiere: this.filiere,
            niveau: this.niveau,
            statut: this.statut,
            dateInscription: this.dateInscription
        };
    }

    static fromJSON(json) {
        return new Etudiant(json);
    }
}