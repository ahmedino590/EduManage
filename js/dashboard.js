/**
 * dashboard.js — Version finale blindée
 * S'exécute même si DOMContentLoaded est déjà passé
 */

console.log('🚀 [dashboard.js] FICHIER CHARGÉ');

let charts = {};
let dashboardData = { etudiants: [], enseignants: [], cours: [], notes: [], inscriptions: [] };

/**
 * Démarrage sécurisé : attend que le DOM soit prêt
 */
function startDashboard() {
    console.log('🚀 [dashboard.js] startDashboard() appelée');
    initDashboard();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startDashboard);
} else {
    // DOM déjà prêt → lancer immédiatement
    startDashboard();
}

async function initDashboard() {
    try {
        // Attendre i18n
        if (typeof i18n !== 'undefined' && i18n.ready) {
            await i18n.ready;
        }
        console.log('✅ [dashboard.js] i18n prêt');

        // Attendre Chart.js
        await waitForChart();
        console.log('✅ [dashboard.js] Chart.js prêt:', typeof Chart);

        // Charger données
        dashboardData = await loadData();
        console.log('✅ [dashboard.js] données:', dashboardData);

        // Rendu
        renderAll(dashboardData);
        console.log('✅ [dashboard.js] rendu terminé');

    } catch (err) {
        console.error('❌ [dashboard.js] erreur:', err);
    }

    // Brancher filtres
    bindFilters();
}

function waitForChart() {
    return new Promise((resolve) => {
        let tries = 0;
        const check = () => {
            if (typeof Chart !== 'undefined') return resolve();
            if (tries++ > 50) {
                console.warn('⚠️ Chart.js absent après 5s');
                return resolve();
            }
            setTimeout(check, 100);
        };
        check();
    });
}

function bindFilters() {
    const p = document.getElementById('filterPeriod');
    const f = document.getElementById('filterFiliere');
    const r = document.getElementById('resetFilters');

    p?.addEventListener('change', () => renderAll(dashboardData));
    f?.addEventListener('change', () => renderAll(dashboardData));
    r?.addEventListener('click', () => {
        if (p) p.value = 'all';
        if (f) f.value = 'all';
        renderAll(dashboardData);
    });
}

async function loadData() {
    const keys = ['etudiants', 'enseignants', 'cours', 'notes', 'inscriptions'];
    let data = {};

    console.log('🔍 [loadData] Vérification localStorage...');
    const hasAll = keys.every(k => storage.has(k) && Array.isArray(storage.get(k)));
    console.log('🔍 [loadData] hasAll =', hasAll);

    if (hasAll) {
        keys.forEach(k => data[k] = storage.get(k, []));
        console.log('✅ [loadData] depuis localStorage');
        return data;
    }

    console.log('🔍 [loadData] fetch data/seed.json...');
    try {
        const res = await fetch('data/seed.json');
        console.log('🔍 [loadData] status =', res.status);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const seed = await res.json();

        keys.forEach(k => {
            data[k] = Array.isArray(seed[k]) ? seed[k] : [];
            storage.set(k, data[k]);
        });
        console.log('✅ [loadData] seed.json chargé');
        return data;
    } catch (err) {
        console.error('❌ [loadData] échec:', err);
        keys.forEach(k => data[k] = []);
        return data;
    }
}

function applyFilters(data) {
    const period = document.getElementById('filterPeriod')?.value || 'all';
    const filiere = document.getElementById('filterFiliere')?.value || 'all';

    const now = new Date();
    const startOf = {
        day:   new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        week:  new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7),
        month: new Date(now.getFullYear(), now.getMonth(), 1),
        year:  new Date(now.getFullYear(), 0, 1)
    };

    const inPeriod = (dateStr) => {
        if (period === 'all' || !dateStr) return true;
        return new Date(dateStr) >= startOf[period];
    };

    const matchFiliere = (e) => filiere === 'all' || e.filiere === filiere;

    const etudiants = (data.etudiants || []).filter(e => inPeriod(e.dateInscription) && matchFiliere(e));
    const etudiantIds = new Set(etudiants.map(e => e.id));

    const inscriptions = (data.inscriptions || []).filter(i =>
        inPeriod(i.dateInscription) && (filiere === 'all' || i.filiere === filiere)
    );

    const notes = (data.notes || []).filter(n =>
        etudiantIds.has(n.etudiantId) && inPeriod(n.date)
    );

    return {
        etudiants,
        enseignants: data.enseignants || [],
        cours: data.cours || [],
        notes,
        inscriptions
    };
}

function renderAll(data) {
    const filtered = applyFilters(data);
    renderKPIs(filtered);
    renderCharts(filtered);
}

function renderKPIs(data) {
    setText('kpiStudents', data.etudiants.length);
    setText('kpiTeachers', data.enseignants.length);
    setText('kpiCourses',  data.cours.length);
    setText('kpiGrades',   data.notes.length);
    setText('kpiEnroll',   data.inscriptions.length);

    const moy = data.notes.length
        ? (data.notes.reduce((s, n) => s + Number(n.note || 0), 0) / data.notes.length).toFixed(2)
        : '0.00';
    setText('kpiAverage', moy);
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function groupBy(arr, key) {
    return (arr || []).reduce((acc, item) => {
        const k = item[key] || 'Inconnu';
        acc[k] = (acc[k] || 0) + 1;
        return acc;
    }, {});
}

const COLORS = ['#667eea','#f59e0b','#10b981','#0ea5e9','#ec4899','#8b5cf6','#ef4444','#14b8a6'];

function renderCharts(data) {
    if (typeof Chart === 'undefined') {
        console.warn('⚠️ Chart.js absent → pas de graphiques');
        return;
    }

    // Pie
    const parFiliere = groupBy(data.etudiants, 'filiere');
    drawChart('pieChart', 'pie', {
        labels: Object.keys(parFiliere),
        datasets: [{ data: Object.values(parFiliere), backgroundColor: COLORS, borderWidth: 2, borderColor: '#fff' }]
    });

    // Donut
    const parNiveau = groupBy(data.etudiants, 'niveau');
    drawChart('donutChart', 'doughnut', {
        labels: Object.keys(parNiveau),
        datasets: [{ data: Object.values(parNiveau), backgroundColor: COLORS, borderWidth: 2, borderColor: '#fff' }]
    });

    // Bar
    drawChart('barChart', 'bar', {
        labels: Object.keys(parFiliere),
        datasets: [{ label: 'Étudiants', data: Object.values(parFiliere), backgroundColor: COLORS, borderRadius: 8 }]
    }, { scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } });

    // Radar
    const notesParCours = {};
    (data.notes || []).forEach(n => {
        if (!notesParCours[n.coursId]) notesParCours[n.coursId] = [];
        notesParCours[n.coursId].push(Number(n.note || 0));
    });
    const coursMap = Object.fromEntries((data.cours || []).map(c => [c.id, c.intitule]));
    const labelsMatiere = Object.keys(notesParCours).map(id => coursMap[id] || id);
    const moyennes = Object.values(notesParCours).map(arr =>
        (arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(2)
    );
    drawChart('radarChart', 'radar', {
        labels: labelsMatiere,
        datasets: [{
            label: 'Moyenne /20',
            data: moyennes,
            backgroundColor: 'rgba(102,126,234,0.25)',
            borderColor: '#667eea',
            pointBackgroundColor: '#667eea'
        }]
    }, { scales: { r: { beginAtZero: true, max: 20, ticks: { stepSize: 5 } } } });

    // Line
    const moisLabels = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'];
    const counts = new Array(12).fill(0);
    (data.inscriptions || []).forEach(i => {
        const d = new Date(i.dateInscription);
        if (!isNaN(d)) counts[d.getMonth()]++;
    });
    drawChart('lineChart', 'line', {
        labels: moisLabels,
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

function drawChart(canvasId, type, data, extraOptions = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (charts[canvasId]) charts[canvasId].destroy();

    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? '#334155' : '#e2e8f0';

    const baseOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: textColor, font: { size: 12 } } } }
    };

    if (type !== 'pie' && type !== 'doughnut') {
        baseOptions.scales = {
            x: { ticks: { color: textColor }, grid: { color: gridColor } },
            y: { ticks: { color: textColor }, grid: { color: gridColor }, ...(extraOptions.scales?.y || {}) }
        };
        if (extraOptions.scales?.r) baseOptions.scales.r = extraOptions.scales.r;
    }

    charts[canvasId] = new Chart(canvas, { type, data, options: baseOptions });
}