let notesData = [], currentPage = 1, perPage = 10, sortField = 'date', sortOrder = 'desc';
let searchTerm = '', filterType = 'all', filterCours = 'all', deleteTargetId = null, formModal = null;

document.addEventListener('DOMContentLoaded', async () => {
    await i18n.ready;
    notesData = (storage.get('notes', []) || []).map(n => new Note(n));
    initFilters(); initSearch(); initPagination(); initForm(); initDeleteModal(); initExportCSV(); handleQueryParams(); render();
});

function saveNotes() { storage.set('notes', notesData.map(n => n.toJSON())); }
function handleQueryParams() { if (!Utils.isAdmin() && !Utils.isTeacher()) return; const p = new URLSearchParams(location.search); if (p.get('add') === '1') openFormModal(null); const id = p.get('edit'); if (id) { const n = notesData.find(x => x.id === id); if (n) openFormModal(n); } }
function initFilters() {
    document.getElementById('filterType')?.addEventListener('change', e => { filterType = e.target.value; currentPage = 1; render(); });
    document.getElementById('filterCours')?.addEventListener('change', e => { filterCours = e.target.value; currentPage = 1; render(); });
    document.getElementById('resetFilters')?.addEventListener('click', () => { filterType = 'all'; filterCours = 'all'; searchTerm = ''; const s = document.getElementById('searchInput'); if (s) s.value = ''; document.getElementById('filterType').value = 'all'; document.getElementById('filterCours').value = 'all'; currentPage = 1; render(); });
}
function initSearch() { const i = document.getElementById('searchInput'); if (!i) return; i.addEventListener('input', Utils.debounce(e => { searchTerm = e.target.value.trim().toLowerCase(); currentPage = 1; render(); }, 300)); }
function initPagination() { const s = document.getElementById('perPageSelect'); if (!s) return; s.addEventListener('change', e => { perPage = Number(e.target.value); currentPage = 1; render(); }); }

function getFiltered() {
    let coursDuProf = null;
    if (Utils.isTeacher()) {
        const ensId = Utils.getEnseignantId();
        coursDuProf = (storage.get('cours', []) || []).filter(c => c.enseignantId === ensId).map(c => c.id);
    }
    let list = notesData.filter(n => {
        if (Utils.isStudent() && n.etudiantId !== Utils.getEtudiantId()) return false;
        if (Utils.isTeacher() && !coursDuProf.includes(n.coursId)) return false;
        const t = filterType === 'all' || n.type === filterType;
        const c = filterCours === 'all' || n.coursId === filterCours;
        const q = !searchTerm || n.etudiantName.toLowerCase().includes(searchTerm) || n.coursName.toLowerCase().includes(searchTerm) || n.id.toLowerCase().includes(searchTerm);
        return t && c && q;
    });
    list.sort((a, b) => { let va = a[sortField] ?? '', vb = b[sortField] ?? ''; if (typeof va === 'string') va = va.toLowerCase(); if (typeof vb === 'string') vb = vb.toLowerCase(); return va < vb ? (sortOrder === 'asc' ? -1 : 1) : va > vb ? (sortOrder === 'asc' ? 1 : -1) : 0; });
    return list;
}
function render() { const f = getFiltered(), total = f.length, tp = Math.max(1, Math.ceil(total / perPage)); if (currentPage > tp) currentPage = tp; const st = (currentPage - 1) * perPage; renderTable(f.slice(st, st + perPage)); renderPagination(total, tp); renderCount(total); }

function renderTable(items) {
    const tb = document.getElementById('tableBody'); if (!tb) return;
    if (!items.length) { tb.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">Aucune note</td></tr>`; return; }
    const canEdit = Utils.isAdmin() || Utils.isTeacher();
    const canDelete = Utils.isAdmin();
    tb.innerHTML = items.map(n => `
        <tr>
            <td><code>${n.id}</code></td>
            <td class="fw-semibold">${Utils.escapeHtml(n.etudiantName)}</td>
            <td>${Utils.escapeHtml(n.coursName)}</td>
            <td><span class="badge" style="background:${n.color};color:#fff;">${Number(n.note).toFixed(2)} / 20</span></td>
            <td><span class="badge bg-secondary">${n.type}</span></td>
            <td>${Utils.formatDate(n.date)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-primary me-1" onclick="viewNote('${n.id}')"><i class="fas fa-eye"></i></button>
                ${canEdit ? `<button class="btn btn-sm btn-outline-warning me-1" onclick="editNote('${n.id}')"><i class="fas fa-pen"></i></button>` : ''}
                ${canDelete ? `<button class="btn btn-sm btn-outline-danger" onclick="askDelete('${n.id}')"><i class="fas fa-trash"></i></button>` : ''}
            </td>
        </tr>`).join('');
}
function renderPagination(total, tp) { const i = document.getElementById('paginationInfo'), c = document.getElementById('paginationControls'); if (i) i.textContent = `${total} note(s) — Page ${currentPage}/${tp}`; if (!c) return; let h = `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage - 1});return false;">«</a></li>`; for (let k = 1; k <= tp; k++) { if (k === 1 || k === tp || Math.abs(k - currentPage) <= 1) h += `<li class="page-item ${k === currentPage ? 'active' : ''}"><a class="page-link" href="#" onclick="goToPage(${k});return false;">${k}</a></li>`; else if (Math.abs(k - currentPage) === 2) h += `<li class="page-item disabled"><span class="page-link">…</span></li>`; } h += `<li class="page-item ${currentPage === tp ? 'disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage + 1});return false;">»</a></li>`; c.innerHTML = h; }
function renderCount(t) { const e = document.getElementById('totalCount'); if (e) e.textContent = t; }
function goToPage(p) { const tp = Math.max(1, Math.ceil(getFiltered().length / perPage)); if (p < 1 || p > tp) return; currentPage = p; render(); }
function sortBy(f) { if (sortField === f) sortOrder = sortOrder === 'asc' ? 'desc' : 'asc'; else { sortField = f; sortOrder = 'asc'; } render(); }
function viewNote(id) { location.href = `notes-details.html?id=${id}`; }
function editNote(id) { if (!Utils.isAdmin() && !Utils.isTeacher()) return; const n = notesData.find(x => x.id === id); if (n) openFormModal(n); }
function initForm() { const m = document.getElementById('formModal'); if (!m) return; formModal = new bootstrap.Modal(m); if (Utils.isAdmin() || Utils.isTeacher()) { document.getElementById('addBtn')?.addEventListener('click', () => openFormModal(null)); document.getElementById('saveNoteBtn')?.addEventListener('click', saveForm); } else { const b = document.getElementById('addBtn'); if (b) b.style.display = 'none'; } ['fEtudiantId','fCoursId','fNote','fType','fDate','fCoefficient'].forEach(id => { document.getElementById(id)?.addEventListener('input', validateField); document.getElementById(id)?.addEventListener('change', validateField); }); }
function openFormModal(note) { if (!Utils.isAdmin() && !Utils.isTeacher()) return; const t = document.getElementById('formModalTitle'), id = document.getElementById('editId'); document.getElementById('noteForm').reset(); clearErrors(); populateEtudiantSelect(); populateCoursSelect(); if (note) { t.innerHTML = 'Modifier note'; id.value = note.id; document.getElementById('fEtudiantId').value = note.etudiantId; document.getElementById('fCoursId').value = note.coursId; document.getElementById('fNote').value = note.note; document.getElementById('fType').value = note.type; document.getElementById('fDate').value = note.date; document.getElementById('fCoefficient').value = note.coefficient; } else { t.innerHTML = 'Nouvelle note'; id.value = ''; document.getElementById('fDate').value = new Date().toISOString().slice(0, 10); } formModal.show(); }
function populateEtudiantSelect() { const s = document.getElementById('fEtudiantId'); if (!s) return; const list = storage.get('etudiants', []) || []; s.innerHTML = '<option value="">-- Étudiant --</option>' + list.map(e => `<option value="${e.id}">${e.prenom} ${e.nom}</option>`).join(''); }
function populateCoursSelect() { const s = document.getElementById('fCoursId'); if (!s) return; let list = storage.get('cours', []) || []; if (Utils.isTeacher()) list = list.filter(c => c.enseignantId === Utils.getEnseignantId()); s.innerHTML = '<option value="">-- Cours --</option>' + list.map(c => `<option value="${c.id}">${c.code} — ${c.intitule}</option>`).join(''); }
function clearErrors() { document.querySelectorAll('.error-message').forEach(e => e.textContent = ''); document.querySelectorAll('.form-control,.form-select').forEach(e => e.classList.remove('is-invalid','is-valid')); }
function validateField() { const id = this.id, v = this.value.trim(), e = document.getElementById('err' + id.replace('f','')); let err = ''; if (id === 'fEtudiantId' || id === 'fCoursId' || id === 'fType' || id === 'fDate') { if (!v) err = 'Requis'; } if (id === 'fNote' && (v === '' || isNaN(Number(v)) || Number(v) < 0 || Number(v) > 20)) err = '0-20'; if (id === 'fCoefficient' && Number(v) < 1) err = 'Min 1'; if (e) e.textContent = err; this.classList.toggle('is-invalid', !!err); this.classList.toggle('is-valid', !err && v.length > 0); return !err; }
function saveForm() { if (!Utils.isAdmin() && !Utils.isTeacher()) return; const fs = ['fEtudiantId','fCoursId','fNote','fType','fDate','fCoefficient']; let ok = true; fs.forEach(id => { const el = document.getElementById(id); if (el && !validateField.call(el)) ok = false; }); if (!ok) return; const eid = document.getElementById('editId').value; const d = { etudiantId: document.getElementById('fEtudiantId').value, coursId: document.getElementById('fCoursId').value, note: Number(document.getElementById('fNote').value), type: document.getElementById('fType').value, date: document.getElementById('fDate').value, coefficient: Number(document.getElementById('fCoefficient').value) }; if (eid) { const i = notesData.findIndex(x => x.id === eid); if (i !== -1) notesData[i] = new Note({ ...notesData[i], ...d }); } else notesData.push(new Note(d)); saveNotes(); formModal.hide(); render(); showToast(eid ? 'Note modifiée !' : 'Note créée !', 'success'); }
function askDelete(id) { if (!Utils.isAdmin()) return; deleteTargetId = id; const n = notesData.find(x => x.id === id); if (!n) return; document.getElementById('deleteName').textContent = `${n.etudiantName} — ${n.coursName}`; new bootstrap.Modal(document.getElementById('deleteModal')).show(); }
function initDeleteModal() { document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => { if (!Utils.isAdmin() || !deleteTargetId) return; notesData = notesData.filter(n => n.id !== deleteTargetId); saveNotes(); bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide(); deleteTargetId = null; render(); showToast('Note supprimée', 'success'); }); }
function initExportCSV() { document.getElementById('exportCsvBtn')?.addEventListener('click', () => { const f = getFiltered(); const h = ['ID','Étudiant','Cours','Note','Type','Date']; const rows = f.map(n => [n.id, n.etudiantName, n.coursName, n.note, n.type, n.date]); const csv = [h, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n'); const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })); const a = document.createElement('a'); a.href = url; a.download = `notes_${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url); showToast('CSV téléchargé', 'success'); }); }
function showToast(m, t = 'success') { if (typeof Swal !== 'undefined') Swal.fire({ toast: true, position: 'top-end', icon: t, title: m, showConfirmButton: false, timer: 2500 }); else alert(m); }