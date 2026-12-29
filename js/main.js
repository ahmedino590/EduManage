function getBasePath() {
    return window.location.pathname.includes('/pages/') ? '../' : '';
}

async function ensureSeedLoaded() {
    const keys = ['classes', 'etudiants', 'enseignants', 'cours', 'notes', 'inscriptions'];
    const hasAll = keys.every(k => storage.has(k) && Array.isArray(storage.get(k)) && storage.get(k).length > 0);
    if (hasAll) return;

    try {
        const base = getBasePath();
        const res = await fetch(base + 'data/seed.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const seed = await res.json();
        keys.forEach(k => {
            if (Array.isArray(seed[k])) storage.set(k, seed[k]);
        });
        console.log('✅ Seed chargé automatiquement');
    } catch (e) {
        console.error('❌ Seed non chargé:', e);
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    if (document.getElementById('loginForm')) return;

    if (!auth.isAuthenticated()) {
        window.location.href = getBasePath() + 'index.html';
        return;
    }

    await ensureSeedLoaded();
    try { await i18n.ready; } catch (e) {}

    initUserInfo();
    initSidebar();
    initLangSwitcher();
    initLogout();
    initDarkMode();

    Utils.applyRoleNavigation();

    console.log('✅ [main.js] Initialisation terminée');
});

function initUserInfo() {
    const user = auth.getCurrentUser();
    if (!user) return;
    const nameEl = document.getElementById('userName');
    const roleEl = document.getElementById('userRole');
    const avatarEl = document.getElementById('userAvatar');
    if (nameEl) nameEl.textContent = user.name || 'Utilisateur';
    if (roleEl) {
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

function initLangSwitcher() {
    const select = document.getElementById('langSelectNav');
    if (!select) return;
    select.value = i18n.getLang();
    select.addEventListener('change', async (e) => {
        await i18n.setLang(e.target.value);
        window.location.reload();
    });
}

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

function initDarkMode() {
    const btn = document.getElementById('darkModeBtn');
    if (!btn) return;
    const isDark = storage.get('theme') === 'dark';
    if (isDark) document.body.classList.add('dark-mode');
    updateDarkIcon(btn, isDark);
    btn.addEventListener('click', () => {
        const nowDark = document.body.classList.toggle('dark-mode');
        storage.set('theme', nowDark ? 'dark' : 'light');
        updateDarkIcon(btn, nowDark);
    });
}

function updateDarkIcon(btn, isDark) {
    btn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
}