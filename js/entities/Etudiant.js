class Etudiant {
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
    get fullName() { return `${this.prenom} ${this.nom}`.trim(); }
    get classeName() {
        const list = storage.get('classes', []) || [];
        const c = list.find(x => x.id === this.classeId);
        return c ? c.nom : 'Non assignée';
    }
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
    toJSON() {
        return { id: this.id, nom: this.nom, prenom: this.prenom, email: this.email, dateNaissance: this.dateNaissance, genre: this.genre, telephone: this.telephone, adresse: this.adresse, classeId: this.classeId, statut: this.statut, dateInscription: this.dateInscription };
    }
    static fromJSON(json) { return new Etudiant(json); }
}