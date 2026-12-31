// js/crud/classes.js — Page « classes » : liste, recherche, filtres, tri, pagination, ajout, modification, suppression et export CSV.
/**
 * classes.js — CRUD Classes avec filtrage par rôle
 */

// État de la page : données, filtres, tri et pagination.
let classesData = [], currentPage = 1, perPage = 10, sortField = 'nom', sortOrder = 'asc';
let searchTerm = '', filterFiliere = 'all', filterNiveau = 'all', deleteTargetId = null, formModal = null;

// Point d’entrée : exécuté quand la page est chargée.
document.addEventListener('DOMContentLoaded', async () => {
    // Seul l'étudiant est bloqué
    if (Utils.isStudent()) {
        window.location.href = '../dashboard.html';
        return;
    }

    await i18n.ready;

    classesData = (storage.get('classes', []) || []).map(c => new Classe(c));

    initFilters();
    initSearch();
    initPagination();
    initForm();
    initDeleteModal();
    initExportCSV();
    handleQueryParams();
    render();
});

// Enregistre la liste des classes.
function saveClasses() {
    storage.set('classes', classesData.map(c => c.toJSON()));
}

// Ouvre le formulaire si l’URL contient ?add=1 ou ?edit=ID.
function handleQueryParams() {
    if (!Utils.isAdmin()) return;
    const p = new URLSearchParams(location.search);
    if (p.get('add') === '1') openFormModal(null);
    const id = p.get('edit');
    if (id) {
        const c = classesData.find(x => x.id === id);
        if (c) openFormModal(c);
    }
}

// Relie les filtres et le bouton de réinitialisation.
function initFilters() {
    document.getElementById('filterFiliere')?.addEventListener('change', e => {
        filterFiliere = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('filterNiveau')?.addEventListener('change', e => {
        filterNiveau = e.target.value;
        currentPage = 1;
        render();
    });
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        filterFiliere = 'all';
        filterNiveau = 'all';
        searchTerm = '';
        const s = document.getElementById('searchInput');
        if (s) s.value = '';
        document.getElementById('filterFiliere').value = 'all';
        document.getElementById('filterNiveau').value = 'all';
        currentPage = 1;
        render();
    });
}

// Recherche avec un délai de 300 ms après la frappe.
function initSearch() {
    const i = document.getElementById('searchInput');
    if (!i) return;
    i.addEventListener('input', Utils.debounce(e => {
        searchTerm = e.target.value.trim().toLowerCase();
        currentPage = 1;
        render();
    }, 300));
}

// Gère le nombre de lignes par page.
function initPagination() {
    const s = document.getElementById('perPageSelect');
    if (!s) return;
    s.addEventListener('change', e => {
        perPage = Number(e.target.value);
        currentPage = 1;
        render();
    });
}

// Retourne la liste filtrée et triée.
function getFiltered() {
    let base = classesData;

    // Filtre par rôle : l'enseignant ne voit que ses classes
    if (Utils.isTeacher()) {
        const ensId = Utils.getEnseignantId();
        const mesCours = (storage.get('cours', []) || []).filter(c => c.enseignantId === ensId);
        const mesClasseIds = mesCours.map(c => c.classeId);
        base = classesData.filter(c => mesClasseIds.includes(c.id));
    }

    let list = base.filter(c => {
        const f = filterFiliere === 'all' || c.filiere === filterFiliere;
        const n = filterNiveau === 'all' || c.niveau === filterNiveau;
        const q = !searchTerm ||
            c.nom.toLowerCase().includes(searchTerm) ||
            c.filiere.toLowerCase().includes(searchTerm) ||
            c.id.toLowerCase().includes(searchTerm);
        return f && n && q;
    });

    list.sort((a, b) => {
        let va = a[sortField] ?? '';
        let vb = b[sortField] ?? '';
        if (typeof va === 'string') va = va.toLowerCase();
        if (typeof vb === 'string') vb = vb.toLowerCase();
        return va < vb ? (sortOrder === 'asc' ? -1 : 1) : va > vb ? (sortOrder === 'asc' ? 1 : -1) : 0;
    });

    return list;
}

// Actualise le tableau, la pagination et le compteur.
function render() {
    const f = getFiltered();
    const total = f.length;
    const tp = Math.max(1, Math.ceil(total / perPage));
    if (currentPage > tp) currentPage = tp;
    const st = (currentPage - 1) * perPage;

    renderTable(f.slice(st, st + perPage));
    renderPagination(total, tp);
    renderCount(total);
}

// Construit les lignes du tableau HTML.
function renderTable(items) {
    const tb = document.getElementById('tableBody');
    if (!tb) return;

    if (!items.length) {
        tb.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">
            <i class="fas fa-inbox fa-2x d-block mb-2"></i>Aucune classe trouvée</td></tr>`;
        return;
    }

    const isAdmin = Utils.isAdmin();

    tb.innerHTML = items.map(c => {
        const nb = (storage.get('etudiants', []) || []).filter(e => e.classeId === c.id).length;
        return `
        <tr>
            <td><code>${c.id}</code></td>
            <td class="fw-semibold">${Utils.escapeHtml(c.nom)}</td>
            <td>${Utils.escapeHtml(c.niveau)}</td>
            <td>${Utils.escapeHtml(c.filiere)}</td>
            <td><span class="badge bg-primary">${nb} / ${c.capacite}</span></td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewClasse('${c.id}')" title="Voir">
                    <i class="fas fa-eye"></i>
                </button>
                ${isAdmin ? `
                <button class="btn btn-sm btn-outline-warning me-1" onclick="editClasse('${c.id}')" title="Modifier">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="askDelete('${c.id}')" title="Supprimer">
                    <i class="fas fa-trash"></i>
                </button>` : ''}
            </td>
        </tr>`;
    }).join('');
}

// Construit les boutons de pages.
function renderPagination(total, tp) {
    const i = document.getElementById('paginationInfo');
    const c = document.getElementById('paginationControls');
    if (i) i.textContent = `${total} classe(s) — Page ${currentPage}/${tp}`;
    if (!c) return;

    let h = `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="goToPage(${currentPage - 1});return false;">«</a></li>`;

    for (let k = 1; k <= tp; k++) {
        if (k === 1 || k === tp || Math.abs(k - currentPage) <= 1) {
            h += `<li class="page-item ${k === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="goToPage(${k});return false;">${k}</a></li>`;
        } else if (Math.abs(k - currentPage) === 2) {
            h += `<li class="page-item disabled"><span class="page-link">…</span></li>`;
        }
    }

    h += `<li class="page-item ${currentPage === tp ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="goToPage(${currentPage + 1});return false;">»</a></li>`;

    c.innerHTML = h;
}

// Affiche le nombre total de résultats.
function renderCount(t) {
    const e = document.getElementById('totalCount');
    if (e) e.textContent = t;
}

// Change de page si le numéro est valide.
function goToPage(p) {
    const tp = Math.max(1, Math.ceil(getFiltered().length / perPage));
    if (p < 1 || p > tp) return;
    currentPage = p;
    render();
}

// Trie par colonne ; un second clic inverse l’ordre.
function sortBy(f) {
    if (sortField === f) sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
    else { sortField = f; sortOrder = 'asc'; }
    render();
}

// Ouvre la page de détails.
function viewClasse(id) {
    location.href = `classes-details.html?id=${id}`;
}

// Ouvre le formulaire de modification.
function editClasse(id) {
    if (!Utils.isAdmin()) return;
    const c = classesData.find(x => x.id === id);
    if (c) openFormModal(c);
}

// Prépare la fenêtre du formulaire et la validation en direct.
function initForm() {
    const m = document.getElementById('formModal');
    if (!m) return;
    formModal = new bootstrap.Modal(m);

    if (Utils.isAdmin()) {
        document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null));
        document.getElementById('saveClasseBtn')?.addEventListener('click', saveForm);
    } else {
        const b = document.getElementById('addBtn');
        if (b) b.style.display = 'none';
    }

    ['fNom','fNiveau','fFiliere','fCapacite'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', validateField);
        document.getElementById(id)?.addEventListener('change', validateField);
    });
}

// Ouvre le formulaire vide (ajout) ou rempli (modification).
function openFormModal(c) {
    if (!Utils.isAdmin()) return;
    const t = document.getElementById('formModalTitle');
    const id = document.getElementById('editId');
    document.getElementById('classeForm').reset();
    clearErrors();

    if (c) {
        t.innerHTML = 'Modifier classe';
        id.value = c.id;
        document.getElementById('fNom').value = c.nom;
        document.getElementById('fNiveau').value = c.niveau;
        document.getElementById('fFiliere').value = c.filiere;
        document.getElementById('fCapacite').value = c.capacite;
    } else {
        t.innerHTML = 'Nouvelle classe';
        id.value = '';
        document.getElementById('fCapacite').value = 30;
    }

    formModal.show();
}

// Efface les messages d’erreur du formulaire.
function clearErrors() {
    document.querySelectorAll('.error-message').forEach(e => e.textContent = '');
    document.querySelectorAll('.form-control,.form-select').forEach(e => e.classList.remove('is-invalid','is-valid'));
}

// Vérifie un champ et affiche son erreur.
function validateField() {
    const id = this.id, v = this.value.trim(), e = document.getElementById('err' + id.replace('f',''));
    let err = '';
    if (id === 'fNom' && v.length < 2) err = 'Min 2 caractères';
    if (id === 'fNiveau' && !v) err = 'Champ obligatoire';
    if (id === 'fFiliere' && !v) err = 'Champ obligatoire';
    if (id === 'fCapacite' && (Number(v) < 1 || Number(v) > 100)) err = '1 à 100';
    if (e) e.textContent = err;
    this.classList.toggle('is-invalid', !!err);
    this.classList.toggle('is-valid', !err && v.length > 0);
    return !err;
}

// Valide le formulaire puis ajoute ou modifie l’élément.
function saveForm() {
    if (!Utils.isAdmin()) return;
    const fs = ['fNom','fNiveau','fFiliere','fCapacite'];
    let ok = true;
    fs.forEach(id => {
        const el = document.getElementById(id);
        if (el && !validateField.call(el)) ok = false;
    });
    if (!ok) return;

    const eid = document.getElementById('editId').value;
    const d = {
        nom: document.getElementById('fNom').value.trim(),
        niveau: document.getElementById('fNiveau').value,
        filiere: document.getElementById('fFiliere').value,
        capacite: Number(document.getElementById('fCapacite').value)
    };

    if (eid) {
        const i = classesData.findIndex(x => x.id === eid);
        if (i !== -1) classesData[i] = new Classe({ ...classesData[i], ...d });
    } else {
        classesData.push(new Classe(d));
    }

    saveClasses();
    formModal.hide();
    render();
    showToast(eid ? 'Classe modifiée !' : 'Classe créée !', 'success');
}

// Demande confirmation avant de supprimer.
function askDelete(id) { if (Utils.bloquerSiLie('classes', id)) return;
    if (!Utils.isAdmin()) return;
    deleteTargetId = id;
    const c = classesData.find(x => x.id === id);
    if (!c) return;
    document.getElementById('deleteName').textContent = c.nom;
    new bootstrap.Modal(document.getElementById('deleteModal')).show();
}

// Supprime l’élément après confirmation.
function initDeleteModal() {
    document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => {
        if (!Utils.isAdmin() || !deleteTargetId) return;
        classesData = classesData.filter(c => c.id !== deleteTargetId);
        saveClasses();
        bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
        deleteTargetId = null;
        render();
        showToast('Classe supprimée', 'success');
    });
}

// Télécharge la liste filtrée au format CSV.
function initExportCSV() {
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
        const f = getFiltered();
        const h = ['ID','Nom','Niveau','Filière','Capacité'];
        const rows = f.map(c => [c.id, c.nom, c.niveau, c.filiere, c.capacite]);
        const csv = [h, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
        const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `classes_${new Date().toISOString().slice(0,10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('CSV téléchargé', 'success');
    });
}

// Affiche une courte notification.
function showToast(m, t = 'success') {
    if (typeof Swal !== 'undefined') {
        Swal.fire({ toast: true, position: 'top-end', icon: t, title: m, showConfirmButton: false, timer: 2500 });
    } else {
        alert(m);
    }
}