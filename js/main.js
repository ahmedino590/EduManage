// js/main.js — Code commun aux pages : protection, données initiales, menu, langue et thème.
// Donne le préfixe de chemin ("../" depuis le dossier pages).
function getBasePath() {
    // Les pages du dossier /pages/ doivent remonter d'un niveau (../) pour trouver js/, css/ et data/.
    return window.location.pathname.includes('/pages/') ? '../' : '';
}

// Charge data/seed.json pour les listes qui n’existent pas encore.
async function ensureSeedLoaded() {
    const keys = ['classes', 'etudiants', 'enseignants', 'cours', 'notes', 'inscriptions'];
    // Une liste vide est valide : on ne charge que les clés absentes
    const missing = keys.filter(k => !storage.has(k));
    if (!missing.length) return;

    try {
        const base = getBasePath();
        // Stratégie hybride : premier chargement depuis le fichier JSON, ensuite tout se lit et s'écrit dans le localStorage.
        const res = await fetch(base + 'data/seed.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const seed = await res.json();
        missing.forEach(k => {
            if (Array.isArray(seed[k])) storage.set(k, seed[k]);
        });
        console.log('✅ Seed chargé automatiquement');
    } catch (e) {
        console.error('❌ Seed non chargé:', e);
    }
}

// Point d’entrée : exécuté quand la page est chargée.
document.addEventListener('DOMContentLoaded', async () => {
    if (document.getElementById('loginForm')) return;

    // Protection des pages : sans session on renvoie vers la page de connexion.
    if (!auth.isAuthenticated()) {
        window.location.href = getBasePath() + 'index.html';
        return;
    }

    await ensureSeedLoaded();
    // On attend que les traductions soient chargées avant d'initialiser la barre du haut et le menu.
    try { await i18n.ready; } catch (e) {}

    initUserInfo();
    initSidebar();
    initLangSwitcher();
    initLogout();
    initDarkMode();

    Utils.applyRoleNavigation();

    console.log('✅ [main.js] Initialisation terminée');
});

// Affiche le nom, le rôle et les initiales de l’utilisateur connecté.
function initUserInfo() {
    const user = auth.getCurrentUser();
    if (!user) return;
    const nameEl = document.getElementById('userName');
    const roleEl = document.getElementById('userRole');
    const avatarEl = document.getElementById('userAvatar');
    if (nameEl) nameEl.textContent = user.name || 'Utilisateur';
    if (roleEl) {
        // Objet de correspondance : rôle technique → libellé affiché.
        const labels = { admin: 'Administrateur', teacher: 'Enseignant', student: 'Étudiant' };
        roleEl.textContent = labels[user.role] || 'Utilisateur';
    }
    if (avatarEl) avatarEl.textContent = Utils.initials(user.name || 'U');
}

/**
 * Sidebar responsive : uniquement mobile (< 992px)
 */
function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const hamburger = document.getElementById('hamburger');
    if (!sidebar) return;

    if (window.innerWidth < 992) {
        // « ?. » (chaînage optionnel) : addEventListener n'est appelé que si l'élément existe.
        hamburger?.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            overlay?.classList.toggle('active');
        });
        overlay?.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay?.classList.remove('active');
        });
    }
}

// Change la langue puis recharge la page.
function initLangSwitcher() {
    const select = document.getElementById('langSelectNav');
    if (!select) return;
    select.value = i18n.getLang();
    // setLang enregistre la langue et charge son JSON ; le rechargement réapplique les textes et la direction (RTL/LTR).
    select.addEventListener('change', async (e) => {
        await i18n.setLang(e.target.value);
        window.location.reload();
    });
}

// Demande confirmation puis déconnecte.
function initLogout() {
    const btn = document.getElementById('logoutBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (typeof Swal === 'undefined') {
            if (confirm('Se déconnecter ?')) {
                auth.logout();
                window.location.href = getBasePath() + 'index.html';
            }
            return;
        }
        // Swal.fire renvoie une Promise : then() reçoit le choix de l'utilisateur (result.isConfirmed).
        Swal.fire({
            title: i18n.t('nav.logout'),
            text: 'Voulez-vous vraiment vous déconnecter ?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Oui',
            cancelButtonText: 'Non',
            confirmButtonColor: '#dc2626'
        }).then((result) => {
            if (result.isConfirmed) {
                auth.logout();
                window.location.href = getBasePath() + 'index.html';
            }
        });
    });
}

// Active le mode sombre et mémorise le choix.
function initDarkMode() {
    const btn = document.getElementById('darkModeBtn');
    if (!btn) return;
    const isDark = storage.get('theme') === 'dark';
    if (isDark) document.body.classList.add('dark-mode');
    updateDarkIcon(btn, isDark);
    btn.addEventListener('click', () => {
        // toggle ajoute/retire la classe dark-mode et renvoie le nouvel état, mémorisé dans le localStorage.
        const nowDark = document.body.classList.toggle('dark-mode');
        storage.set('theme', nowDark ? 'dark' : 'light');
        updateDarkIcon(btn, nowDark);
    });
}

// Met à jour l’icône soleil / lune.
function updateDarkIcon(btn, isDark) {
    btn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
}