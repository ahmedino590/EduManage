class Note {
    constructor(data = {}) {
        this.id          = data.id          || Utils.generateId('NOT');
        this.etudiantId  = data.etudiantId  || '';
        this.coursId     = data.coursId     || '';
        this.note        = data.note        ?? '';
        this.type        = data.type        || 'Examen';
        this.date        = data.date        || new Date().toISOString().slice(0, 10);
        this.coefficient = data.coefficient ?? 1;
    }
    get etudiantName() {
        const list = storage.get('etudiants', []) || [];
        const e = list.find(x => x.id === this.etudiantId);
        return e ? `${e.prenom} ${e.nom}` : 'Étudiant inconnu';
    }
    get coursName() {
        const list = storage.get('cours', []) || [];
        const c = list.find(x => x.id === this.coursId);
        return c ? `${c.code} — ${c.intitule}` : 'Cours inconnu';
    }
    get color() {
        const n = Number(this.note);
        if (n >= 16) return '#16a34a';
        if (n >= 12) return '#0ea5e9';
        if (n >= 10) return '#f59e0b';
        return '#dc2626';
    }
    get mention() {
        const n = Number(this.note);
        if (n >= 16) return 'Très bien';
        if (n >= 14) return 'Bien';
        if (n >= 12) return 'Assez bien';
        if (n >= 10) return 'Passable';
        return 'Insuffisant';
    }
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
    toJSON() { return { id: this.id, etudiantId: this.etudiantId, coursId: this.coursId, note: Number(this.note), type: this.type, date: this.date, coefficient: Number(this.coefficient) }; }
    static fromJSON(json) { return new Note(json); }
}