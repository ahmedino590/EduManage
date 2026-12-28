/**
 * enseignants.js — CRUD complet Enseignants
 */

let enseignantsData = [];
let currentPage = 1;
let perPage = 10;
let sortField = 'nom';
let sortOrder = 'asc';
let searchTerm = '';
let filterSpecialite = 'all';
let filterStatut = 'all';
let deleteTargetId = null;
let formModal = null;

document.addEventListener('DOMContentLoaded', async () => {
    await i18n.ready;
    loadEnseignants();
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

function loadEnseignants() {
    const raw = storage.get('enseignants', []);
    enseignantsData = raw.map(e => new Enseignant(e));
}

function saveEnseignants() {
    storage.set('enseignants', enseignantsData.map(e => e.toJSON()));
}

/* ============ QUERY PARAMS ============ */

function handleQueryParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('add') === '1') openFormModal(null);
    const editId = params.get('edit');
    if (editId) {
        const ens = enseignantsData.find(e => e.id === editId);
        if (ens) openFormModal(ens);
    }
}

/* ============ FILTRES ============ */

function initFilters() {
    document.getElementById('filterSpecialite')?.addEventListener('change', (e) => {
        filterSpecialite = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('filterStatut')?.addEventListener('change', (e) => {
        filterStatut = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        filterSpecialite = 'all';
        filterStatut = 'all';
        searchTerm = '';
        const s = document.getElementById('searchInput');
        if (s) s.value = '';
        document.getElementById('filterSpecialite').value = 'all';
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
    let list = enseignantsData.filter(e => {
        const matchSpecialite = filterSpecialite === 'all' || e.specialite === filterSpecialite;
        const matchStatut = filterStatut === 'all' || e.statut === filterStatut;
        const matchSearch = !searchTerm ||
            e.nom.toLowerCase().includes(searchTerm) ||
            e.prenom.toLowerCase().includes(searchTerm) ||
            e.email.toLowerCase().includes(searchTerm) ||
            e.id.toLowerCase().includes(searchTerm);
        return matchSpecialite && matchStatut && matchSearch;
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
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">
            <i class="fas fa-inbox fa-2x d-block mb-2"></i>Aucun enseignant trouvé</td></tr>`;
        return;
    }

    tbody.innerHTML = items.map(e => `
        <tr>
            <td><code>${e.id}</code></td>
            <td>
                <div class="d-flex align-items-center gap-2">
                    <div class="avatar-sm">${Utils.initials(e.fullName)}</div>
                    <div>
                        <div class="fw-semibold">${Utils.escapeHtml(e.fullName)}</div>
                        <small class="text-muted">${Utils.escapeHtml(e.email)}</small>
                    </div>
                </div>
            </td>
            <td>${Utils.escapeHtml(e.specialite)}</td>
            <td>${Utils.escapeHtml(e.grade)}</td>
            <td>${Utils.escapeHtml(e.telephone)}</td>
            <td>
                <span class="badge ${e.statut === 'Actif' ? 'bg-success' : 'bg-secondary'}">
                    ${e.statut}
                </span>
            </td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewEnseignant('${e.id}')" title="Voir">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editEnseignant('${e.id}')" title="Modifier">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="askDelete('${e.id}')" title="Supprimer">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function renderPagination(total, totalPages) {
    const info = document.getElementById('paginationInfo');
    const controls = document.getElementById('paginationControls');
    if (info) info.textContent = `${total} enseignant(s) — Page ${currentPage}/${totalPages}`;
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

function viewEnseignant(id) {
    window.location.href = `enseignants-details.html?id=${id}`;
}

function editEnseignant(id) {
    const ens = enseignantsData.find(e => e.id === id);
    if (ens) openFormModal(ens);
}

/* ============ FORMULAIRE ============ */

function initForm() {
    const modalEl = document.getElementById('formModal');
    if (!modalEl) return;
    formModal = new bootstrap.Modal(modalEl);

    document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
    document.getElementById('saveEnseignantBtn')?.addEventListener('click', saveForm);

    ['fNom','fPrenom','fEmail','fTelephone','fSpecialite','fGrade','fDateEmbauche']
        .forEach(id => {
            document.getElementById(id)?.addEventListener('input', validateField);
            document.getElementById(id)?.addEventListener('change', validateField);
        });
}

function openFormModal(enseignant) {
    const title = document.getElementById('formModalTitle');
    const editId = document.getElementById('editId');
    document.getElementById('enseignantForm').reset();
    clearErrors();

    if (enseignant) {
        title.innerHTML = '<i class="fas fa-user-pen me-2"></i>Modifier enseignant';
        editId.value = enseignant.id;
        document.getElementById('fNom').value = enseignant.nom;
        document.getElementById('fPrenom').value = enseignant.prenom;
        document.getElementById('fEmail').value = enseignant.email;
        document.getElementById('fTelephone').value = enseignant.telephone;
        document.getElementById('fSpecialite').value = enseignant.specialite;
        document.getElementById('fGrade').value = enseignant.grade;
        document.getElementById('fDateEmbauche').value = enseignant.dateEmbauche;
        document.getElementById('fStatut').value = enseignant.statut;
    } else {
        title.innerHTML = '<i class="fas fa-user-plus me-2"></i>Nouvel enseignant';
        editId.value = '';
        document.getElementById('fDateEmbauche').value = new Date().toISOString().slice(0, 10);
    }

    formModal.show();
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
    if (id === 'fNom' && val.length < 2) error = 'Minimum 2 caractères';
    if (id === 'fPrenom' && val.length < 2) error = 'Minimum 2 caractères';
    if (id === 'fEmail' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) error = 'Email invalide';
    if (id === 'fTelephone' && !/^[0-9]{10}$/.test(val)) error = '10 chiffres requis';
    if (id === 'fSpecialite' && !val) error = 'Champ obligatoire';
    if (id === 'fGrade' && !val) error = 'Champ obligatoire';
    if (id === 'fDateEmbauche' && new Date(val) > new Date()) error = 'Date passée requise';

    if (errEl) errEl.textContent = error;
    this.classList.toggle('is-invalid', !!error);
    this.classList.toggle('is-valid', !error && val.length > 0);
    return !error;
}

function saveForm() {
    const fields = ['fNom','fPrenom','fEmail','fTelephone','fSpecialite','fGrade','fDateEmbauche'];
    let ok = true;
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el && !validateField.call(el)) ok = false;
    });
    if (!ok) return;

    const editId = document.getElementById('editId').value;
    const data = {
        nom: document.getElementById('fNom').value.trim(),
        prenom: document.getElementById('fPrenom').value.trim(),
        email: document.getElementById('fEmail').value.trim(),
        telephone: document.getElementById('fTelephone').value.trim(),
        specialite: document.getElementById('fSpecialite').value,
        grade: document.getElementById('fGrade').value,
        dateEmbauche: document.getElementById('fDateEmbauche').value,
        statut: document.getElementById('fStatut').value
    };

    if (editId) {
        const idx = enseignantsData.findIndex(e => e.id === editId);
        if (idx !== -1) {
            enseignantsData[idx] = new Enseignant({ ...enseignantsData[idx], ...data });
        }
    } else {
        enseignantsData.push(new Enseignant(data));
    }

    saveEnseignants();
    formModal.hide();
    render();
    showToast(editId ? 'Enseignant modifié !' : 'Enseignant créé !', 'success');
}

/* ============ SUPPRESSION ============ */

function askDelete(id) {
    deleteTargetId = id;
    const ens = enseignantsData.find(e => e.id === id);
    if (!ens) return;
    const el = document.getElementById('deleteName');
    if (el) el.textContent = ens.fullName;
    new bootstrap.Modal(document.getElementById('deleteModal')).show();
}

function initDeleteModal() {
    const btn = document.getElementById('confirmDeleteBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (!deleteTargetId) return;
        enseignantsData = enseignantsData.filter(e => e.id !== deleteTargetId);
        saveEnseignants();
        bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
        deleteTargetId = null;
        render();
        showToast('Enseignant supprimé', 'success');
    });
}

/* ============ EXPORT CSV ============ */

function initExportCSV() {
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
        const filtered = getFiltered();
        const header = ['ID','Nom','Prénom','Email','Téléphone','Spécialité','Grade','Date Embauche','Statut'];
        const rows = filtered.map(e => [
            e.id, e.nom, e.prenom, e.email, e.telephone,
            e.specialite, e.grade, e.dateEmbauche, e.statut
        ]);
        const csv = [header, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `enseignants_${new Date().toISOString().slice(0, 10)}.csv`;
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