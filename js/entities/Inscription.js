// js/entities/Inscription.js — Modèle qui représente une inscription : ses propriétés et sa conversion pour l’enregistrement.
// Classe du modèle « Inscription ».
// Classe ES6 (POO) : chaque objet regroupe les données d'un élément et les méthodes qui les concernent.
class Inscription {
    // Initialise l’objet avec les valeurs reçues ou par défaut.
    // data = {} est un paramètre par défaut. « || » donne une valeur par défaut si le champ est vide,
    // « ?? » ne la donne que si le champ est null/undefined (une valeur 0 est donc conservée).
    constructor(data = {}) {
        this.id              = data.id              || Utils.generateId('INS');
        this.etudiantId      = data.etudiantId      || '';
        this.classeId        = data.classeId        || '';
        this.anneeAcademique = data.anneeAcademique || '2025-2026';
        this.frais           = data.frais           ?? 0;
        this.statut          = data.statut          || 'En attente';
        this.dateInscription = data.dateInscription || new Date().toISOString().slice(0, 10);
    }
    // Nom de l’étudiant lié.
    // « get » = propriété calculée : on l'utilise sans parenthèses (ex. objet.fullName). find() cherche l'élément lié.
    get etudiantName() {
        const list = storage.get('etudiants', []) || [];
        const e = list.find(x => x.id === this.etudiantId);
        return e ? `${e.prenom} ${e.nom}` : 'Étudiant inconnu';
    }
    // Nom de la classe liée.
    get classeName() {
        const list = storage.get('classes', []) || [];
        const c = list.find(x => x.id === this.classeId);
        return c ? c.nom : 'Non assignée';
    }
    // Filière de la classe liée.
    get filiere() {
        const list = storage.get('classes', []) || [];
        const c = list.find(x => x.id === this.classeId);
        return c ? c.filiere : 'Non assignée';
    }
    // Frais affichés en DH.
    get fraisFormatted() { return Utils.formatMoney(Number(this.frais)); }
    // Retourne les erreurs de saisie.
    // Renvoie un objet { champ: message } ; un objet vide signifie que toutes les données sont valides.
    validate() {
        const e = {};
        if (!this.etudiantId) e.etudiantId = 'Étudiant obligatoire';
        if (!this.classeId) e.classeId = 'Classe obligatoire';
        if (!this.anneeAcademique) e.anneeAcademique = 'Année obligatoire';
        if (this.frais === '' || isNaN(Number(this.frais)) || Number(this.frais) < 0) e.frais = 'Montant invalide';
        if (!this.statut) e.statut = 'Statut obligatoire';
        if (!this.dateInscription) e.dateInscription = 'Date obligatoire';
        return e;
    }
    // Convertit l’objet en données simples à enregistrer.
    // Seules les données sont enregistrées dans le localStorage, pas les propriétés calculées (getters).
    toJSON() { return { id: this.id, etudiantId: this.etudiantId, classeId: this.classeId, anneeAcademique: this.anneeAcademique, frais: Number(this.frais), statut: this.statut, dateInscription: this.dateInscription }; }
    // Recrée un objet à partir des données.
    // « static » : méthode appelée sur la classe elle-même (ex. Note.fromJSON(data)), sans objet existant.
    static fromJSON(json) { return new Inscription(json); }
}