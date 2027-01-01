// js/crud/etudiants.js — Page « etudiants » : liste, recherche, filtres, tri, pagination, ajout, modification, suppression et export CSV.
// État de la page : données, filtres, tri et pagination.
let etudiantsData = [], currentPage = 1, perPage = 10, sortField = 'nom', sortOrder = 'asc';
let searchTerm = '', filterClasse = 'all', filterStatut = 'all', deleteTargetId = null, formModal = null;

// Point d’entrée : exécuté quand la page est chargée.
document.addEventListener('DOMContentLoaded', async () => {
    if (!Utils.isAdmin()) { window.location.href = '../dashboard.html'; return; }
    await i18n.ready;
    etudiantsData = (storage.get('etudiants', []) || []).map(e => new Etudiant(e));
    populateFilterClasse();
    initFilters(); initSearch(); initPagination(); initForm(); initDeleteModal(); initExportCSV(); handleQueryParams(); render();
});

// Enregistre la liste des étudiants.
function saveEtudiants() { storage.set('etudiants', etudiantsData.map(e => e.toJSON())); }
// Remplit le filtre des classes.
function populateFilterClasse() {
    const s = document.getElementById('filterClasse'); if (!s) return;
    const list = storage.get('classes', []) || [];
    s.innerHTML = '<option value="all">Toutes les classes</option>' + list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.nom)}</option>`).join('');
}
// Ouvre le formulaire si l’URL contient ?add=1 ou ?edit=ID.
function handleQueryParams() {
    const p = new URLSearchParams(location.search);
    if (p.get('add') === '1') openFormModal(null);
    const id = p.get('edit'); if (id) { const e = etudiantsData.find(x => x.id === id); if (e) openFormModal(e); }
}
// Relie les filtres et le bouton de réinitialisation.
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
function initSearch() { const i = document.getElementById('searchInput'); if (!i) return; i.addEventListener('input', Utils.debounce(e => { searchTerm = e.target.value.trim().toLowerCase(); currentPage = 1; render(); }, 300)); }
// Gère le nombre de lignes par page.
function initPagination() { const s = document.getElementById('perPageSelect'); if (!s) return; s.addEventListener('change', e => { perPage = Number(e.target.value); currentPage = 1; render(); }); }

// Retourne la liste filtrée et triée.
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
function render() { const f = getFiltered(), total = f.length, tp = Math.max(1, Math.ceil(total / perPage)); if (currentPage > tp) currentPage = tp; const st = (currentPage - 1) * perPage; renderTable(f.slice(st, st + perPage)); renderPagination(total, tp); renderCount(total); }

// Construit les lignes du tableau HTML.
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
function renderPagination(total, tp) { const i = document.getElementById('paginationInfo'), c = document.getElementById('paginationControls'); if (i) i.textContent = `${total} étudiant(s) — Page ${currentPage}/${tp}`; if (!c) return; let h = `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage - 1});return false;">«</a></li>`; for (let k = 1; k <= tp; k++) { if (k === 1 || k === tp || Math.abs(k - currentPage) <= 1) h += `<li class="page-item ${k === currentPage ? 'active' : ''}"><a class="page-link" href="#" onclick="goToPage(${k});return false;">${k}</a></li>`; else if (Math.abs(k - currentPage) === 2) h += `<li class="page-item disabled"><span class="page-link">…</span></li>`; } h += `<li class="page-item ${currentPage === tp ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage + 1});return false;">»</a></li>`; c.innerHTML = h; }
// Affiche le nombre total de résultats.
function renderCount(t) { const e = document.getElementById('totalCount'); if (e) e.textContent = t; }
// Change de page si le numéro est valide.
function goToPage(p) { const tp = Math.max(1, Math.ceil(getFiltered().length / perPage)); if (p < 1 || p > tp) return; currentPage = p; render(); }
// Trie par colonne ; un second clic inverse l’ordre.
function sortBy(f) { if (sortField === f) sortOrder = sortOrder === 'asc' ? 'desc' : 'asc'; else { sortField = f; sortOrder = 'asc'; } render(); }
// Ouvre la page de détails.
function viewEtudiant(id) { location.href = `etudiants-details.html?id=${id}`; }
// Ouvre le formulaire de modification.
function editEtudiant(id) { const e = etudiantsData.find(x => x.id === id); if (e) openFormModal(e); }

// Prépare la fenêtre du formulaire et la validation en direct.
function initForm() {
    const m = document.getElementById('formModal'); if (!m) return; formModal = new bootstrap.Modal(m);
    document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
    document.getElementById('saveEtudiantBtn')?.addEventListener('click', saveForm);
    ['fNom','fPrenom','fEmail','fTelephone','fDateNaissance','fClasseId','fAdresse'].forEach(id => { document.getElementById(id)?.addEventListener('input', validateField); document.getElementById(id)?.addEventListener('change', validateField); });
}
// Ouvre le formulaire vide (ajout) ou rempli (modification).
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
function populateClasseSelect() { const s = document.getElementById('fClasseId'); if (!s) return; const list = storage.get('classes', []) || []; s.innerHTML = '<option value="">-- Choisir --</option>' + list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.nom)}</option>`).join(''); }
// Efface les messages d’erreur du formulaire.
function clearErrors() { document.querySelectorAll('.error-message').forEach(e => e.textContent = ''); document.querySelectorAll('.form-control,.form-select').forEach(e => e.classList.remove('is-invalid','is-valid')); }
// Vérifie un champ et affiche son erreur.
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
function askDelete(id) { if (Utils.bloquerSiLie('etudiants', id)) return; deleteTargetId = id; const e = etudiantsData.find(x => x.id === id); if (!e) return; document.getElementById('deleteName').textContent = e.fullName; new bootstrap.Modal(document.getElementById('deleteModal')).show(); }
// Supprime l’élément après confirmation.
function initDeleteModal() { document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => { if (!deleteTargetId) return; etudiantsData = etudiantsData.filter(e => e.id !== deleteTargetId); saveEtudiants(); bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide(); deleteTargetId = null; render(); showToast('Étudiant supprimé', 'success'); }); }
// Télécharge la liste filtrée au format CSV.
function initExportCSV() { document.getElementById('exportCsvBtn')?.addEventListener('click', () => { const f = getFiltered(); const h = ['ID','Nom','Prénom','Email','Téléphone','Classe','Statut']; const rows = f.map(e => [e.id, e.nom, e.prenom, e.email, e.telephone, e.classeName, e.statut]); const csv = [h, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n'); const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })); const a = document.createElement('a'); a.href = url; a.download = `etudiants_${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url); showToast('CSV téléchargé', 'success'); }); }
// Affiche une courte notification.
function showToast(m, t = 'success') { if (typeof Swal !== 'undefined') Swal.fire({ toast: true, position: 'top-end', icon: t, title: m, showConfirmButton: false, timer: 2500 }); else alert(m); }