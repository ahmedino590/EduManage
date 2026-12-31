// js/crud/cours.js — Page « cours » : liste, recherche, filtres, tri, pagination, ajout, modification, suppression et export CSV.
// État de la page : données, filtres, tri et pagination.
let coursData = [], currentPage = 1, perPage = 10, sortField = 'code', sortOrder = 'asc';
let searchTerm = '', filterSemestre = 'all', filterClasse = 'all', deleteTargetId = null, formModal = null;

// Point d’entrée : exécuté quand la page est chargée.
document.addEventListener('DOMContentLoaded', async () => {
    await i18n.ready;
    coursData = (storage.get('cours', []) || []).map(c => new Cours(c));
    populateFilterClasse();
    initFilters(); initSearch(); initPagination(); initForm(); initDeleteModal(); initExportCSV(); handleQueryParams(); render();
});

// Enregistre la liste des cours.
function saveCours() { storage.set('cours', coursData.map(c => c.toJSON())); }

// Remplit le filtre des classes.
function populateFilterClasse() {
    const s = document.getElementById('filterClasse'); if (!s) return;
    const list = storage.get('classes', []) || [];
    s.innerHTML = '<option value="all">Toutes les classes</option>' +
        list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.nom)}</option>`).join('');
}

// Ouvre le formulaire si l’URL contient ?add=1 ou ?edit=ID.
function handleQueryParams() {
    if (!Utils.isAdmin()) return;
    const p = new URLSearchParams(location.search);
    if (p.get('add') === '1') openFormModal(null);
    const id = p.get('edit'); if (id) { const c = coursData.find(x => x.id === id); if (c) openFormModal(c); }
}

// Relie les filtres et le bouton de réinitialisation.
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
function initSearch() {
    const i = document.getElementById('searchInput'); if (!i) return;
    i.addEventListener('input', Utils.debounce(e => { searchTerm = e.target.value.trim().toLowerCase(); currentPage = 1; render(); }, 300));
}

// Gère le nombre de lignes par page.
function initPagination() {
    const s = document.getElementById('perPageSelect'); if (!s) return;
    s.addEventListener('change', e => { perPage = Number(e.target.value); currentPage = 1; render(); });
}

// Retourne la liste filtrée et triée.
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
function render() {
    const f = getFiltered(), total = f.length, tp = Math.max(1, Math.ceil(total / perPage));
    if (currentPage > tp) currentPage = tp;
    const st = (currentPage - 1) * perPage;
    renderTable(f.slice(st, st + perPage)); renderPagination(total, tp); renderCount(total);
}

// Construit les lignes du tableau HTML.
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
function renderCount(t) { const e = document.getElementById('totalCount'); if (e) e.textContent = t; }
// Change de page si le numéro est valide.
function goToPage(p) { const tp = Math.max(1, Math.ceil(getFiltered().length / perPage)); if (p < 1 || p > tp) return; currentPage = p; render(); }
// Trie par colonne ; un second clic inverse l’ordre.
function sortBy(f) { if (sortField === f) sortOrder = sortOrder === 'asc' ? 'desc' : 'asc'; else { sortField = f; sortOrder = 'asc'; } render(); }
// Ouvre la page de détails.
function viewCours(id) { location.href = `cours-details.html?id=${id}`; }
// Ouvre le formulaire de modification.
function editCours(id) { if (!Utils.isAdmin() && !Utils.isTeacher()) return; const c = coursData.find(x => x.id === id); if (c) openFormModal(c); }

// Prépare la fenêtre du formulaire et la validation en direct.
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
function clearErrors() { document.querySelectorAll('.error-message').forEach(e => e.textContent = ''); document.querySelectorAll('.form-control,.form-select').forEach(e => e.classList.remove('is-invalid','is-valid')); }

// Vérifie un champ et affiche son erreur.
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
function askDelete(id) { if (Utils.bloquerSiLie('cours', id)) return; if (!Utils.isAdmin()) return; deleteTargetId = id; const c = coursData.find(x => x.id === id); if (!c) return; document.getElementById('deleteName').textContent = c.code + ' — ' + c.intitule; new bootstrap.Modal(document.getElementById('deleteModal')).show(); }

// Supprime l’élément après confirmation.
function initDeleteModal() {
    document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => {
        if (!Utils.isAdmin() || !deleteTargetId) return;
        coursData = coursData.filter(c => c.id !== deleteTargetId);
        saveCours(); bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide(); deleteTargetId = null; render(); showToast('Cours supprimé', 'success');
    });
}

// Télécharge la liste filtrée au format CSV.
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
function showToast(m, t = 'success') { if (typeof Swal !== 'undefined') Swal.fire({ toast: true, position: 'top-end', icon: t, title: m, showConfirmButton: false, timer: 2500 }); else alert(m); }