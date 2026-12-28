/**
 * etudiants.js — CRUD complet Étudiants
 * Liste + filtres + pagination + recherche + formulaire + suppression + CSV
 */

let etudiantsData = [];
let currentPage = 1;
let perPage = 10;
let sortField = 'nom';
let sortOrder = 'asc';
let searchTerm = '';
let filterFiliere = 'all';
let filterStatut = 'all';
let deleteTargetId = null;
let formModal = null;

document.addEventListener('DOMContentLoaded', async () => {
    await i18n.ready;
    loadEtudiants();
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

function loadEtudiants() {
    const raw = storage.get('etudiants', []);
    etudiantsData = raw.map(e => new Etudiant(e));
}

function saveEtudiants() {
    storage.set('etudiants', etudiantsData.map(e => e.toJSON()));
}

/* ============ QUERY PARAMS (add / edit) ============ */

function handleQueryParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('add') === '1') openFormModal(null);
    const editId = params.get('edit');
    if (editId) {
        const etu = etudiantsData.find(e => e.id === editId);
        if (etu) openFormModal(etu);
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
    let list = etudiantsData.filter(e => {
        const matchFiliere = filterFiliere === 'all' || e.filiere === filterFiliere;
        const matchStatut = filterStatut === 'all' || e.statut === filterStatut;
        const matchSearch = !searchTerm ||
            e.nom.toLowerCase().includes(searchTerm) ||
            e.prenom.toLowerCase().includes(searchTerm) ||
            e.email.toLowerCase().includes(searchTerm) ||
            e.id.toLowerCase().includes(searchTerm);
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
}

function renderTable(items) {
    const tbody = document.getElementById('tableBody');
    if (!tbody) return;

    if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">
            <i class="fas fa-inbox fa-2x d-block mb-2"></i>Aucun étudiant trouvé</td></tr>`;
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
            <td>${Utils.escapeHtml(e.filiere)}</td>
            <td>${Utils.escapeHtml(e.niveau)}</td>
            <td>${Utils.escapeHtml(e.telephone)}</td>
            <td>
                <span class="badge ${e.statut === 'Actif' ? 'bg-success' : 'bg-secondary'}">
                    ${e.statut}
                </span>
            </td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewEtudiant('${e.id}')" title="Voir">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editEtudiant('${e.id}')" title="Modifier">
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
    if (info) info.textContent = `${total} étudiant(s) — Page ${currentPage}/${totalPages}`;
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

function viewEtudiant(id) {
    window.location.href = `etudiants-details.html?id=${id}`;
}

function editEtudiant(id) {
    const etu = etudiantsData.find(e => e.id === id);
    if (etu) openFormModal(etu);
}

/* ============ FORMULAIRE ============ */

function initForm() {
    const modalEl = document.getElementById('formModal');
    if (!modalEl) return;
    formModal = new bootstrap.Modal(modalEl);

    document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
    document.getElementById('saveEtudiantBtn')?.addEventListener('click', saveForm);

    // Validation en temps réel
    ['fNom','fPrenom','fEmail','fTelephone','fDateNaissance','fFiliere','fNiveau','fAdresse']
        .forEach(id => {
            document.getElementById(id)?.addEventListener('input', validateField);
            document.getElementById(id)?.addEventListener('change', validateField);
        });
}

function openFormModal(etudiant) {
    const title = document.getElementById('formModalTitle');
    const editId = document.getElementById('editId');

    // Reset
    document.getElementById('etudiantForm').reset();
    clearErrors();

    if (etudiant) {
        title.innerHTML = '<i class="fas fa-user-pen me-2"></i>Modifier étudiant';
        editId.value = etudiant.id;
        document.getElementById('fNom').value = etudiant.nom;
        document.getElementById('fPrenom').value = etudiant.prenom;
        document.getElementById('fEmail').value = etudiant.email;
        document.getElementById('fTelephone').value = etudiant.telephone;
        document.getElementById('fDateNaissance').value = etudiant.dateNaissance;
        document.getElementById('fGenre').value = etudiant.genre;
        document.getElementById('fFiliere').value = etudiant.filiere;
        document.getElementById('fNiveau').value = etudiant.niveau;
        document.getElementById('fStatut').value = etudiant.statut;
        document.getElementById('fDateInscription').value = etudiant.dateInscription;
        document.getElementById('fAdresse').value = etudiant.adresse;
    } else {
        title.innerHTML = '<i class="fas fa-user-plus me-2"></i>Nouvel étudiant';
        editId.value = '';
        document.getElementById('fDateInscription').value = new Date().toISOString().slice(0, 10);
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
    if (id === 'fDateNaissance' && new Date(val) >= new Date()) error = 'Date passée requise';
    if ((id === 'fFiliere' || id === 'fNiveau' || id === 'fAdresse') && !val) error = 'Champ obligatoire';

    if (errEl) errEl.textContent = error;
    this.classList.toggle('is-invalid', !!error);
    this.classList.toggle('is-valid', !error && val.length > 0);
    return !error;
}

function saveForm() {
    // Valider tous les champs
    const fields = ['fNom','fPrenom','fEmail','fTelephone','fDateNaissance','fFiliere','fNiveau','fAdresse'];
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
        dateNaissance: document.getElementById('fDateNaissance').value,
        genre: document.getElementById('fGenre').value,
        filiere: document.getElementById('fFiliere').value,
        niveau: document.getElementById('fNiveau').value,
        statut: document.getElementById('fStatut').value,
        dateInscription: document.getElementById('fDateInscription').value || new Date().toISOString().slice(0, 10),
        adresse: document.getElementById('fAdresse').value.trim()
    };

    if (editId) {
        const idx = etudiantsData.findIndex(e => e.id === editId);
        if (idx !== -1) {
            etudiantsData[idx] = new Etudiant({ ...etudiantsData[idx], ...data });
        }
    } else {
        etudiantsData.push(new Etudiant(data));
    }

    saveEtudiants();
    formModal.hide();
    render();
    showToast(editId ? 'Étudiant modifié !' : 'Étudiant créé !', 'success');
}

/* ============ SUPPRESSION ============ */

function askDelete(id) {
    deleteTargetId = id;
    const etu = etudiantsData.find(e => e.id === id);
    if (!etu) return;
    const el = document.getElementById('deleteName');
    if (el) el.textContent = etu.fullName;
    new bootstrap.Modal(document.getElementById('deleteModal')).show();
}

function initDeleteModal() {
    const btn = document.getElementById('confirmDeleteBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (!deleteTargetId) return;
        etudiantsData = etudiantsData.filter(e => e.id !== deleteTargetId);
        saveEtudiants();
        bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
        deleteTargetId = null;
        render();
        showToast('Étudiant supprimé', 'success');
    });
}

/* ============ EXPORT CSV ============ */

function initExportCSV() {
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
        const filtered = getFiltered();
        const header = ['ID','Nom','Prénom','Email','Date Naissance','Genre','Téléphone','Adresse','Filière','Niveau','Statut','Date Inscription'];
        const rows = filtered.map(e => [
            e.id, e.nom, e.prenom, e.email, e.dateNaissance, e.genre,
            e.telephone, e.adresse, e.filiere, e.niveau, e.statut, e.dateInscription
        ]);
        const csv = [header, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `etudiants_${new Date().toISOString().slice(0, 10)}.csv`;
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