class Classe {
    constructor(data = {}) {
        this.id       = data.id       || Utils.generateId('CLS');
        this.nom      = data.nom      || '';
        this.niveau   = data.niveau   || '';
        this.filiere  = data.filiere  || '';
        this.capacite = data.capacite ?? 30;
    }
    validate() {
        const e = {};
        if (!this.nom.trim() || this.nom.trim().length < 2) e.nom = 'Nom obligatoire';
        if (!this.niveau) e.niveau = 'Niveau obligatoire';
        if (!this.filiere) e.filiere = 'Filière obligatoire';
        if (!this.capacite || Number(this.capacite) < 1 || Number(this.capacite) > 100) e.capacite = '1 à 100';
        return e;
    }
    toJSON() { return { id: this.id, nom: this.nom, niveau: this.niveau, filiere: this.filiere, capacite: Number(this.capacite) }; }
    static fromJSON(json) { return new Classe(json); }
}