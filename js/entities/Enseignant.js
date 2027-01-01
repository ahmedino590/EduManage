// js/entities/Enseignant.js — Modèle qui représente un enseignant : ses propriétés et sa conversion pour l’enregistrement.
// Classe du modèle « Enseignant ».
// Classe ES6 (POO) : chaque objet regroupe les données d'un élément et les méthodes qui les concernent.
class Enseignant {
    // Initialise l’objet avec les valeurs reçues ou par défaut.
    // data = {} est un paramètre par défaut. « || » donne une valeur par défaut si le champ est vide,
    // « ?? » ne la donne que si le champ est null/undefined (une valeur 0 est donc conservée).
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
    // Prénom et nom réunis.
    // « get » = propriété calculée : on l'utilise sans parenthèses (ex. objet.fullName). find() cherche l'élément lié.
    get fullName() { return `${this.prenom} ${this.nom}`.trim(); }
    // Retourne les erreurs de saisie.
    // Renvoie un objet { champ: message } ; un objet vide signifie que toutes les données sont valides.
    validate() {
        const e = {};
        if (!this.nom.trim() || this.nom.trim().length < 2) e.nom = 'Nom obligatoire';
        if (!this.prenom.trim() || this.prenom.trim().length < 2) e.prenom = 'Prénom obligatoire';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) e.email = 'Email invalide';
        if (!/^[0-9]{10}$/.test(this.telephone)) e.telephone = '10 chiffres requis';
        if (!this.specialite) e.specialite = 'Spécialité obligatoire';
        if (!this.grade) e.grade = 'Grade obligatoire';
        if (!this.dateEmbauche) e.dateEmbauche = 'Date obligatoire';
        return e;
    }
    // Convertit l’objet en données simples à enregistrer.
    // Seules les données sont enregistrées dans le localStorage, pas les propriétés calculées (getters).
    toJSON() { return { id: this.id, nom: this.nom, prenom: this.prenom, email: this.email, telephone: this.telephone, specialite: this.specialite, grade: this.grade, dateEmbauche: this.dateEmbauche, statut: this.statut }; }
    // Recrée un objet à partir des données.
    // « static » : méthode appelée sur la classe elle-même (ex. Note.fromJSON(data)), sans objet existant.
    static fromJSON(json) { return new Enseignant(json); }
}