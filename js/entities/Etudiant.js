// js/entities/Etudiant.js — Modèle qui représente un étudiant : ses propriétés et sa conversion pour l’enregistrement.
// Classe du modèle « Etudiant ».
// Classe ES6 (POO) : chaque objet regroupe les données d'un élément et les méthodes qui les concernent.
class Etudiant {
    // Initialise l’objet avec les valeurs reçues ou par défaut.
    // data = {} est un paramètre par défaut. « || » donne une valeur par défaut si le champ est vide,
    // « ?? » ne la donne que si le champ est null/undefined (une valeur 0 est donc conservée).
    constructor(data = {}) {
        this.id            = data.id            || Utils.generateId('ETU');
        this.nom           = data.nom           || '';
        this.prenom        = data.prenom        || '';
        this.email         = data.email         || '';
        this.dateNaissance = data.dateNaissance || '';
        this.genre         = data.genre         || 'M';
        this.telephone     = data.telephone     || '';
        this.adresse       = data.adresse       || '';
        this.classeId      = data.classeId      || '';
        this.statut        = data.statut        || 'Actif';
        this.dateInscription = data.dateInscription || new Date().toISOString().slice(0, 10);
    }
    // Prénom et nom réunis.
    // « get » = propriété calculée : on l'utilise sans parenthèses (ex. objet.fullName). find() cherche l'élément lié.
    get fullName() { return `${this.prenom} ${this.nom}`.trim(); }
    // Nom de la classe liée.
    get classeName() {
        const list = storage.get('classes', []) || [];
        const c = list.find(x => x.id === this.classeId);
        return c ? c.nom : 'Non assignée';
    }
    // Retourne les erreurs de saisie.
    // Renvoie un objet { champ: message } ; un objet vide signifie que toutes les données sont valides.
    validate() {
        const e = {};
        if (!this.nom.trim() || this.nom.trim().length < 2) e.nom = 'Nom obligatoire';
        if (!this.prenom.trim() || this.prenom.trim().length < 2) e.prenom = 'Prénom obligatoire';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) e.email = 'Email invalide';
        if (!/^[0-9]{10}$/.test(this.telephone)) e.telephone = '10 chiffres requis';
        if (!this.dateNaissance) e.dateNaissance = 'Date obligatoire';
        if (!this.classeId) e.classeId = 'Classe obligatoire';
        if (!this.adresse.trim()) e.adresse = 'Adresse obligatoire';
        return e;
    }
    // Convertit l’objet en données simples à enregistrer.
    // Seules les données sont enregistrées dans le localStorage, pas les propriétés calculées (getters).
    toJSON() {
        return { id: this.id, nom: this.nom, prenom: this.prenom, email: this.email, dateNaissance: this.dateNaissance, genre: this.genre, telephone: this.telephone, adresse: this.adresse, classeId: this.classeId, statut: this.statut, dateInscription: this.dateInscription };
    }
    // Recrée un objet à partir des données.
    // « static » : méthode appelée sur la classe elle-même (ex. Note.fromJSON(data)), sans objet existant.
    static fromJSON(json) { return new Etudiant(json); }
}