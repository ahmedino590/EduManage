/**
 * cours.js — CRUD complet Cours
 */

let coursData = [];
let currentPage = 1;
let perPage = 10;
let sortField = 'code';
let sortOrder = 'asc';
let searchTerm = '';
let filterSemestre = 'all';
let filterEnseignant = 'all';
let deleteTargetId = null;
let formModal = null;

document.addEventListener('DOMContentLoaded', async () => {
    await i18n.ready;
    loadCours();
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

function loadCours() {
    const raw = storage.get('cours', []);
    coursData = raw.map(c => new Cours(c));
}

function saveCours() {
    storage.set('cours', coursData.map(c => c.toJSON()));
}

/* ============ QUERY PARAMS ============ */

function handleQueryParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('add') === '1') openFormModal(null);
    const editId = params.get('edit');
    if (editId) {
        const c = coursData.find(x => x.id === editId);
        if (c) openFormModal(c);
    }
}

/* ============ FILTRES ============ */

function initFilters() {
    document.getElementById('filterSemestre')?.addEventListener('change', (e) => {
        filterSemestre = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('filterEnseignant')?.addEventListener('change', (e) => {
        filterEnseignant = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        filterSemestre = 'all';
        filterEnseignant = 'all';
        searchTerm = '';
        const s = document.getElementById('searchInput');
        if (s) s.value = '';
        document.getElementById('filterSemestre').value = 'all';
        document.getElementById('filterEnseignant').value = 'all';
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
    let list = coursData.filter(c => {
        const matchSemestre = filterSemestre === 'all' || c.semestre === filterSemestre;
        const matchEnseignant = filterEnseignant === 'all' || c.enseignantId === filterEnseignant;
        const matchSearch = !searchTerm ||
            c.code.toLowerCase().includes(searchTerm) ||
            c.intitule.toLowerCase().includes(searchTerm) ||
            c.id.toLowerCase().includes(searchTerm);
        return matchSemestre && matchEnseignant && matchSearch;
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
}

function renderTable(items) {
    const tbody = document.getElementById('tableBody');
    if (!tbody) return;

    if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-muted">
            <i class="fas fa-inbox fa-2x d-block mb-2"></i>Aucun cours trouvé</td></tr>`;
        return;
    }

    tbody.innerHTML = items.map(c => `
        <tr>
            <td><code>${c.id}</code></td>
            <td><span class="badge bg-info text-dark">${Utils.escapeHtml(c.code)}</span></td>
            <td class="fw-semibold">${Utils.escapeHtml(c.intitule)}</td>
            <td>${c.credits}</td>
            <td>${c.coefficient}</td>
            <td>${Utils.escapeHtml(c.enseignantName)}</td>
            <td><span class="badge bg-secondary">${c.semestre}</span></td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewCours('${c.id}')" title="Voir">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editCours('${c.id}')" title="Modifier">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="askDelete('${c.id}')" title="Supprimer">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function renderPagination(total, totalPages) {
    const info = document.getElementById('paginationInfo');
    const controls = document.getElementById('paginationControls');
    if (info) info.textContent = `${total} cours — Page ${currentPage}/${totalPages}`;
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

function viewCours(id) {
    window.location.href = `cours-details.html?id=${id}`;
}

function editCours(id) {
    const c = coursData.find(x => x.id === id);
    if (c) openFormModal(c);
}

/* ============ FORMULAIRE ============ */

function initForm() {
    const modalEl = document.getElementById('formModal');
    if (!modalEl) return;
    formModal = new bootstrap.Modal(modalEl);

    document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
    document.getElementById('saveCoursBtn')?.addEventListener('click', saveForm);

    ['fCode','fIntitule','fCredits','fCoefficient','fEnseignantId','fSemestre','fHeures']
        .forEach(id => {
            document.getElementById(id)?.addEventListener('input', validateField);
            document.getElementById(id)?.addEventListener('change', validateField);
        });
}

function openFormModal(cours) {
    const title = document.getElementById('formModalTitle');
    const editId = document.getElementById('editId');
    document.getElementById('coursForm').reset();
    clearErrors();

    // Remplir la liste des enseignants dynamiquement
    populateEnseignantSelect();

    if (cours) {
        title.innerHTML = '<i class="fas fa-book-medical me-2"></i>Modifier cours';
        editId.value = cours.id;
        document.getElementById('fCode').value = cours.code;
        document.getElementById('fIntitule').value = cours.intitule;
        document.getElementById('fCredits').value = cours.credits;
        document.getElementById('fCoefficient').value = cours.coefficient;
        document.getElementById('fEnseignantId').value = cours.enseignantId;
        document.getElementById('fSemestre').value = cours.semestre;
        document.getElementById('fHeures').value = cours.heures;
    } else {
        title.innerHTML = '<i class="fas fa-book-medical me-2"></i>Nouveau cours';
        editId.value = '';
    }

    formModal.show();
}

function populateEnseignantSelect() {
    const select = document.getElementById('fEnseignantId');
    if (!select) return;
    const list = storage.get('enseignants', []) || [];
    select.innerHTML = '<option value="">-- Choisir un enseignant --</option>' +
        list.map(e => `<option value="${e.id}">${e.prenom} ${e.nom} (${e.specialite})</option>`).join('');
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
    if (id === 'fCode' && val.length < 3) error = 'Min 3 caractères';
    if (id === 'fIntitule' && val.length < 3) error = 'Min 3 caractères';
    if (id === 'fCredits' && (Number(val) < 1 || Number(val) > 10)) error = '1 à 10';
    if (id === 'fCoefficient' && (Number(val) < 1 || Number(val) > 10)) error = '1 à 10';
    if (id === 'fEnseignantId' && !val) error = 'Champ obligatoire';
    if (id === 'fSemestre' && !val) error = 'Champ obligatoire';
    if (id === 'fHeures' && Number(val) < 1) error = 'Min 1';

    if (errEl) errEl.textContent = error;
    this.classList.toggle('is-invalid', !!error);
    this.classList.toggle('is-valid', !error && val.length > 0);
    return !error;
}

function saveForm() {
    const fields = ['fCode','fIntitule','fCredits','fCoefficient','fEnseignantId','fSemestre','fHeures'];
    let ok = true;
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el && !validateField.call(el)) ok = false;
    });
    if (!ok) return;

    const editId = document.getElementById('editId').value;
    const data = {
        code: document.getElementById('fCode').value.trim(),
        intitule: document.getElementById('fIntitule').value.trim(),
        credits: Number(document.getElementById('fCredits').value),
        coefficient: Number(document.getElementById('fCoefficient').value),
        enseignantId: document.getElementById('fEnseignantId').value,
        semestre: document.getElementById('fSemestre').value,
        heures: Number(document.getElementById('fHeures').value)
    };

    if (editId) {
        const idx = coursData.findIndex(c => c.id === editId);
        if (idx !== -1) {
            coursData[idx] = new Cours({ ...coursData[idx], ...data });
        }
    } else {
        coursData.push(new Cours(data));
    }

    saveCours();
    formModal.hide();
    render();
    showToast(editId ? 'Cours modifié !' : 'Cours créé !', 'success');
}

/* ============ SUPPRESSION ============ */

function askDelete(id) {
    deleteTargetId = id;
    const c = coursData.find(x => x.id === id);
    if (!c) return;
    const el = document.getElementById('deleteName');
    if (el) el.textContent = `${c.code} — ${c.intitule}`;
    new bootstrap.Modal(document.getElementById('deleteModal')).show();
}

function initDeleteModal() {
    const btn = document.getElementById('confirmDeleteBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (!deleteTargetId) return;
        coursData = coursData.filter(c => c.id !== deleteTargetId);
        saveCours();
        bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
        deleteTargetId = null;
        render();
        showToast('Cours supprimé', 'success');
    });
}

/* ============ EXPORT CSV ============ */

function initExportCSV() {
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
        const filtered = getFiltered();
        const header = ['ID','Code','Intitulé','Crédits','Coefficient','Enseignant','Semestre','Heures'];
        const rows = filtered.map(c => [
            c.id, c.code, c.intitule, c.credits, c.coefficient,
            c.enseignantName, c.semestre, c.heures
        ]);
        const csv = [header, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cours_${new Date().toISOString().slice(0, 10)}.csv`;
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