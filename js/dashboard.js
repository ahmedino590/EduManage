// js/dashboard.js — Tableau de bord : indicateurs (KPI), filtres et graphiques selon le rôle.
// État de la page : données, filtres, tri et pagination.
// charts garde chaque graphique créé (clé = id du canvas) pour pouvoir le détruire avant de le redessiner.
let charts = {};
// État de la page : données, filtres, tri et pagination.
let dashboardData = { etudiants: [], enseignants: [], cours: [], notes: [], inscriptions: [], classes: [] };

// Point d’entrée : exécuté quand la page est chargée.
document.addEventListener('DOMContentLoaded', async () => {
    try {
        if (typeof i18n !== 'undefined' && i18n.ready) await i18n.ready;
        await waitForChart();
        dashboardData = await loadData();
        renderAll(dashboardData);
    } catch (err) { console.error('❌ dashboard:', err); }
    bindFilters();
});

// Attend le chargement de la bibliothèque Chart.js.
function waitForChart() {
    // Promise résolue dès que Chart.js est disponible (vérification toutes les 100 ms, 50 essais au maximum).
    return new Promise((resolve) => {
        let tries = 0;
        const check = () => {
            if (typeof Chart !== 'undefined') return resolve();
            if (tries++ > 50) return resolve();
            setTimeout(check, 100);
        };
        check();
    });
}

// Redessine le tableau de bord quand un filtre change.
function bindFilters() {
    document.getElementById('filterPeriod')?.addEventListener('change', () => renderAll(dashboardData));
    document.getElementById('filterFiliere')?.addEventListener('change', () => renderAll(dashboardData));
    document.getElementById('resetFilters')?.addEventListener('click', () => {
        const p = document.getElementById('filterPeriod'); if (p) p.value = 'all';
        const f = document.getElementById('filterFiliere'); if (f) f.value = 'all';
        renderAll(dashboardData);
    });
}

// Lit les données et ne garde que celles autorisées pour le rôle.
async function loadData() {
    const keys = ['classes','etudiants','enseignants','cours','notes','inscriptions'];
    let data = {};
    // Lit les 6 listes du localStorage dans un seul objet data.
    keys.forEach(k => data[k] = storage.get(k, []));

    const role = Utils.getRole();

    // ==== LOGIQUE ÉTUDIANT ====
    if (role === 'student') {
        const etuId = Utils.getEtudiantId();
        const etu = data.etudiants.find(e => e.id === etuId);
        const mesNotes = data.notes.filter(n => n.etudiantId === etuId);
        const mesInscriptions = data.inscriptions.filter(i => i.etudiantId === etuId);
        const maClasse = etu ? data.classes.find(c => c.id === etu.classeId) : null;
        const mesCours = maClasse ? data.cours.filter(c => c.classeId === maClasse.id) : [];

        data.etudiants = etu ? [etu] : [];
        data.enseignants = [];
        data.classes = maClasse ? [maClasse] : [];
        data.cours = mesCours;
        data.notes = mesNotes;
        data.inscriptions = mesInscriptions;
    }

    // ==== LOGIQUE ENSEIGNANT ====
    if (role === 'teacher') {
        const ensId = Utils.getEnseignantId();
        const mesCours = data.cours.filter(c => c.enseignantId === ensId);
        const mesCoursIds = mesCours.map(c => c.id);
        const mesNotes = data.notes.filter(n => mesCoursIds.includes(n.coursId));
        // new Set supprime les doublons, puis [...] le reconvertit en tableau.
        const mesClassesIds = [...new Set(mesCours.map(c => c.classeId))];
        const mesClasses = data.classes.filter(c => mesClassesIds.includes(c.id));
        const mesEtudiants = data.etudiants.filter(e => mesClassesIds.includes(e.classeId));

        data.etudiants = mesEtudiants;
        data.cours = mesCours;
        data.notes = mesNotes;
        data.enseignants = data.enseignants.filter(e => e.id === ensId);
        data.classes = mesClasses;
        data.inscriptions = [];
    }

    return data;
}

// Filtre les données par période et par filière.
function applyFilters(data) {
    const period = document.getElementById('filterPeriod')?.value || 'all';
    const filiere = document.getElementById('filterFiliere')?.value || 'all';
    const now = new Date();
    // Date de début de chaque période ; une donnée est gardée si sa date est postérieure à ce début.
    const startOf = {
        day: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        week: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7),
        month: new Date(now.getFullYear(), now.getMonth(), 1),
        year: new Date(now.getFullYear(), 0, 1)
    };
    const inPeriod = (d) => { if (period === 'all' || !d) return true; return new Date(d) >= startOf[period]; };

    // Object.fromEntries transforme [[id, classe], ...] en objet { id: classe } pour retrouver une classe rapidement.
    const classesMap = Object.fromEntries((data.classes || []).map(c => [c.id, c]));
    const matchFiliereEtu = (e) => {
        if (filiere === 'all') return true;
        const c = classesMap[e.classeId];
        return c && c.filiere === filiere;
    };

    const etudiants = (data.etudiants || []).filter(e => inPeriod(e.dateInscription) && matchFiliereEtu(e));
    const etudiantIds = new Set(etudiants.map(e => e.id));
    const notes = (data.notes || []).filter(n => etudiantIds.has(n.etudiantId) && inPeriod(n.date));

    return {
        etudiants,
        enseignants: data.enseignants || [],
        cours: data.cours || [],
        notes,
        inscriptions: data.inscriptions || [],
        classes: data.classes || []
    };
}

// Actualise les indicateurs et les graphiques.
function renderAll(data) {
    const filtered = applyFilters(data);
    renderKPIs(filtered);
    renderCharts(filtered);
}

// Affiche les chiffres clés et cache ceux non autorisés.
function renderKPIs(data) {
    const role = Utils.getRole();

    setText('kpiStudents', data.etudiants.length);
    setText('kpiTeachers', data.enseignants.length);
    setText('kpiCourses', data.cours.length);
    setText('kpiGrades', data.notes.length);
    setText('kpiEnroll', data.inscriptions.length);

    // reduce additionne toutes les notes, puis on divise par leur nombre ; toFixed(2) garde 2 décimales.
    const moy = data.notes.length
        ? (data.notes.reduce((s, n) => s + Number(n.note || 0), 0) / data.notes.length).toFixed(2)
        : '0.00';
    setText('kpiAverage', moy);

    // closest() remonte jusqu'à la carte .kpi-card qui contient l'élément, pour la masquer selon le rôle.
    const hideCard = (id) => {
        const card = document.getElementById(id)?.closest('.kpi-card');
        if (card) card.style.display = 'none';
    };

    if (role === 'teacher') {
        hideCard('kpiTeachers');
        hideCard('kpiEnroll');
    }

    if (role === 'student') {
        hideCard('kpiStudents');
        hideCard('kpiTeachers');
        hideCard('kpiEnroll');
    }
}

// Écrit une valeur dans un élément de la page.
function setText(id, v) { const e = document.getElementById(id); if (e) e.textContent = v; }
const COLORS = ['#667eea','#f59e0b','#10b981','#0ea5e9','#ec4899','#8b5cf6','#ef4444','#14b8a6'];

// Choisit les graphiques selon le rôle.
function renderCharts(data) {
    if (typeof Chart === 'undefined') return;
    const role = Utils.getRole();

    const hideChartCard = (canvasId) => {
        const card = document.getElementById(canvasId)?.closest('.chart-card');
        if (card) card.style.display = 'none';
    };

    // ==== ADMIN : tous les graphiques ====
    if (role === 'admin') {
        renderAdminCharts(data);
        return;
    }

    // ==== PROF / ÉTUDIANT : uniquement un Bar Chart des moyennes par matière ====
    hideChartCard('pieChart');
    hideChartCard('donutChart');
    hideChartCard('barChart');
    hideChartCard('lineChart');

    // Regroupe les notes par cours : { coursId: [note1, note2, ...] }, puis calcule la moyenne de chaque cours.
    const notesParCours = {};
    (data.notes || []).forEach(n => {
        if (!notesParCours[n.coursId]) notesParCours[n.coursId] = [];
        notesParCours[n.coursId].push(Number(n.note || 0));
    });
    const coursMap = Object.fromEntries((storage.get('cours', []) || []).map(c => [c.id, c.intitule]));
    const labelsMat = Object.keys(notesParCours).map(id => coursMap[id] || id);
    const moys = Object.values(notesParCours).map(arr =>
        Number((arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(2))
    );

    const titleEl = document.querySelector('#radarChart')?.closest('.chart-card')?.querySelector('.chart-title');
    const subEl = document.querySelector('#radarChart')?.closest('.chart-card')?.querySelector('.chart-subtitle');
    if (titleEl) titleEl.textContent = role === 'student' ? 'Mes notes par matière' : 'Moyennes par matière';
    if (subEl) subEl.textContent = 'Bar Chart';

    drawChart('radarChart', 'bar', {
        labels: labelsMat,
        datasets: [{
            label: role === 'student' ? 'Mes notes /20' : 'Moyenne /20',
            data: moys,
            backgroundColor: COLORS,
            borderRadius: 8
        }]
    }, {
        scales: {
            y: { beginAtZero: true, max: 20, ticks: { stepSize: 5 } }
        }
    });
}

// ==== GRAPHIQUES COMPLETS ADMIN ====
// Prépare les graphiques de l’administrateur.
function renderAdminCharts(data) {
    const classesMap = Object.fromEntries((storage.get('classes', []) || []).map(c => [c.id, c]));

    // Compte les étudiants par filière, ex. { Informatique: 4, Gestion: 2 } (sert au Pie Chart et au Bar Chart).
    const parFiliere = {};
    (data.etudiants || []).forEach(e => {
        const c = classesMap[e.classeId];
        const f = c ? c.filiere : 'Inconnu';
        parFiliere[f] = (parFiliere[f] || 0) + 1;
    });

    // 1) Pie Chart : répartition des étudiants par filière.
    drawChart('pieChart', 'pie', {
        labels: Object.keys(parFiliere),
        datasets: [{ data: Object.values(parFiliere), backgroundColor: COLORS, borderWidth: 2, borderColor: '#fff' }]
    });

    const parNiveau = {};
    (data.etudiants || []).forEach(e => {
        const c = classesMap[e.classeId];
        const n = c ? c.niveau : 'Inconnu';
        parNiveau[n] = (parNiveau[n] || 0) + 1;
    });

    // 2) Donut Chart (type « doughnut » dans Chart.js) : répartition par niveau.
    drawChart('donutChart', 'doughnut', {
        labels: Object.keys(parNiveau),
        datasets: [{ data: Object.values(parNiveau), backgroundColor: COLORS, borderWidth: 2, borderColor: '#fff' }]
    });

    // 3) Bar Chart : nombre d'étudiants par filière.
    drawChart('barChart', 'bar', {
        labels: Object.keys(parFiliere),
        datasets: [{ label: 'Étudiants', data: Object.values(parFiliere), backgroundColor: COLORS, borderRadius: 8 }]
    }, { scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } });

    // Même regroupement des notes par cours, utilisé par le Radar Chart.
    const notesParCours = {};
    (data.notes || []).forEach(n => {
        if (!notesParCours[n.coursId]) notesParCours[n.coursId] = [];
        notesParCours[n.coursId].push(Number(n.note || 0));
    });
    const coursMap = Object.fromEntries((storage.get('cours', []) || []).map(c => [c.id, c.intitule]));
    const labelsMat = Object.keys(notesParCours).map(id => coursMap[id] || id);
    const moys = Object.values(notesParCours).map(arr =>
        (arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(2)
    );

    // 4) Radar Chart : moyenne de chaque matière sur 20.
    drawChart('radarChart', 'radar', {
        labels: labelsMat,
        datasets: [{
            label: 'Moyenne /20',
            data: moys,
            backgroundColor: 'rgba(102,126,234,0.25)',
            borderColor: '#667eea',
            pointBackgroundColor: '#667eea'
        }]
    }, { scales: { r: { beginAtZero: true, max: 20, ticks: { stepSize: 5 } } } });

    // getMonth() renvoie 0 (janvier) à 11 (décembre) : il sert d'index dans le tableau counts.
    const mois = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'];
    const counts = new Array(12).fill(0);
    (data.inscriptions || []).forEach(i => {
        const d = new Date(i.dateInscription);
        if (!isNaN(d)) counts[d.getMonth()]++;
    });

    // 5) Line Chart : inscriptions par mois (fill: true colore l'aire sous la courbe).
    drawChart('lineChart', 'line', {
        labels: mois,
        datasets: [{
            label: 'Inscriptions',
            data: counts,
            borderColor: '#764ba2',
            backgroundColor: 'rgba(118,75,162,0.15)',
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#764ba2',
            pointRadius: 5
        }]
    }, { scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } });
}

// Crée (ou recrée) un graphique Chart.js.
// extraOptions = {} est un paramètre par défaut : options propres à un graphique (échelles...).
function drawChart(canvasId, type, data, extraOptions = {}) {
    const canvas = document.getElementById(canvasId); if (!canvas) return;
    // Chart.js refuse deux graphiques sur le même canvas : l'ancien est détruit avant d'en créer un nouveau.
    if (charts[canvasId]) charts[canvasId].destroy();
    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? '#334155' : '#e2e8f0';

    // Couleurs adaptées au mode sombre ; les graphiques pie/doughnut n'ont pas d'axes x/y.
    const baseOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: textColor, font: { size: 12 } } } } };
    if (type !== 'pie' && type !== 'doughnut') {
        baseOptions.scales = {
            x: { ticks: { color: textColor }, grid: { color: gridColor } },
            y: { ticks: { color: textColor }, grid: { color: gridColor }, ...(extraOptions.scales?.y || {}) }
        };
        if (extraOptions.scales?.r) baseOptions.scales.r = extraOptions.scales.r;
    }
    charts[canvasId] = new Chart(canvas, { type, data, options: baseOptions });
}