/**
 * inscriptions.js — CRUD complet Inscriptions
 */

let inscriptionsData = [];
let currentPage = 1;
let perPage = 10;
let sortField = 'dateInscription';
let sortOrder = 'desc';
let searchTerm = '';
let filterFiliere = 'all';
let filterStatut = 'all';
let deleteTargetId = null;
let formModal = null;

document.addEventListener('DOMContentLoaded', async () => {
    await i18n.ready;
    loadInscriptions();
    initFilters();
    initSearch();
    initPagination();
    initForm();
    initDeleteModal();
    initExportCSV();
    handleQueryParams();
    render();
});

/* ============ DATA ============ */

function loadInscriptions() {
    const raw = storage.get('inscriptions', []);
    inscriptionsData = raw.map(i => new Inscription(i));
}

function saveInscriptions() {
    storage.set('inscriptions', inscriptionsData.map(i => i.toJSON()));
}

/* ============ QUERY PARAMS ============ */

function handleQueryParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('add') === '1') openFormModal(null);
    const editId = params.get('edit');
    if (editId) {
        const ins = inscriptionsData.find(x => x.id === editId);
        if (ins) openFormModal(ins);
    }
}

/* ============ FILTRES ============ */

function initFilters() {
    document.getElementById('filterFiliere')?.addEventListener('change', (e) => {
        filterFiliere = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('filterStatut')?.addEventListener('change', (e) => {
        filterStatut = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        filterFiliere = 'all';
        filterStatut = 'all';
        searchTerm = '';
        const s = document.getElementById('searchInput');
        if (s) s.value = '';
        document.getElementById('filterFiliere').value = 'all';
        document.getElementById('filterStatut').value = 'all';
        currentPage = 1;
        render();
    });
}

/* ============ RECHERCHE ============ */

function initSearch() {
    const input = document.getElementById('searchInput');
    if (!input) return;
    input.addEventListener('input', Utils.debounce((e) => {
        searchTerm = e.target.value.trim().toLowerCase();
        currentPage = 1;
        render();
    }, 300));
}

/* ============ PAGINATION ============ */

function initPagination() {
    const select = document.getElementById('perPageSelect');
    if (!select) return;
    select.addEventListener('change', (e) => {
        perPage = Number(e.target.value);
        currentPage = 1;
        render();
    });
}

/* ============ FILTRAGE + TRI ============ */

function getFiltered() {
    let list = inscriptionsData.filter(i => {
        const matchFiliere = filterFiliere === 'all' || i.filiere === filterFiliere;
        const matchStatut = filterStatut === 'all' || i.statut === filterStatut;
        const matchSearch = !searchTerm ||
            i.etudiantName.toLowerCase().includes(searchTerm) ||
            i.filiere.toLowerCase().includes(searchTerm) ||
            i.anneeAcademique.toLowerCase().includes(searchTerm) ||
            i.id.toLowerCase().includes(searchTerm);
        return matchFiliere && matchStatut && matchSearch;
    });

    list.sort((a, b) => {
        let va = a[sortField] ?? '';
        let vb = b[sortField] ?? '';
        if (typeof va === 'string') va = va.toLowerCase();
        if (typeof vb === 'string') vb = vb.toLowerCase();
        if (va < vb) return sortOrder === 'asc' ? -1 : 1;
        if (va > vb) return sortOrder === 'asc' ? 1 : -1;
        return 0;
    });

    return list;
}

/* ============ RENDU ============ */

function render() {
    const filtered = getFiltered();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * perPage;
    const pageItems = filtered.slice(start, start + perPage);

    renderTable(pageItems);
    renderPagination(total, totalPages);
    renderCount(total);
    renderKPI(filtered);
}

function renderKPI(list) {
    const totalFrais = list.reduce((s, i) => s + Number(i.frais || 0), 0);
    const payes = list.filter(i => i.statut === 'Payé').length;
    const enAttente = list.filter(i => i.statut === 'En attente').length;

    const elTotal = document.getElementById('kpiTotalFrais');
    const elPayes = document.getElementById('kpiPayes');
    const elAttente = document.getElementById('kpiAttente');

    if (elTotal) elTotal.textContent = Utils.formatMoney(totalFrais);
    if (elPayes) elPayes.textContent = payes;
    if (elAttente) elAttente.textContent = enAttente;
}

function renderTable(items) {
    const tbody = document.getElementById('tableBody');
    if (!tbody) return;

    if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">
            <i class="fas fa-inbox fa-2x d-block mb-2"></i>Aucune inscription trouvée</td></tr>`;
        return;
    }

    tbody.innerHTML = items.map(i => {
        let badge = 'bg-secondary';
        if (i.statut === 'Payé') badge = 'bg-success';
        else if (i.statut === 'En attente') badge = 'bg-warning text-dark';
        else if (i.statut === 'Annulé') badge = 'bg-danger';

        return `
        <tr>
            <td><code>${i.id}</code></td>
            <td>
                <div class="d-flex align-items-center gap-2">
                    <div class="avatar-sm">${Utils.initials(i.etudiantName)}</div>
                    <div class="fw-semibold">${Utils.escapeHtml(i.etudiantName)}</div>
                </div>
            </td>
            <td>${Utils.escapeHtml(i.filiere)}</td>
            <td>${Utils.escapeHtml(i.anneeAcademique)}</td>
            <td class="fw-semibold">${i.fraisFormatted}</td>
            <td><span class="badge ${badge}">${i.statut}</span></td>
            <td>${Utils.formatDate(i.dateInscription)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewInscription('${i.id}')" title="Voir">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editInscription('${i.id}')" title="Modifier">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="askDelete('${i.id}')" title="Supprimer">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `}).join('');
}

function renderPagination(total, totalPages) {
    const info = document.getElementById('paginationInfo');
    const controls = document.getElementById('paginationControls');
    if (info) info.textContent = `${total} inscription(s) — Page ${currentPage}/${totalPages}`;
    if (!controls) return;

    let html = '';
    html += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="goToPage(${currentPage - 1});return false;">«</a></li>`;

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1) {
            html += `<li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="goToPage(${i});return false;">${i}</a></li>`;
        } else if (Math.abs(i - currentPage) === 2) {
            html += `<li class="page-item disabled"><span class="page-link">…</span></li>`;
        }
    }

    html += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="goToPage(${currentPage + 1});return false;">»</a></li>`;
    controls.innerHTML = html;
}

function renderCount(total) {
    const el = document.getElementById('totalCount');
    if (el) el.textContent = total;
}

function goToPage(p) {
    const filtered = getFiltered();
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (p < 1 || p > totalPages) return;
    currentPage = p;
    render();
}

/* ============ TRI ============ */

function sortBy(field) {
    if (sortField === field) sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
    else { sortField = field; sortOrder = 'asc'; }
    render();
}

/* ============ ACTIONS ============ */

function viewInscription(id) {
    window.location.href = `inscriptions-details.html?id=${id}`;
}

function editInscription(id) {
    const ins = inscriptionsData.find(x => x.id === id);
    if (ins) openFormModal(ins);
}

/* ============ FORMULAIRE ============ */

function initForm() {
    const modalEl = document.getElementById('formModal');
    if (!modalEl) return;
    formModal = new bootstrap.Modal(modalEl);

    document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
    document.getElementById('saveInscriptionBtn')?.addEventListener('click', saveForm);

    ['fEtudiantId','fFiliere','fAnneeAcademique','fFrais','fStatut','fDateInscription']
        .forEach(id => {
            document.getElementById(id)?.addEventListener('input', validateField);
            document.getElementById(id)?.addEventListener('change', validateField);
        });
}

function openFormModal(inscription) {
    const title = document.getElementById('formModalTitle');
    const editId = document.getElementById('editId');
    document.getElementById('inscriptionForm').reset();
    clearErrors();

    populateEtudiantSelect();

    if (inscription) {
        title.innerHTML = '<i class="fas fa-pen me-2"></i>Modifier inscription';
        editId.value = inscription.id;
        document.getElementById('fEtudiantId').value = inscription.etudiantId;
        document.getElementById('fFiliere').value = inscription.filiere;
        document.getElementById('fAnneeAcademique').value = inscription.anneeAcademique;
        document.getElementById('fFrais').value = inscription.frais;
        document.getElementById('fStatut').value = inscription.statut;
        document.getElementById('fDateInscription').value = inscription.dateInscription;
    } else {
        title.innerHTML = '<i class="fas fa-plus me-2"></i>Nouvelle inscription';
        editId.value = '';
        document.getElementById('fDateInscription').value = new Date().toISOString().slice(0, 10);
    }

    formModal.show();
}

function populateEtudiantSelect() {
    const select = document.getElementById('fEtudiantId');
    if (!select) return;
    const list = storage.get('etudiants', []) || [];
    select.innerHTML = '<option value="">-- Choisir un étudiant --</option>' +
        list.map(e => `<option value="${e.id}">${e.prenom} ${e.nom} (${e.filiere})</option>`).join('');
}

function clearErrors() {
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    document.querySelectorAll('.form-control, .form-select').forEach(el => {
        el.classList.remove('is-invalid', 'is-valid');
    });
}

function validateField() {
    const id = this.id;
    const val = this.value.trim();
    const errId = 'err' + id.replace('f', '');
    const errEl = document.getElementById(errId);

    let error = '';
    if (id === 'fEtudiantId' && !val) error = 'Champ obligatoire';
    if (id === 'fFiliere' && !val) error = 'Champ obligatoire';
    if (id === 'fAnneeAcademique' && !val) error = 'Champ obligatoire';
    if (id === 'fFrais' && (val === '' || isNaN(Number(val)) || Number(val) < 0)) error = 'Montant invalide';
    if (id === 'fStatut' && !val) error = 'Champ obligatoire';
    if (id === 'fDateInscription' && !val) error = 'Champ obligatoire';

    if (errEl) errEl.textContent = error;
    this.classList.toggle('is-invalid', !!error);
    this.classList.toggle('is-valid', !error && val.length > 0);
    return !error;
}

function saveForm() {
    const fields = ['fEtudiantId','fFiliere','fAnneeAcademique','fFrais','fStatut','fDateInscription'];
    let ok = true;
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el && !validateField.call(el)) ok = false;
    });
    if (!ok) return;

    const editId = document.getElementById('editId').value;
    const data = {
        etudiantId: document.getElementById('fEtudiantId').value,
        filiere: document.getElementById('fFiliere').value,
        anneeAcademique: document.getElementById('fAnneeAcademique').value,
        frais: Number(document.getElementById('fFrais').value),
        statut: document.getElementById('fStatut').value,
        dateInscription: document.getElementById('fDateInscription').value
    };

    if (editId) {
        const idx = inscriptionsData.findIndex(i => i.id === editId);
        if (idx !== -1) {
            inscriptionsData[idx] = new Inscription({ ...inscriptionsData[idx], ...data });
        }
    } else {
        inscriptionsData.push(new Inscription(data));
    }

    saveInscriptions();
    formModal.hide();
    render();
    showToast(editId ? 'Inscription modifiée !' : 'Inscription créée !', 'success');
}

/* ============ SUPPRESSION ============ */

function askDelete(id) {
    deleteTargetId = id;
    const ins = inscriptionsData.find(x => x.id === id);
    if (!ins) return;
    const el = document.getElementById('deleteName');
    if (el) el.textContent = `${ins.etudiantName} — ${ins.filiere} (${ins.fraisFormatted})`;
    new bootstrap.Modal(document.getElementById('deleteModal')).show();
}

function initDeleteModal() {
    const btn = document.getElementById('confirmDeleteBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (!deleteTargetId) return;
        inscriptionsData = inscriptionsData.filter(i => i.id !== deleteTargetId);
        saveInscriptions();
        bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
        deleteTargetId = null;
        render();
        showToast('Inscription supprimée', 'success');
    });
}

/* ============ EXPORT CSV ============ */

function initExportCSV() {
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
        const filtered = getFiltered();
        const header = ['ID','Étudiant','Filière','Année Académique','Frais','Statut','Date Inscription'];
        const rows = filtered.map(i => [
            i.id, i.etudiantName, i.filiere, i.anneeAcademique,
            i.frais, i.statut, i.dateInscription
        ]);
        const csv = [header, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `inscriptions_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Export CSV téléchargé', 'success');
    });
}

/* ============ TOAST ============ */

function showToast(message, type = 'success') {
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: type,
            title: message,
            showConfirmButton: false,
            timer: 2500
        });
    } else {
        alert(message);
    }
}