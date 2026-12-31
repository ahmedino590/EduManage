// js/crud/inscriptions.js — Page « inscriptions » : liste, recherche, filtres, tri, pagination, ajout, modification, suppression et export CSV.
// État de la page : données, filtres, tri et pagination.
let inscriptionsData = [], currentPage = 1, perPage = 10, sortField = 'dateInscription', sortOrder = 'desc';
let searchTerm = '', filterStatut = 'all', deleteTargetId = null, formModal = null;

// Point d’entrée : exécuté quand la page est chargée.
document.addEventListener('DOMContentLoaded', async () => {
    if (!Utils.isAdmin()) { window.location.href = '../dashboard.html'; return; }
    await i18n.ready;
    inscriptionsData = (storage.get('inscriptions', []) || []).map(i => new Inscription(i));
    initFilters(); initSearch(); initPagination(); initForm(); initDeleteModal(); initExportCSV(); handleQueryParams(); render();
});

// Enregistre la liste des inscriptions.
function saveInscriptions() { storage.set('inscriptions', inscriptionsData.map(i => i.toJSON())); }
// Ouvre le formulaire si l’URL contient ?add=1 ou ?edit=ID.
function handleQueryParams() { const p = new URLSearchParams(location.search); if (p.get('add') === '1') openFormModal(null); const id = p.get('edit'); if (id) { const i = inscriptionsData.find(x => x.id === id); if (i) openFormModal(i); } }
// Relie les filtres et le bouton de réinitialisation.
function initFilters() { document.getElementById('filterStatut')?.addEventListener('change', e => { filterStatut = e.target.value; currentPage = 1; render(); }); document.getElementById('resetFilters')?.addEventListener('click', () => { filterStatut = 'all'; searchTerm = ''; const s = document.getElementById('searchInput'); if (s) s.value = ''; document.getElementById('filterStatut').value = 'all'; currentPage = 1; render(); }); }
// Recherche avec un délai de 300 ms après la frappe.
function initSearch() { const i = document.getElementById('searchInput'); if (!i) return; i.addEventListener('input', Utils.debounce(e => { searchTerm = e.target.value.trim().toLowerCase(); currentPage = 1; render(); }, 300)); }
// Gère le nombre de lignes par page.
function initPagination() { const s = document.getElementById('perPageSelect'); if (!s) return; s.addEventListener('change', e => { perPage = Number(e.target.value); currentPage = 1; render(); }); }
// Retourne la liste filtrée et triée.
function getFiltered() { let list = inscriptionsData.filter(i => { const st = filterStatut === 'all' || i.statut === filterStatut; const q = !searchTerm || i.etudiantName.toLowerCase().includes(searchTerm) || i.classeName.toLowerCase().includes(searchTerm); return st && q; }); list.sort((a, b) => { let va = a[sortField] ?? '', vb = b[sortField] ?? ''; if (typeof va === 'string') va = va.toLowerCase(); if (typeof vb === 'string') vb = vb.toLowerCase(); return va < vb ? (sortOrder === 'asc' ? -1 : 1) : va > vb ? (sortOrder === 'asc' ? 1 : -1) : 0; }); return list; }
// Actualise le tableau, la pagination et le compteur.
function render() { const f = getFiltered(), total = f.length, tp = Math.max(1, Math.ceil(total / perPage)); if (currentPage > tp) currentPage = tp; const st = (currentPage - 1) * perPage; renderTable(f.slice(st, st + perPage)); renderPagination(total, tp); renderCount(total); }
// Construit les lignes du tableau HTML.
function renderTable(items) { const tb = document.getElementById('tableBody'); if (!tb) return; if (!items.length) { tb.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">Aucune inscription</td></tr>`; return; } tb.innerHTML = items.map(i => { let badge = i.statut === 'Payé' ? 'bg-success' : i.statut === 'En attente' ? 'bg-warning text-dark' : 'bg-danger'; return `<tr><td><code>${i.id}</code></td><td class="fw-semibold">${Utils.escapeHtml(i.etudiantName)}</td><td>${Utils.escapeHtml(i.classeName)}</td><td>${Utils.escapeHtml(i.anneeAcademique)}</td><td>${i.fraisFormatted}</td><td><span class="badge ${badge}">${i.statut}</span></td><td class="text-end"><button class="btn btn-sm btn-outline-primary me-1" onclick="viewInscription('${i.id}')"><i class="fas fa-eye"></i></button><button class="btn btn-sm btn-outline-warning me-1" onclick="editInscription('${i.id}')"><i class="fas fa-pen"></i></button><button class="btn btn-sm btn-outline-danger" onclick="askDelete('${i.id}')"><i class="fas fa-trash"></i></button></td></tr>`; }).join(''); }
// Construit les boutons de pages.
function renderPagination(total, tp) { const i = document.getElementById('paginationInfo'), c = document.getElementById('paginationControls'); if (i) i.textContent = `${total} inscription(s) — Page ${currentPage}/${tp}`; if (!c) return; let h = `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage - 1});return false;">«</a></li>`; for (let k = 1; k <= tp; k++) { if (k === 1 || k === tp || Math.abs(k - currentPage) <= 1) h += `<li class="page-item ${k === currentPage ? 'active' : ''}"><a class="page-link" href="#" onclick="goToPage(${k});return false;">${k}</a></li>`; else if (Math.abs(k - currentPage) === 2) h += `<li class="page-item disabled"><span class="page-link">…</span></li>`; } h += `<li class="page-item ${currentPage === tp ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage + 1});return false;">»</a></li>`; c.innerHTML = h; }
// Affiche le nombre total de résultats.
function renderCount(t) { const e = document.getElementById('totalCount'); if (e) e.textContent = t; }
// Change de page si le numéro est valide.
function goToPage(p) { const tp = Math.max(1, Math.ceil(getFiltered().length / perPage)); if (p < 1 || p > tp) return; currentPage = p; render(); }
// Trie par colonne ; un second clic inverse l’ordre.
function sortBy(f) { if (sortField === f) sortOrder = sortOrder === 'asc' ? 'desc' : 'asc'; else { sortField = f; sortOrder = 'asc'; } render(); }
// Ouvre la page de détails.
function viewInscription(id) { location.href = `inscriptions-details.html?id=${id}`; }
// Ouvre le formulaire de modification.
function editInscription(id) { const i = inscriptionsData.find(x => x.id === id); if (i) openFormModal(i); }
// Prépare la fenêtre du formulaire et la validation en direct.
function initForm() { const m = document.getElementById('formModal'); if (!m) return; formModal = new bootstrap.Modal(m); document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null)); document.getElementById('saveInscriptionBtn')?.addEventListener('click', saveForm); ['fEtudiantId','fClasseId','fAnneeAcademique','fFrais','fStatut','fDateInscription'].forEach(id => { document.getElementById(id)?.addEventListener('input', validateField); document.getElementById(id)?.addEventListener('change', validateField); }); }
// Ouvre le formulaire vide (ajout) ou rempli (modification).
function openFormModal(i) { const t = document.getElementById('formModalTitle'), id = document.getElementById('editId'); document.getElementById('inscriptionForm').reset(); clearErrors(); populateEtudiantSelect(); populateClasseSelect(); if (i) { t.innerHTML = 'Modifier inscription'; id.value = i.id; document.getElementById('fEtudiantId').value = i.etudiantId; document.getElementById('fClasseId').value = i.classeId; document.getElementById('fAnneeAcademique').value = i.anneeAcademique; document.getElementById('fFrais').value = i.frais; document.getElementById('fStatut').value = i.statut; document.getElementById('fDateInscription').value = i.dateInscription; } else { t.innerHTML = 'Nouvelle inscription'; id.value = ''; document.getElementById('fDateInscription').value = new Date().toISOString().slice(0, 10); } formModal.show(); }
// Remplit la liste des étudiants.
function populateEtudiantSelect() { const s = document.getElementById('fEtudiantId'); if (!s) return; const list = storage.get('etudiants', []) || []; s.innerHTML = '<option value="">-- Étudiant --</option>' + list.map(e => `<option value="${e.id}">${Utils.escapeHtml(e.prenom)} ${Utils.escapeHtml(e.nom)}</option>`).join(''); }
// Remplit la liste des classes.
function populateClasseSelect() { const s = document.getElementById('fClasseId'); if (!s) return; const list = storage.get('classes', []) || []; s.innerHTML = '<option value="">-- Classe --</option>' + list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.nom)}</option>`).join(''); }
// Efface les messages d’erreur du formulaire.
function clearErrors() { document.querySelectorAll('.error-message').forEach(e => e.textContent = ''); document.querySelectorAll('.form-control,.form-select').forEach(e => e.classList.remove('is-invalid','is-valid')); }
// Vérifie un champ et affiche son erreur.
function validateField() { const id = this.id, v = this.value.trim(), e = document.getElementById('err' + id.replace('f','')); let err = ''; if (id === 'fEtudiantId' || id === 'fClasseId' || id === 'fStatut' || id === 'fDateInscription') { if (!v) err = 'Requis'; } if (id === 'fFrais' && (v === '' || isNaN(Number(v)) || Number(v) < 0)) err = 'Invalide'; if (e) e.textContent = err; this.classList.toggle('is-invalid', !!err); this.classList.toggle('is-valid', !err && v.length > 0); return !err; }
// Valide le formulaire puis ajoute ou modifie l’élément.
function saveForm() { const fs = ['fEtudiantId','fClasseId','fAnneeAcademique','fFrais','fStatut','fDateInscription']; let ok = true; fs.forEach(id => { const el = document.getElementById(id); if (el && !validateField.call(el)) ok = false; }); if (!ok) return; const eid = document.getElementById('editId').value; const d = { etudiantId: document.getElementById('fEtudiantId').value, classeId: document.getElementById('fClasseId').value, anneeAcademique: document.getElementById('fAnneeAcademique').value, frais: Number(document.getElementById('fFrais').value), statut: document.getElementById('fStatut').value, dateInscription: document.getElementById('fDateInscription').value }; if (eid) { const i = inscriptionsData.findIndex(x => x.id === eid); if (i !== -1) inscriptionsData[i] = new Inscription({ ...inscriptionsData[i], ...d }); } else inscriptionsData.push(new Inscription(d)); saveInscriptions(); formModal.hide(); render(); showToast(eid ? 'Inscription modifiée !' : 'Inscription créée !', 'success'); }
// Demande confirmation avant de supprimer.
function askDelete(id) { deleteTargetId = id; const i = inscriptionsData.find(x => x.id === id); if (!i) return; document.getElementById('deleteName').textContent = i.etudiantName; new bootstrap.Modal(document.getElementById('deleteModal')).show(); }
// Supprime l’élément après confirmation.
function initDeleteModal() { document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => { if (!deleteTargetId) return; inscriptionsData = inscriptionsData.filter(i => i.id !== deleteTargetId); saveInscriptions(); bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide(); deleteTargetId = null; render(); showToast('Inscription supprimée', 'success'); }); }
// Télécharge la liste filtrée au format CSV.
function initExportCSV() { document.getElementById('exportCsvBtn')?.addEventListener('click', () => { const f = getFiltered(); const h = ['ID','Étudiant','Classe','Année','Frais','Statut']; const rows = f.map(i => [i.id, i.etudiantName, i.classeName, i.anneeAcademique, i.frais, i.statut]); const csv = [h, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n'); const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })); const a = document.createElement('a'); a.href = url; a.download = `inscriptions_${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url); showToast('CSV téléchargé', 'success'); }); }
// Affiche une courte notification.
function showToast(m, t = 'success') { if (typeof Swal !== 'undefined') Swal.fire({ toast: true, position: 'top-end', icon: t, title: m, showConfirmButton: false, timer: 2500 }); else alert(m); }