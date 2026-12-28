/**
 * auth.js — Version FINALE et SIMPLE
 * Gère l'authentification + formulaire de connexion
 */

class AuthManager {
    constructor() {
        this.usersKey = 'users';
        this.sessionKey = 'session';
        this.initDefaultUsers();
    }

    initDefaultUsers() {
        const existingUsers = storage.get(this.usersKey);
        if (!existingUsers || existingUsers.length === 0) {
            const defaultUsers = [
                { id: 1, name: 'Administrateur', email: 'admin@app.com', password: 'admin123', role: 'admin', createdAt: new Date().toISOString() },
                { id: 2, name: 'Utilisateur', email: 'user@app.com', password: 'user123', role: 'user', createdAt: new Date().toISOString() }
            ];
            storage.set(this.usersKey, defaultUsers);
        }
    }

    login(email, password) {
        try {
            const users = storage.get(this.usersKey, []);
            const user = users.find(
                u => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password
            );
            if (!user) {
                return { success: false, message: 'Email ou mot de passe incorrect' };
            }
            const { password: _, ...safeUser } = user;
            const session = { user: safeUser, loginAt: new Date().toISOString() };
            storage.set(this.sessionKey, session);
            return { success: true, user: safeUser };
        } catch (error) {
            console.error('[AuthManager] Erreur login:', error);
            return { success: false, message: 'Erreur interne' };
        }
    }

    logout() { storage.remove(this.sessionKey); }
    getSession() { return storage.get(this.sessionKey, null); }
    isAuthenticated() { const s = this.getSession(); return !!(s && s.user); }
    getCurrentUser() { const session = this.getSession(); return session ? session.user : null; }
    redirectIfAuthenticated() {
        if (this.isAuthenticated()) window.location.href = 'dashboard.html';
    }
}

const auth = new AuthManager();

/* ============ FORMULAIRE DE CONNEXION ============ */
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    if (!form) return; // Pas sur la page de login

    auth.redirectIfAuthenticated();

    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const emailError = document.getElementById('emailError');
    const passwordError = document.getElementById('passwordError');
    const globalError = document.getElementById('globalError');
    const loginBtn = document.getElementById('loginBtn');
    const spinner = document.getElementById('loginSpinner');

    // 🔥 ANTI-SUBMIT GET : c'est ici que tout se joue !
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        e.stopPropagation();
        console.log('🚀 Formulaire soumis (JS intercepte)');

        globalError.classList.add('d-none');

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        // Validation email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email) {
            emailError.textContent = 'Email obligatoire';
            emailInput.classList.add('is-invalid');
            return;
        }
        if (!emailRegex.test(email)) {
            emailError.textContent = 'Email invalide';
            emailInput.classList.add('is-invalid');
            return;
        }
        emailError.textContent = '';
        emailInput.classList.remove('is-invalid');
        emailInput.classList.add('is-valid');

        // Validation password
        if (!password) {
            passwordError.textContent = 'Mot de passe obligatoire';
            passwordInput.classList.add('is-invalid');
            return;
        }
        if (password.length < 6) {
            passwordError.textContent = '6 caractères minimum';
            passwordInput.classList.add('is-invalid');
            return;
        }
        passwordError.textContent = '';
        passwordInput.classList.remove('is-invalid');
        passwordInput.classList.add('is-valid');

        // Tentative de connexion
        const result = auth.login(email, password);
        console.log('🔑 Résultat login:', result);

        if (result.success) {
            console.log('✅ Connexion OK, redirection vers dashboard.html');
            window.location.href = 'dashboard.html';
        } else {
            globalError.textContent = result.message;
            globalError.classList.remove('d-none');
        }
    });

    // Toggle password
    const toggleBtn = document.getElementById('togglePassword');
    toggleBtn?.addEventListener('click', () => {
        const type = passwordInput.type === 'password' ? 'text' : 'password';
        passwordInput.type = type;
        toggleBtn.innerHTML = type === 'password'
            ? '<i class="fas fa-eye"></i>'
            : '<i class="fas fa-eye-slash"></i>';
    });

    // Comptes démo
    document.querySelectorAll('[data-demo-email]').forEach(btn => {
        btn.addEventListener('click', () => {
            emailInput.value = btn.dataset.demoEmail;
            passwordInput.value = btn.dataset.demoPassword;
            emailInput.dispatchEvent(new Event('input'));
            passwordInput.dispatchEvent(new Event('input'));
        });
    });

    // Langue
    const langSelect = document.getElementById('langSelect');
    if (langSelect) {
        langSelect.value = i18n.getLang();
        langSelect.addEventListener('change', (e) => i18n.setLang(e.target.value));
    }
});