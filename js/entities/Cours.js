class Cours {
    constructor(data = {}) {
        this.id           = data.id           || Utils.generateId('CRS');
        this.code         = data.code         || '';
        this.intitule     = data.intitule     || '';
        this.credits      = data.credits      || 0;
        this.coefficient  = data.coefficient  || 1;
        this.enseignantId = data.enseignantId || '';
        this.classeId     = data.classeId     || '';
        this.semestre     = data.semestre     || 'S1';
        this.heures       = data.heures       || 0;
    }
    get enseignantName() {
        const list = storage.get('enseignants', []) || [];
        const e = list.find(x => x.id === this.enseignantId);
        return e ? `${e.prenom} ${e.nom}` : 'Non assigné';
    }
    get classeName() {
        const list = storage.get('classes', []) || [];
        const c = list.find(x => x.id === this.classeId);
        return c ? c.nom : 'Non assignée';
    }
    validate() {
        const e = {};
        if (!this.code.trim() || this.code.trim().length < 3) e.code = 'Code obligatoire';
        if (!this.intitule.trim() || this.intitule.trim().length < 3) e.intitule = 'Intitulé obligatoire';
        if (!this.credits || Number(this.credits) < 1 || Number(this.credits) > 10) e.credits = '1 à 10';
        if (!this.coefficient || Number(this.coefficient) < 1 || Number(this.coefficient) > 10) e.coefficient = '1 à 10';
        if (!this.enseignantId) e.enseignantId = 'Enseignant obligatoire';
        if (!this.classeId) e.classeId = 'Classe obligatoire';
        if (!this.semestre) e.semestre = 'Semestre obligatoire';
        if (!this.heures || Number(this.heures) < 1) e.heures = 'Heures obligatoires';
        return e;
    }
    toJSON() {
        return { id: this.id, code: this.code, intitule: this.intitule, credits: Number(this.credits), coefficient: Number(this.coefficient), enseignantId: this.enseignantId, classeId: this.classeId, semestre: this.semestre, heures: Number(this.heures) };
    }
    static fromJSON(json) { return new Cours(json); }
}