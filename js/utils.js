// js/utils.js — Fonctions réutilisables : formats, identifiants, rôles et contrôles.
// Objet littéral qui regroupe des fonctions utilitaires : on les appelle avec Utils.nomDeLaFonction(...).
const Utils = {
    // Formate une date.
    formatDate(iso, locale = 'fr-FR') {
        if (!iso) return '-';
        // toLocaleDateString affiche la date au format local (jj/mm/aaaa pour fr-FR).
        try { return new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }); }
        catch { return '-'; }
    },
    // Formate un nombre.
    formatNumber(n) { return new Intl.NumberFormat('fr-FR').format(n ?? 0); },
    // Formate un montant en DH.
    formatMoney(n) { return `${Utils.formatNumber(n)} DH`; },
    // Retarde une fonction tant que les appels continuent.
    debounce(fn, delay = 300) {
        // Fermeture (closure) : timer reste mémorisé entre les appels. Chaque appel annule le minuteur précédent
        // (clearTimeout) et en relance un : fn ne s'exécute que si l'utilisateur arrête de taper pendant « delay » ms.
        let timer;
        return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn.apply(this, args), delay); };
    },
    // Génère un identifiant avec préfixe.
    generateId(prefix = 'ID') {
        // Id = préfixe + 4 derniers chiffres de l'heure (Date.now) + 3 chiffres aléatoires, ex. ETU4821037.
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `${prefix}${Date.now().toString().slice(-4)}${random}`;
    },
    // Retourne les initiales d’un nom.
    initials(name = '') {
        // split découpe en mots, filter(Boolean) retire les vides, slice(0, 2) garde 2 mots, map prend la 1re lettre.
        return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
    },
    // Neutralise le HTML saisi (protection XSS).
    escapeHtml(str = '') {
        // Astuce : textContent écrit le texte brut, innerHTML le relit avec < > & transformés en entités HTML.
        const div = document.createElement('div'); div.textContent = str; return div.innerHTML;
    },
    // Couleur selon la note.
    noteColor(note) {
        if (note >= 16) return '#16a34a';
        if (note >= 12) return '#0ea5e9';
        if (note >= 10) return '#f59e0b';
        return '#dc2626';
    }
};

/* ============ RÔLES ============ */
// Fonctions fléchées ajoutées à l'objet Utils ; « ?. » évite une erreur quand personne n'est connecté.
Utils.getRole = () => { try { return auth.getCurrentUser()?.role || null; } catch { return null; } };
// Est-ce un administrateur ?
Utils.isAdmin = () => Utils.getRole() === 'admin';
// Est-ce un enseignant ?
Utils.isTeacher = () => Utils.getRole() === 'teacher';
// Est-ce un étudiant ?
Utils.isStudent = () => Utils.getRole() === 'student';
// Identifiant de l’enseignant connecté.
Utils.getEnseignantId = () => { try { return auth.getCurrentUser()?.enseignantId || null; } catch { return null; } };
// Identifiant de l’étudiant connecté.
Utils.getEtudiantId = () => { try { return auth.getCurrentUser()?.etudiantId || null; } catch { return null; } };

/* ============ NAVIGATION PAR RÔLE ============ */
Utils.applyRoleNavigation = () => {
    const role = Utils.getRole();
    if (role === 'admin') return;

    // Fonction interne : cache les liens du menu dont l'adresse contient l'un des noms de fichiers donnés.
    const hideByHref = (filenames) => {
        document.querySelectorAll('.sidebar-link').forEach(link => {
            const href = link.getAttribute('href') || '';
            if (filenames.some(f => href.includes(f))) {
                link.style.display = 'none';
            }
        });
    };

    if (role === 'teacher') {
        // Prof : masquer Étudiants, Enseignants, Inscriptions
        hideByHref(['etudiants.html', 'enseignants.html', 'inscriptions.html']);
    }

    if (role === 'student') {
        // Étudiant : masquer Étudiants, Enseignants, Classes, Inscriptions
        // Il voit Dashboard + Cours + Notes
        hideByHref(['etudiants.html', 'enseignants.html', 'classes.html', 'inscriptions.html']);
    }
};

/* ============ INTÉGRITÉ DES DONNÉES ============ */
// Empêche de supprimer un élément encore utilisé ailleurs (évite les données orphelines).
// Retourne true (et affiche un message) si la suppression doit être bloquée.
Utils.bloquerSiLie = (type, id) => {
    const liens = {
        etudiants: [['notes', 'etudiantId'], ['inscriptions', 'etudiantId']],
        enseignants: [['cours', 'enseignantId']],
        cours: [['notes', 'coursId']],
        classes: [['etudiants', 'classeId'], ['cours', 'classeId'], ['inscriptions', 'classeId']]
    };
    // filter garde les listes où au moins un élément (some) pointe vers cet id ; map ne garde que le nom de la liste.
    const utilises = (liens[type] || [])
        .filter(([liste, champ]) => (storage.get(liste, []) || []).some(x => x[champ] === id))
        .map(([liste]) => liste);
    if (!utilises.length) return false;
    const message = `Suppression impossible : élément lié à des ${utilises.join(', ')}.`;
    if (typeof Swal !== 'undefined') Swal.fire('Action bloquée', message, 'warning'); else alert(message);
    return true;
};
