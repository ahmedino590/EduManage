/**
 * notes.js — CRUD complet Notes
 */

let notesData = [];
let currentPage = 1;
let perPage = 10;
let sortField = 'date';
let sortOrder = 'desc';
let searchTerm = '';
let filterType = 'all';
let filterCours = 'all';
let filterMention = 'all';
let deleteTargetId = null;
let formModal = null;

document.addEventListener('DOMContentLoaded', async () => {
    await i18n.ready;
    loadNotes();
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

function loadNotes() {
    const raw = storage.get('notes', []);
    notesData = raw.map(n => new Note(n));
}

function saveNotes() {
    storage.set('notes', notesData.map(n => n.toJSON()));
}

/* ============ QUERY PARAMS ============ */

function handleQueryParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('add') === '1') openFormModal(null);
    const editId = params.get('edit');
    if (editId) {
        const n = notesData.find(x => x.id === editId);
        if (n) openFormModal(n);
    }
}

/* ============ FILTRES ============ */

function initFilters() {
    document.getElementById('filterType')?.addEventListener('change', (e) => {
        filterType = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('filterCours')?.addEventListener('change', (e) => {
        filterCours = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('filterMention')?.addEventListener('change', (e) => {
        filterMention = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        filterType = 'all';
        filterCours = 'all';
        filterMention = 'all';
        searchTerm = '';
        const s = document.getElementById('searchInput');
        if (s) s.value = '';
        document.getElementById('filterType').value = 'all';
        document.getElementById('filterCours').value = 'all';
        document.getElementById('filterMention').value = 'all';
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
    let list = notesData.filter(n => {
        const matchType = filterType === 'all' || n.type === filterType;
        const matchCours = filterCours === 'all' || n.coursId === filterCours;
        const matchMention = filterMention === 'all' || n.mention === filterMention;
        const matchSearch = !searchTerm ||
            n.etudiantName.toLowerCase().includes(searchTerm) ||
            n.coursName.toLowerCase().includes(searchTerm) ||
            n.id.toLowerCase().includes(searchTerm);
        return matchType && matchCours && matchMention && matchSearch;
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
            <i class="fas fa-inbox fa-2x d-block mb-2"></i>Aucune note trouvée</td></tr>`;
        return;
    }

    tbody.innerHTML = items.map(n => `
        <tr>
            <td><code>${n.id}</code></td>
            <td class="fw-semibold">${Utils.escapeHtml(n.etudiantName)}</td>
            <td>${Utils.escapeHtml(n.coursName)}</td>
            <td>
                <span class="badge" style="background:${n.color};color:#fff;font-size:14px;">
                    ${Number(n.note).toFixed(2)} / 20
                </span>
            </td>
            <td><span class="badge bg-secondary">${n.type}</span></td>
            <td>${Utils.formatDate(n.date)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewNote('${n.id}')" title="Voir">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editNote('${n.id}')" title="Modifier">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="askDelete('${n.id}')" title="Supprimer">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function renderPagination(total, totalPages) {
    const info = document.getElementById('paginationInfo');
    const controls = document.getElementById('paginationControls');
    if (info) info.textContent = `${total} note(s) — Page ${currentPage}/${totalPages}`;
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

function viewNote(id) {
    window.location.href = `notes-details.html?id=${id}`;
}

function editNote(id) {
    const n = notesData.find(x => x.id === id);
    if (n) openFormModal(n);
}

/* ============ FORMULAIRE ============ */

function initForm() {
    const modalEl = document.getElementById('formModal');
    if (!modalEl) return;
    formModal = new bootstrap.Modal(modalEl);

    document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
    document.getElementById('saveNoteBtn')?.addEventListener('click', saveForm);

    ['fEtudiantId','fCoursId','fNote','fType','fDate','fCoefficient']
        .forEach(id => {
            document.getElementById(id)?.addEventListener('input', validateField);
            document.getElementById(id)?.addEventListener('change', validateField);
        });
}

function openFormModal(note) {
    const title = document.getElementById('formModalTitle');
    const editId = document.getElementById('editId');
    document.getElementById('noteForm').reset();
    clearErrors();

    populateEtudiantSelect();
    populateCoursSelect();

    if (note) {
        title.innerHTML = '<i class="fas fa-pen me-2"></i>Modifier note';
        editId.value = note.id;
        document.getElementById('fEtudiantId').value = note.etudiantId;
        document.getElementById('fCoursId').value = note.coursId;
        document.getElementById('fNote').value = note.note;
        document.getElementById('fType').value = note.type;
        document.getElementById('fDate').value = note.date;
        document.getElementById('fCoefficient').value = note.coefficient;
    } else {
        title.innerHTML = '<i class="fas fa-plus me-2"></i>Nouvelle note';
        editId.value = '';
        document.getElementById('fDate').value = new Date().toISOString().slice(0, 10);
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

function populateCoursSelect() {
    const select = document.getElementById('fCoursId');
    if (!select) return;
    const list = storage.get('cours', []) || [];
    select.innerHTML = '<option value="">-- Choisir un cours --</option>' +
        list.map(c => `<option value="${c.id}">${c.code} — ${c.intitule}</option>`).join('');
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
    if (id === 'fCoursId' && !val) error = 'Champ obligatoire';
    if (id === 'fNote' && (val === '' || isNaN(Number(val)) || Number(val) < 0 || Number(val) > 20))
        error = 'Note entre 0 et 20';
    if (id === 'fType' && !val) error = 'Champ obligatoire';
    if (id === 'fDate' && !val) error = 'Champ obligatoire';
    if (id === 'fCoefficient' && (Number(val) < 1)) error = 'Min 1';

    if (errEl) errEl.textContent = error;
    this.classList.toggle('is-invalid', !!error);
    this.classList.toggle('is-valid', !error && val.length > 0);
    return !error;
}

function saveForm() {
    const fields = ['fEtudiantId','fCoursId','fNote','fType','fDate','fCoefficient'];
    let ok = true;
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el && !validateField.call(el)) ok = false;
    });
    if (!ok) return;

    const editId = document.getElementById('editId').value;
    const data = {
        etudiantId: document.getElementById('fEtudiantId').value,
        coursId: document.getElementById('fCoursId').value,
        note: Number(document.getElementById('fNote').value),
        type: document.getElementById('fType').value,
        date: document.getElementById('fDate').value,
        coefficient: Number(document.getElementById('fCoefficient').value)
    };

    if (editId) {
        const idx = notesData.findIndex(n => n.id === editId);
        if (idx !== -1) {
            notesData[idx] = new Note({ ...notesData[idx], ...data });
        }
    } else {
        notesData.push(new Note(data));
    }

    saveNotes();
    formModal.hide();
    render();
    showToast(editId ? 'Note modifiée !' : 'Note créée !', 'success');
}

/* ============ SUPPRESSION ============ */

function askDelete(id) {
    deleteTargetId = id;
    const n = notesData.find(x => x.id === id);
    if (!n) return;
    const el = document.getElementById('deleteName');
    if (el) el.textContent = `${n.etudiantName} — ${n.coursName} (${n.note}/20)`;
    new bootstrap.Modal(document.getElementById('deleteModal')).show();
}

function initDeleteModal() {
    const btn = document.getElementById('confirmDeleteBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (!deleteTargetId) return;
        notesData = notesData.filter(n => n.id !== deleteTargetId);
        saveNotes();
        bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
        deleteTargetId = null;
        render();
        showToast('Note supprimée', 'success');
    });
}

/* ============ EXPORT CSV ============ */

function initExportCSV() {
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
        const filtered = getFiltered();
        const header = ['ID','Étudiant','Cours','Note','Type','Date','Coefficient','Mention'];
        const rows = filtered.map(n => [
            n.id, n.etudiantName, n.coursName,
            Number(n.note).toFixed(2), n.type, n.date, n.coefficient, n.mention
        ]);
        const csv = [header, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `notes_${new Date().toISOString().slice(0, 10)}.csv`;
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