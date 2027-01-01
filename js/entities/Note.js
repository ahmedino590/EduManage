// js/entities/Note.js — Modèle qui représente une note : ses propriétés et sa conversion pour l’enregistrement.
// Classe du modèle « Note ».
// Classe ES6 (POO) : chaque objet regroupe les données d'un élément et les méthodes qui les concernent.
class Note {
    // Initialise l’objet avec les valeurs reçues ou par défaut.
    // data = {} est un paramètre par défaut. « || » donne une valeur par défaut si le champ est vide,
    // « ?? » ne la donne que si le champ est null/undefined (une valeur 0 est donc conservée).
    constructor(data = {}) {
        this.id          = data.id          || Utils.generateId('NOT');
        this.etudiantId  = data.etudiantId  || '';
        this.coursId     = data.coursId     || '';
        this.note        = data.note        ?? '';
        this.type        = data.type        || 'Examen';
        this.date        = data.date        || new Date().toISOString().slice(0, 10);
        this.coefficient = data.coefficient ?? 1;
    }
    // Nom de l’étudiant lié.
    // « get » = propriété calculée : on l'utilise sans parenthèses (ex. objet.fullName). find() cherche l'élément lié.
    get etudiantName() {
        const list = storage.get('etudiants', []) || [];
        const e = list.find(x => x.id === this.etudiantId);
        return e ? `${e.prenom} ${e.nom}` : 'Étudiant inconnu';
    }
    // Code et titre du cours lié.
    get coursName() {
        const list = storage.get('cours', []) || [];
        const c = list.find(x => x.id === this.coursId);
        return c ? `${c.code} — ${c.intitule}` : 'Cours inconnu';
    }
    // Couleur selon la note.
    get color() {
        const n = Number(this.note);
        if (n >= 16) return '#16a34a';
        if (n >= 12) return '#0ea5e9';
        if (n >= 10) return '#f59e0b';
        return '#dc2626';
    }
    // Mention selon la note.
    get mention() {
        const n = Number(this.note);
        if (n >= 16) return 'Très bien';
        if (n >= 14) return 'Bien';
        if (n >= 12) return 'Assez bien';
        if (n >= 10) return 'Passable';
        return 'Insuffisant';
    }
    // Retourne les erreurs de saisie.
    // Renvoie un objet { champ: message } ; un objet vide signifie que toutes les données sont valides.
    validate() {
        const e = {};
        if (!this.etudiantId) e.etudiantId = 'Étudiant obligatoire';
        if (!this.coursId) e.coursId = 'Cours obligatoire';
        if (this.note === '' || isNaN(Number(this.note))) e.note = 'Note obligatoire';
        else if (Number(this.note) < 0 || Number(this.note) > 20) e.note = '0 à 20';
        if (!this.type) e.type = 'Type obligatoire';
        if (!this.date) e.date = 'Date obligatoire';
        if (!this.coefficient || Number(this.coefficient) < 1) e.coefficient = 'Min 1';
        return e;
    }
    // Convertit l’objet en données simples à enregistrer.
    // Seules les données sont enregistrées dans le localStorage, pas les propriétés calculées (getters).
    toJSON() { return { id: this.id, etudiantId: this.etudiantId, coursId: this.coursId, note: Number(this.note), type: this.type, date: this.date, coefficient: Number(this.coefficient) }; }
    // Recrée un objet à partir des données.
    // « static » : méthode appelée sur la classe elle-même (ex. Note.fromJSON(data)), sans objet existant.
    static fromJSON(json) { return new Note(json); }
}