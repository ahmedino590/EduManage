// js/crud/etudiants.js — Page « etudiants » : liste, recherche, filtres, tri, pagination, ajout, modification, suppression et export CSV.
// État de la page : données, filtres, tri et pagination.
// Variables globales (let = modifiable) partagées par toutes les fonctions de la page :
// la liste des objets, la page courante, le nombre de lignes par page, la colonne et le sens du tri.
let etudiantsData = [], currentPage = 1, perPage = 10, sortField = 'nom', sortOrder = 'asc';
// Texte recherché, valeurs des filtres, id à supprimer et fenêtre modale Bootstrap du formulaire.
let searchTerm = '', filterClasse = 'all', filterStatut = 'all', deleteTargetId = null, formModal = null;

// Point d’entrée : exécuté quand la page est chargée.
// DOMContentLoaded : on attend que tout le HTML soit chargé avant de chercher les éléments de la page.
// La fonction est « async » pour pouvoir écrire « await i18n.ready » (attendre le chargement des traductions).
// Les données brutes du localStorage sont transformées en objets de la classe du modèle avec map(... => new ...).
document.addEventListener('DOMContentLoaded', async () => {
    if (!Utils.isAdmin()) { window.location.href = '../dashboard.html'; return; }
    await i18n.ready;
    etudiantsData = (storage.get('etudiants', []) || []).map(e => new Etudiant(e));
    populateFilterClasse();
    initFilters(); initSearch(); initPagination(); initForm(); initDeleteModal(); initExportCSV(); handleQueryParams(); render();
});

// Enregistre la liste des étudiants.
// map(x => x.toJSON()) donne des objets simples ; storage.set fait JSON.stringify puis localStorage.setItem.
function saveEtudiants() { storage.set('etudiants', etudiantsData.map(e => e.toJSON())); }
// Remplit le filtre des classes.
// Les <option> sont construites à partir des classes enregistrées (map + join) ; « all » = aucun filtre.
function populateFilterClasse() {
    const s = document.getElementById('filterClasse'); if (!s) return;
    const list = storage.get('classes', []) || [];
    s.innerHTML = '<option value="all">Toutes les classes</option>' + list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.nom)}</option>`).join('');
}
// Ouvre le formulaire si l’URL contient ?add=1 ou ?edit=ID.
// URLSearchParams lit la partie « ?... » de l'adresse : la page Détails l'utilise pour ouvrir le formulaire d'édition.
function handleQueryParams() {
    const p = new URLSearchParams(location.search);
    if (p.get('add') === '1') openFormModal(null);
    const id = p.get('edit'); if (id) { const e = etudiantsData.find(x => x.id === id); if (e) openFormModal(e); }
}
// Relie les filtres et le bouton de réinitialisation.
// addEventListener('change') : à chaque changement on mémorise la valeur, on revient à la page 1 et on redessine.
// Le bouton Réinitialiser remet tous les filtres sur « all » et vide la recherche.
function initFilters() {
    document.getElementById('filterClasse')?.addEventListener('change', e => { filterClasse = e.target.value; currentPage = 1; render(); });
    document.getElementById('filterStatut')?.addEventListener('change', e => { filterStatut = e.target.value; currentPage = 1; render(); });
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        filterClasse = 'all'; filterStatut = 'all'; searchTerm = '';
        const s = document.getElementById('searchInput'); if (s) s.value = '';
        document.getElementById('filterClasse').value = 'all';
        document.getElementById('filterStatut').value = 'all';
        currentPage = 1; render();
    });
}
// Recherche avec un délai de 300 ms après la frappe.
// Recherche en temps réel avec debouncing : render() n'est appelé que 300 ms après la dernière touche tapée.
// trim() enlève les espaces autour, toLowerCase() rend la recherche insensible aux majuscules.
function initSearch() { const i = document.getElementById('searchInput'); if (!i) return; i.addEventListener('input', Utils.debounce(e => { searchTerm = e.target.value.trim().toLowerCase(); currentPage = 1; render(); }, 300)); }
// Gère le nombre de lignes par page.
// Number() convertit la valeur texte du <select> (« 10 », « 25 », « 50 ») en nombre.
function initPagination() { const s = document.getElementById('perPageSelect'); if (!s) return; s.addEventListener('change', e => { perPage = Number(e.target.value); currentPage = 1; render(); }); }

// Retourne la liste filtrée et triée.
// filter() garde seulement les éléments qui respectent TOUS les critères (filtres ET recherche).
// sort() compare deux éléments a et b : -1 = a avant b, 1 = a après b, 0 = égalité ; sortOrder choisit le sens.
// « ?? '' » remplace une valeur null/undefined par une chaîne vide pour pouvoir comparer sans erreur.
function getFiltered() {
    let list = etudiantsData.filter(e => {
        const c = filterClasse === 'all' || e.classeId === filterClasse;
        const s = filterStatut === 'all' || e.statut === filterStatut;
        const q = !searchTerm || e.nom.toLowerCase().includes(searchTerm) || e.prenom.toLowerCase().includes(searchTerm) || e.email.toLowerCase().includes(searchTerm) || e.id.toLowerCase().includes(searchTerm);
        return c && s && q;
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
function render() { const f = getFiltered(), total = f.length, tp = Math.max(1, Math.ceil(total / perPage)); if (currentPage > tp) currentPage = tp; const st = (currentPage - 1) * perPage; renderTable(f.slice(st, st + perPage)); renderPagination(total, tp); renderCount(total); }

// Construit les lignes du tableau HTML.
// map() transforme chaque objet en une ligne <tr> (template literal `...${...}`), join('') les assemble,
// puis innerHTML les insère dans le <tbody>. Utils.escapeHtml protège contre l'injection de HTML (XSS).
// Les boutons Voir / Modifier / Supprimer appellent des fonctions globales avec l'id de la ligne.
function renderTable(items) {
    const tb = document.getElementById('tableBody'); if (!tb) return;
    if (!items.length) { tb.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">Aucun étudiant trouvé</td></tr>`; return; }
    tb.innerHTML = items.map(e => `
        <tr>
            <td><code>${e.id}</code></td>
            <td><div class="d-flex align-items-center gap-2"><div class="avatar-sm">${Utils.initials(e.fullName)}</div><div><div class="fw-semibold">${Utils.escapeHtml(e.fullName)}</div><small class="text-muted">${Utils.escapeHtml(e.email)}</small></div></div></td>
            <td>${Utils.escapeHtml(e.classeName)}</td>
            <td>${Utils.escapeHtml(e.telephone)}</td>
            <td><span class="badge ${e.statut === 'Actif' ? 'bg-success' : 'bg-secondary'}">${e.statut}</span></td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewEtudiant('${e.id}')"><i class="fas fa-eye"></i></button>
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editEtudiant('${e.id}')"><i class="fas fa-pen"></i></button>
                <button class="btn btn-sm btn-outline-danger" onclick="askDelete('${e.id}')"><i class="fas fa-trash"></i></button>
            </td>
        </tr>`).join('');
}
// Construit les boutons de pages.
// On affiche la première page, la dernière et les voisines de la page courante ; « … » remplace les autres.
// « return false » dans onclick empêche le lien « # » de faire remonter la page.
function renderPagination(total, tp) { const i = document.getElementById('paginationInfo'), c = document.getElementById('paginationControls'); if (i) i.textContent = `${total} étudiant(s) — Page ${currentPage}/${tp}`; if (!c) return; let h = `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage - 1});return false;">«</a></li>`; for (let k = 1; k <= tp; k++) { if (k === 1 || k === tp || Math.abs(k - currentPage) <= 1) h += `<li class="page-item ${k === currentPage ? 'active' : ''}"><a class="page-link" href="#" onclick="goToPage(${k});return false;">${k}</a></li>`; else if (Math.abs(k - currentPage) === 2) h += `<li class="page-item disabled"><span class="page-link">…</span></li>`; } h += `<li class="page-item ${currentPage === tp ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage + 1});return false;">»</a></li>`; c.innerHTML = h; }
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
function viewEtudiant(id) { location.href = `etudiants-details.html?id=${id}`; }
// Ouvre le formulaire de modification.
// find() renvoie le premier élément dont l'id correspond, ou undefined s'il n'existe pas.
function editEtudiant(id) { const e = etudiantsData.find(x => x.id === id); if (e) openFormModal(e); }

// Prépare la fenêtre du formulaire et la validation en direct.
// new bootstrap.Modal crée la fenêtre une seule fois ; elle sert ensuite à l'ajout ET à la modification.
// Validation en temps réel : chaque champ écoute 'input' (frappe) et 'change' (sélection) → validateField.
function initForm() {
    const m = document.getElementById('formModal'); if (!m) return; formModal = new bootstrap.Modal(m);
    document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
    document.getElementById('saveEtudiantBtn')?.addEventListener('click', saveForm);
    ['fNom','fPrenom','fEmail','fTelephone','fDateNaissance','fClasseId','fAdresse'].forEach(id => { document.getElementById(id)?.addEventListener('input', validateField); document.getElementById(id)?.addEventListener('change', validateField); });
}
// Ouvre le formulaire vide (ajout) ou rempli (modification).
// Le même formulaire sert à créer et à modifier : champ caché editId vide = création, rempli = modification.
// reset() vide le formulaire, puis les champs sont pré-remplis avec les valeurs de l'objet à modifier.
function openFormModal(e) {
    const t = document.getElementById('formModalTitle'), id = document.getElementById('editId');
    document.getElementById('etudiantForm').reset(); clearErrors();
    populateClasseSelect();
    if (e) {
        t.innerHTML = 'Modifier étudiant'; id.value = e.id;
        document.getElementById('fNom').value = e.nom; document.getElementById('fPrenom').value = e.prenom;
        document.getElementById('fEmail').value = e.email; document.getElementById('fTelephone').value = e.telephone;
        document.getElementById('fDateNaissance').value = e.dateNaissance; document.getElementById('fGenre').value = e.genre;
        document.getElementById('fClasseId').value = e.classeId; document.getElementById('fStatut').value = e.statut;
        document.getElementById('fDateInscription').value = e.dateInscription; document.getElementById('fAdresse').value = e.adresse;
    } else { t.innerHTML = 'Nouvel étudiant'; id.value = ''; document.getElementById('fDateInscription').value = new Date().toISOString().slice(0, 10); }
    formModal.show();
}
// Remplit la liste des classes.
// Reconstruit les <option> du <select> à partir du localStorage pour proposer des choix toujours à jour.
function populateClasseSelect() { const s = document.getElementById('fClasseId'); if (!s) return; const list = storage.get('classes', []) || []; s.innerHTML = '<option value="">-- Choisir --</option>' + list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.nom)}</option>`).join(''); }
// Efface les messages d’erreur du formulaire.
// querySelectorAll + forEach : vide tous les messages et retire les classes Bootstrap is-invalid / is-valid.
function clearErrors() { document.querySelectorAll('.error-message').forEach(e => e.textContent = ''); document.querySelectorAll('.form-control,.form-select').forEach(e => e.classList.remove('is-invalid','is-valid')); }
// Vérifie un champ et affiche son erreur.
// « this » = le champ qui a déclenché l'événement ; l'id du message se déduit de celui du champ (fNom → errNom).
// classList.toggle(classe, condition) ajoute la classe si la condition est vraie, sinon la retire (bordure rouge/verte).
function validateField() {
    const id = this.id, v = this.value.trim(), e = document.getElementById('err' + id.replace('f',''));
    let err = '';
    if (id === 'fNom' && v.length < 2) err = 'Min 2 caractères';
    if (id === 'fPrenom' && v.length < 2) err = 'Min 2 caractères';
    if (id === 'fEmail' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) err = 'Email invalide';
    if (id === 'fTelephone' && !/^[0-9]{10}$/.test(v)) err = '10 chiffres';
    if (id === 'fDateNaissance' && new Date(v) >= new Date()) err = 'Date passée requise';
    if (id === 'fClasseId' && !v) err = 'Champ obligatoire';
    if (id === 'fAdresse' && !v) err = 'Champ obligatoire';
    if (e) e.textContent = err; this.classList.toggle('is-invalid', !!err); this.classList.toggle('is-valid', !err && v.length > 0); return !err;
}
// Valide le formulaire puis ajoute ou modifie l’élément.
// validateField.call(el) exécute la validation avec this = el : tous les champs sont vérifiés d'un coup.
// Modification : findIndex + spread { ...ancien, ...nouveau } fusionne les anciennes et les nouvelles valeurs.
// Création : push d'un nouvel objet (son id est généré par le constructeur), puis sauvegarde et notification.
function saveForm() {
    const fs = ['fNom','fPrenom','fEmail','fTelephone','fDateNaissance','fClasseId','fAdresse']; let ok = true;
    fs.forEach(id => { const el = document.getElementById(id); if (el && !validateField.call(el)) ok = false; }); if (!ok) return;
    const eid = document.getElementById('editId').value;
    const d = {
        nom: document.getElementById('fNom').value.trim(), prenom: document.getElementById('fPrenom').value.trim(),
        email: document.getElementById('fEmail').value.trim(), telephone: document.getElementById('fTelephone').value.trim(),
        dateNaissance: document.getElementById('fDateNaissance').value, genre: document.getElementById('fGenre').value,
        classeId: document.getElementById('fClasseId').value, statut: document.getElementById('fStatut').value,
        dateInscription: document.getElementById('fDateInscription').value, adresse: document.getElementById('fAdresse').value.trim()
    };
    if (eid) { const i = etudiantsData.findIndex(x => x.id === eid); if (i !== -1) etudiantsData[i] = new Etudiant({ ...etudiantsData[i], ...d }); }
    else etudiantsData.push(new Etudiant(d));
    saveEtudiants(); formModal.hide(); render(); showToast(eid ? 'Étudiant modifié !' : 'Étudiant créé !', 'success');
}
// Demande confirmation avant de supprimer.
// L'id est mémorisé dans deleteTargetId et la modale Bootstrap de confirmation affiche le nom de l'élément.
// Utils.bloquerSiLie refuse la suppression si l'élément est encore utilisé ailleurs (données liées).
function askDelete(id) { if (Utils.bloquerSiLie('etudiants', id)) return; deleteTargetId = id; const e = etudiantsData.find(x => x.id === id); if (!e) return; document.getElementById('deleteName').textContent = e.fullName; new bootstrap.Modal(document.getElementById('deleteModal')).show(); }
// Supprime l’élément après confirmation.
// Clic sur « Supprimer » dans la modale : filter() garde tout sauf l'élément visé, puis sauvegarde et nouvel affichage.
function initDeleteModal() { document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => { if (!deleteTargetId) return; etudiantsData = etudiantsData.filter(e => e.id !== deleteTargetId); saveEtudiants(); bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide(); deleteTargetId = null; render(); showToast('Étudiant supprimé', 'success'); }); }
// Télécharge la liste filtrée au format CSV.
// CSV : une ligne d'en-têtes + une ligne par élément ; chaque valeur est entre guillemets (les guillemets internes sont doublés).
// Blob crée le fichier en mémoire ('\ufeff' = BOM pour qu'Excel lise les accents) ; un lien <a> temporaire le télécharge.
function initExportCSV() { document.getElementById('exportCsvBtn')?.addEventListener('click', () => { const f = getFiltered(); const h = ['ID','Nom','Prénom','Email','Téléphone','Classe','Statut']; const rows = f.map(e => [e.id, e.nom, e.prenom, e.email, e.telephone, e.classeName, e.statut]); const csv = [h, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n'); const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })); const a = document.createElement('a'); a.href = url; a.download = `etudiants_${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url); showToast('CSV téléchargé', 'success'); }); }
// Affiche une courte notification.
// SweetAlert2 (Swal) affiche une notification « toast » qui disparaît après 2,5 s ; alert() sert de secours.
// t = 'success' est un paramètre par défaut (ES6).
function showToast(m, t = 'success') { if (typeof Swal !== 'undefined') Swal.fire({ toast: true, position: 'top-end', icon: t, title: m, showConfirmButton: false, timer: 2500 }); else alert(m); }