/**
 * main.js — Point d'entrée global EduManage
 */

function getBasePath() {
    return window.location.pathname.includes('/pages/') ? '../' : '';
}

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🔧 [main.js] DOMContentLoaded');

    // Sécurité : si on est sur index.html, ne rien faire (géré par auth.js)
    if (document.getElementById('loginForm')) return;

    if (!auth.isAuthenticated()) {
        console.warn('🔧 [main.js] Non authentifié → redirection');
        window.location.href = getBasePath() + 'index.html';
        return;
    }

    try { await i18n.ready; } catch (e) {}

    initUserInfo();
    initSidebar();
    initLangSwitcher();
    initLogout();
    initDarkMode();

    console.log('🔧 [main.js] Initialisation terminée');
});

function initUserInfo() {
    const user = auth.getCurrentUser();
    if (!user) return;
    const nameEl = document.getElementById('userName');
    const roleEl = document.getElementById('userRole');
    const avatarEl = document.getElementById('userAvatar');
    if (nameEl) nameEl.textContent = user.name || 'Utilisateur';
    if (roleEl) roleEl.textContent = user.role === 'admin' ? 'Administrateur' : 'Utilisateur';
    if (avatarEl) avatarEl.textContent = Utils.initials(user.name || 'U');
}

function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const hamburger = document.getElementById('hamburger');
    if (!sidebar) return;
    hamburger?.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay?.classList.toggle('active');
    });
    overlay?.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay?.classList.remove('active');
    });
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
    btn.innerHTML = isDark
        ? '<i class="fas fa-sun"></i>'
        : '<i class="fas fa-moon"></i>';
}