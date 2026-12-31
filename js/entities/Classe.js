// js/entities/Classe.js — Modèle qui représente une classe : ses propriétés et sa conversion pour l’enregistrement.
// Classe du modèle « Classe ».
class Classe {
    // Initialise l’objet avec les valeurs reçues ou par défaut.
    constructor(data = {}) {
        this.id       = data.id       || Utils.generateId('CLS');
        this.nom      = data.nom      || '';
        this.niveau   = data.niveau   || '';
        this.filiere  = data.filiere  || '';
        this.capacite = data.capacite ?? 30;
    }
    // Retourne les erreurs de saisie.
    validate() {
        const e = {};
        if (!this.nom.trim() || this.nom.trim().length < 2) e.nom = 'Nom obligatoire';
        if (!this.niveau) e.niveau = 'Niveau obligatoire';
        if (!this.filiere) e.filiere = 'Filière obligatoire';
        if (!this.capacite || Number(this.capacite) < 1 || Number(this.capacite) > 100) e.capacite = '1 à 100';
        return e;
    }
    // Convertit l’objet en données simples à enregistrer.
    toJSON() { return { id: this.id, nom: this.nom, niveau: this.niveau, filiere: this.filiere, capacite: Number(this.capacite) }; }
    // Recrée un objet à partir des données.
    static fromJSON(json) { return new Classe(json); }
}