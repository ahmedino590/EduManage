class Inscription {
    constructor(data = {}) {
        this.id              = data.id              || Utils.generateId('INS');
        this.etudiantId      = data.etudiantId      || '';
        this.classeId        = data.classeId        || '';
        this.anneeAcademique = data.anneeAcademique || '2025-2026';
        this.frais           = data.frais           ?? 0;
        this.statut          = data.statut          || 'En attente';
        this.dateInscription = data.dateInscription || new Date().toISOString().slice(0, 10);
    }
    get etudiantName() {
        const list = storage.get('etudiants', []) || [];
        const e = list.find(x => x.id === this.etudiantId);
        return e ? `${e.prenom} ${e.nom}` : 'Étudiant inconnu';
    }
    get classeName() {
        const list = storage.get('classes', []) || [];
        const c = list.find(x => x.id === this.classeId);
        return c ? c.nom : 'Non assignée';
    }
    get fraisFormatted() { return Utils.formatMoney(Number(this.frais)); }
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
    toJSON() { return { id: this.id, etudiantId: this.etudiantId, classeId: this.classeId, anneeAcademique: this.anneeAcademique, frais: Number(this.frais), statut: this.statut, dateInscription: this.dateInscription }; }
    static fromJSON(json) { return new Inscription(json); }
}