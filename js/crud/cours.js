// js/crud/cours.js — Page « cours » : liste, recherche, filtres, tri, pagination, ajout, modification, suppression et export CSV.
// État de la page : données, filtres, tri et pagination.
// Variables globales (let = modifiable) partagées par toutes les fonctions de la page :
// la liste des objets, la page courante, le nombre de lignes par page, la colonne et le sens du tri.
let coursData = [], currentPage = 1, perPage = 10, sortField = 'code', sortOrder = 'asc';
// Texte recherché, valeurs des filtres, id à supprimer et fenêtre modale Bootstrap du formulaire.
let searchTerm = '', filterSemestre = 'all', filterClasse = 'all', deleteTargetId = null, formModal = null;

// Point d’entrée : exécuté quand la page est chargée.
// DOMContentLoaded : on attend que tout le HTML soit chargé avant de chercher les éléments de la page.
// La fonction est « async » pour pouvoir écrire « await i18n.ready » (attendre le chargement des traductions).
// Les données brutes du localStorage sont transformées en objets de la classe du modèle avec map(... => new ...).
document.addEventListener('DOMContentLoaded', async () => {
    await i18n.ready;
    coursData = (storage.get('cours', []) || []).map(c => new Cours(c));
    populateFilterClasse();
    initFilters(); initSearch(); initPagination(); initForm(); initDeleteModal(); initExportCSV(); handleQueryParams(); render();
});

// Enregistre la liste des cours.
// map(x => x.toJSON()) donne des objets simples ; storage.set fait JSON.stringify puis localStorage.setItem.
function saveCours() { storage.set('cours', coursData.map(c => c.toJSON())); }

// Remplit le filtre des classes.
// Les <option> sont construites à partir des classes enregistrées (map + join) ; « all » = aucun filtre.
function populateFilterClasse() {
    const s = document.getElementById('filterClasse'); if (!s) return;
    const list = storage.get('classes', []) || [];
    s.innerHTML = '<option value="all">Toutes les classes</option>' +
        list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.nom)}</option>`).join('');
}

// Ouvre le formulaire si l’URL contient ?add=1 ou ?edit=ID.
// URLSearchParams lit la partie « ?... » de l'adresse : la page Détails l'utilise pour ouvrir le formulaire d'édition.
function handleQueryParams() {
    if (!Utils.isAdmin()) return;
    const p = new URLSearchParams(location.search);
    if (p.get('add') === '1') openFormModal(null);
    const id = p.get('edit'); if (id) { const c = coursData.find(x => x.id === id); if (c) openFormModal(c); }
}

// Relie les filtres et le bouton de réinitialisation.
// addEventListener('change') : à chaque changement on mémorise la valeur, on revient à la page 1 et on redessine.
// Le bouton Réinitialiser remet tous les filtres sur « all » et vide la recherche.
function initFilters() {
    document.getElementById('filterSemestre')?.addEventListener('change', e => { filterSemestre = e.target.value; currentPage = 1; render(); });
    document.getElementById('filterClasse')?.addEventListener('change', e => { filterClasse = e.target.value; currentPage = 1; render(); });
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        filterSemestre = 'all'; filterClasse = 'all'; searchTerm = '';
        const s = document.getElementById('searchInput'); if (s) s.value = '';
        document.getElementById('filterSemestre').value = 'all';
        document.getElementById('filterClasse').value = 'all';
        currentPage = 1; render();
    });
}

// Recherche avec un délai de 300 ms après la frappe.
// Recherche en temps réel avec debouncing : render() n'est appelé que 300 ms après la dernière touche tapée.
// trim() enlève les espaces autour, toLowerCase() rend la recherche insensible aux majuscules.
function initSearch() {
    const i = document.getElementById('searchInput'); if (!i) return;
    i.addEventListener('input', Utils.debounce(e => { searchTerm = e.target.value.trim().toLowerCase(); currentPage = 1; render(); }, 300));
}

// Gère le nombre de lignes par page.
// Number() convertit la valeur texte du <select> (« 10 », « 25 », « 50 ») en nombre.
function initPagination() {
    const s = document.getElementById('perPageSelect'); if (!s) return;
    s.addEventListener('change', e => { perPage = Number(e.target.value); currentPage = 1; render(); });
}

// Retourne la liste filtrée et triée.
// filter() garde seulement les éléments qui respectent TOUS les critères (filtres ET recherche).
// sort() compare deux éléments a et b : -1 = a avant b, 1 = a après b, 0 = égalité ; sortOrder choisit le sens.
// « ?? '' » remplace une valeur null/undefined par une chaîne vide pour pouvoir comparer sans erreur.
function getFiltered() {
    let base = coursData;

    // ==== FILTRE PAR RÔLE ====
    if (Utils.isStudent()) {
        const etuId = Utils.getEtudiantId();
        const etu = (storage.get('etudiants', []) || []).find(e => e.id === etuId);
        const maClasseId = etu ? etu.classeId : null;
        base = coursData.filter(c => c.classeId === maClasseId);
    }

    if (Utils.isTeacher()) {
        const ensId = Utils.getEnseignantId();
        base = coursData.filter(c => c.enseignantId === ensId);
    }

    // ==== FILTRES + RECHERCHE ====
    let list = base.filter(c => {
        const sem = filterSemestre === 'all' || c.semestre === filterSemestre;
        const cl = filterClasse === 'all' || c.classeId === filterClasse;
        const q = !searchTerm || c.code.toLowerCase().includes(searchTerm) || c.intitule.toLowerCase().includes(searchTerm) || c.id.toLowerCase().includes(searchTerm);
        return sem && cl && q;
    });

    list.sort((a, b) => {
        let va = a[sortField] ?? '', vb = b[sortField] ?? '';
        if (typeof va === 'string') va = va.toLowerCase(); if (typeof vb === 'string') vb = vb.toLowerCase();
        return va < vb ? (sortOrder === 'asc' ? -1 : 1) : va > vb ? (sortOrder === 'asc' ? 1 : -1) : 0;
    });
    return list;
}

// Actualise le tableau, la pagination et le compteur.
// Pagination : tp = nombre de pages (Math.ceil arrondit au-dessus, Math.max garantit au moins 1 page),
// puis slice(début, fin) découpe la liste pour n'afficher que les lignes de la page courante.
function render() {
    const f = getFiltered(), total = f.length, tp = Math.max(1, Math.ceil(total / perPage));
    if (currentPage > tp) currentPage = tp;
    const st = (currentPage - 1) * perPage;
    renderTable(f.slice(st, st + perPage)); renderPagination(total, tp); renderCount(total);
}

// Construit les lignes du tableau HTML.
// map() transforme chaque objet en une ligne <tr> (template literal `...${...}`), join('') les assemble,
// puis innerHTML les insère dans le <tbody>. Utils.escapeHtml protège contre l'injection de HTML (XSS).
// Les boutons Voir / Modifier / Supprimer appellent des fonctions globales avec l'id de la ligne.
function renderTable(items) {
    const tb = document.getElementById('tableBody'); if (!tb) return;
    if (!items.length) { tb.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-muted">Aucun cours trouvé</td></tr>`; return; }
    const isAdmin = Utils.isAdmin();
    const isTeacher = Utils.isTeacher();

    tb.innerHTML = items.map(c => `
        <tr>
            <td><code>${c.id}</code></td>
            <td><span class="badge bg-info text-dark">${Utils.escapeHtml(c.code)}</span></td>
            <td class="fw-semibold">${Utils.escapeHtml(c.intitule)}</td>
            <td>${c.credits}</td><td>${c.coefficient}</td>
            <td>${Utils.escapeHtml(c.enseignantName)}</td>
            <td>${Utils.escapeHtml(c.classeName)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewCours('${c.id}')"><i class="fas fa-eye"></i></button>
                ${(isAdmin || isTeacher) ? `<button class="btn btn-sm btn-outline-warning me-1" onclick="editCours('${c.id}')"><i class="fas fa-pen"></i></button>` : ''}
                ${isAdmin ? `<button class="btn btn-sm btn-outline-danger" onclick="askDelete('${c.id}')"><i class="fas fa-trash"></i></button>` : ''}
            </td>
        </tr>`).join('');
}

// Construit les boutons de pages.
// On affiche la première page, la dernière et les voisines de la page courante ; « … » remplace les autres.
// « return false » dans onclick empêche le lien « # » de faire remonter la page.
function renderPagination(total, tp) {
    const i = document.getElementById('paginationInfo'), c = document.getElementById('paginationControls');
    if (i) i.textContent = `${total} cours — Page ${currentPage}/${tp}`; if (!c) return;
    let h = `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage - 1});return false;">«</a></li>`;
    for (let k = 1; k <= tp; k++) {
        if (k === 1 || k === tp || Math.abs(k - currentPage) <= 1) h += `<li class="page-item ${k === currentPage ? 'active' : ''}"><a class="page-link" href="#" onclick="goToPage(${k});return false;">${k}</a></li>`;
        else if (Math.abs(k - currentPage) === 2) h += `<li class="page-item disabled"><span class="page-link">…</span></li>`;
    }
    h += `<li class="page-item ${currentPage === tp ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage + 1});return false;">»</a></li>`;
    c.innerHTML = h;
}

// Affiche le nombre total de résultats.
// textContent écrit du texte brut (plus sûr que innerHTML pour une simple valeur).
function renderCount(t) { const e = document.getElementById('totalCount'); if (e) e.textContent = t; }
// Change de page si le numéro est valide.
// On vérifie que le numéro est entre 1 et le nombre total de pages avant de changer de page.
function goToPage(p) { const tp = Math.max(1, Math.ceil(getFiltered().length / perPage)); if (p < 1 || p > tp) return; currentPage = p; render(); }
// Trie par colonne ; un second clic inverse l’ordre.
// Appelée par onclick sur les <th> : même colonne → on inverse asc/desc ; nouvelle colonne → tri ascendant.
function sortBy(f) { if (sortField === f) sortOrder = sortOrder === 'asc' ? 'desc' : 'asc'; else { sortField = f; sortOrder = 'asc'; } render(); }
// Ouvre la page de détails.
// L'id est passé dans l'adresse (?id=...) ; la page Détails le relit avec URLSearchParams.
function viewCours(id) { location.href = `cours-details.html?id=${id}`; }
// Ouvre le formulaire de modification.
// find() renvoie le premier élément dont l'id correspond, ou undefined s'il n'existe pas.
function editCours(id) { if (!Utils.isAdmin() && !Utils.isTeacher()) return; const c = coursData.find(x => x.id === id); if (c) openFormModal(c); }

// Prépare la fenêtre du formulaire et la validation en direct.
// new bootstrap.Modal crée la fenêtre une seule fois ; elle sert ensuite à l'ajout ET à la modification.
// Validation en temps réel : chaque champ écoute 'input' (frappe) et 'change' (sélection) → validateField.
function initForm() {
    const m = document.getElementById('formModal'); if (!m) return; formModal = new bootstrap.Modal(m);
    if (Utils.isAdmin()) {
        document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
        document.getElementById('saveCoursBtn')?.addEventListener('click', saveForm);
    } else {
        const b = document.getElementById('addBtn'); if (b) b.style.display = 'none';
    }
    ['fCode','fIntitule','fCredits','fCoefficient','fEnseignantId','fClasseId','fSemestre','fHeures'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', validateField);
        document.getElementById(id)?.addEventListener('change', validateField);
    });
}

// Ouvre le formulaire vide (ajout) ou rempli (modification).
// Le même formulaire sert à créer et à modifier : champ caché editId vide = création, rempli = modification.
// reset() vide le formulaire, puis les champs sont pré-remplis avec les valeurs de l'objet à modifier.
function openFormModal(c) {
    if (!Utils.isAdmin()) return;
    const t = document.getElementById('formModalTitle'), id = document.getElementById('editId');
    document.getElementById('coursForm').reset(); clearErrors();
    populateEnseignantSelect(); populateClasseSelect();
    if (c) {
        t.innerHTML = 'Modifier cours'; id.value = c.id;
        document.getElementById('fCode').value = c.code; document.getElementById('fIntitule').value = c.intitule;
        document.getElementById('fCredits').value = c.credits; document.getElementById('fCoefficient').value = c.coefficient;
        document.getElementById('fEnseignantId').value = c.enseignantId; document.getElementById('fClasseId').value = c.classeId;
        document.getElementById('fSemestre').value = c.semestre; document.getElementById('fHeures').value = c.heures;
    } else {
        t.innerHTML = 'Nouveau cours'; id.value = '';
    }
    formModal.show();
}

// Remplit la liste des enseignants.
// Reconstruit les <option> du <select> à partir du localStorage pour proposer des choix toujours à jour.
function populateEnseignantSelect() {
    const s = document.getElementById('fEnseignantId'); if (!s) return;
    const list = storage.get('enseignants', []) || [];
    s.innerHTML = '<option value="">-- Enseignant --</option>' + list.map(e => `<option value="${e.id}">${Utils.escapeHtml(e.prenom)} ${Utils.escapeHtml(e.nom)}</option>`).join('');
}

// Remplit la liste des classes.
function populateClasseSelect() {
    const s = document.getElementById('fClasseId'); if (!s) return;
    const list = storage.get('classes', []) || [];
    s.innerHTML = '<option value="">-- Classe --</option>' + list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.nom)}</option>`).join('');
}

// Efface les messages d’erreur du formulaire.
// querySelectorAll + forEach : vide tous les messages et retire les classes Bootstrap is-invalid / is-valid.
function clearErrors() { document.querySelectorAll('.error-message').forEach(e => e.textContent = ''); document.querySelectorAll('.form-control,.form-select').forEach(e => e.classList.remove('is-invalid','is-valid')); }

// Vérifie un champ et affiche son erreur.
// « this » = le champ qui a déclenché l'événement ; l'id du message se déduit de celui du champ (fNom → errNom).
// classList.toggle(classe, condition) ajoute la classe si la condition est vraie, sinon la retire (bordure rouge/verte).
function validateField() {
    const id = this.id, v = this.value.trim(), e = document.getElementById('err' + id.replace('f',''));
    let err = '';
    if (id === 'fCode' && v.length < 3) err = 'Min 3';
    if (id === 'fIntitule' && v.length < 3) err = 'Min 3';
    if (id === 'fCredits' && (Number(v) < 1 || Number(v) > 10)) err = '1-10';
    if (id === 'fCoefficient' && (Number(v) < 1 || Number(v) > 10)) err = '1-10';
    if ((id === 'fEnseignantId' || id === 'fClasseId' || id === 'fSemestre') && !v) err = 'Requis';
    if (id === 'fHeures' && Number(v) < 1) err = 'Min 1';
    if (e) e.textContent = err; this.classList.toggle('is-invalid', !!err); this.classList.toggle('is-valid', !err && v.length > 0); return !err;
}

// Valide le formulaire puis ajoute ou modifie l’élément.
// validateField.call(el) exécute la validation avec this = el : tous les champs sont vérifiés d'un coup.
// Modification : findIndex + spread { ...ancien, ...nouveau } fusionne les anciennes et les nouvelles valeurs.
// Création : push d'un nouvel objet (son id est généré par le constructeur), puis sauvegarde et notification.
function saveForm() {
    if (!Utils.isAdmin()) return;
    const fs = ['fCode','fIntitule','fCredits','fCoefficient','fEnseignantId','fClasseId','fSemestre','fHeures']; let ok = true;
    fs.forEach(id => { const el = document.getElementById(id); if (el && !validateField.call(el)) ok = false; }); if (!ok) return;
    const eid = document.getElementById('editId').value;
    const d = {
        code: document.getElementById('fCode').value.trim(), intitule: document.getElementById('fIntitule').value.trim(),
        credits: Number(document.getElementById('fCredits').value), coefficient: Number(document.getElementById('fCoefficient').value),
        enseignantId: document.getElementById('fEnseignantId').value, classeId: document.getElementById('fClasseId').value,
        semestre: document.getElementById('fSemestre').value, heures: Number(document.getElementById('fHeures').value)
    };
    if (eid) { const i = coursData.findIndex(x => x.id === eid); if (i !== -1) coursData[i] = new Cours({ ...coursData[i], ...d }); }
    else coursData.push(new Cours(d));
    saveCours(); formModal.hide(); render(); showToast(eid ? 'Cours modifié !' : 'Cours créé !', 'success');
}

// Demande confirmation avant de supprimer.
// L'id est mémorisé dans deleteTargetId et la modale Bootstrap de confirmation affiche le nom de l'élément.
// Utils.bloquerSiLie refuse la suppression si l'élément est encore utilisé ailleurs (données liées).
function askDelete(id) { if (Utils.bloquerSiLie('cours', id)) return; if (!Utils.isAdmin()) return; deleteTargetId = id; const c = coursData.find(x => x.id === id); if (!c) return; document.getElementById('deleteName').textContent = c.code + ' — ' + c.intitule; new bootstrap.Modal(document.getElementById('deleteModal')).show(); }

// Supprime l’élément après confirmation.
// Clic sur « Supprimer » dans la modale : filter() garde tout sauf l'élément visé, puis sauvegarde et nouvel affichage.
function initDeleteModal() {
    document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => {
        if (!Utils.isAdmin() || !deleteTargetId) return;
        coursData = coursData.filter(c => c.id !== deleteTargetId);
        saveCours(); bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide(); deleteTargetId = null; render(); showToast('Cours supprimé', 'success');
    });
}

// Télécharge la liste filtrée au format CSV.
// CSV : une ligne d'en-têtes + une ligne par élément ; chaque valeur est entre guillemets (les guillemets internes sont doublés).
// Blob crée le fichier en mémoire ('\ufeff' = BOM pour qu'Excel lise les accents) ; un lien <a> temporaire le télécharge.
function initExportCSV() {
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
        const f = getFiltered(); const h = ['ID','Code','Intitulé','Crédits','Coef','Enseignant','Classe','Semestre'];
        const rows = f.map(c => [c.id, c.code, c.intitule, c.credits, c.coefficient, c.enseignantName, c.classeName, c.semestre]);
        const csv = [h, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
        const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
        const a = document.createElement('a'); a.href = url; a.download = `cours_${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url);
        showToast('CSV téléchargé', 'success');
    });
}

// Affiche une courte notification.
// SweetAlert2 (Swal) affiche une notification « toast » qui disparaît après 2,5 s ; alert() sert de secours.
// t = 'success' est un paramètre par défaut (ES6).
function showToast(m, t = 'success') { if (typeof Swal !== 'undefined') Swal.fire({ toast: true, position: 'top-end', icon: t, title: m, showConfirmButton: false, timer: 2500 }); else alert(m); }