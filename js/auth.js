// js/auth.js — Authentification : comptes de démonstration, connexion, déconnexion et session.
// Les comptes sont stockés dans le localStorage (clé « users ») et la session dans la clé « session ».
class AuthManager {
    // Initialise l’objet avec les valeurs reçues ou par défaut.
    constructor() { this.usersKey = 'users'; this.sessionKey = 'session'; this.initDefaultUsers(); }

    // Crée les comptes de démonstration.
    initDefaultUsers() {
        const existing = storage.get(this.usersKey);
        const hasRoles = existing && existing.some(u => u.role === 'teacher' || u.role === 'student');
        // some() renvoie true si au moins un compte a le rôle teacher ou student ; sinon on recrée les comptes.
        if (!existing || !hasRoles) {
            storage.set(this.usersKey, [
                { id: 1, name: 'Administrateur', email: 'admin@app.com', password: 'admin123', role: 'admin' },
                { id: 2, name: 'Mohammed Berrada', email: 'prof@app.com', password: 'prof123', role: 'teacher', enseignantId: 'ENS001' },
                { id: 3, name: 'Youssef Benali', email: 'etudiant@app.com', password: 'etudiant123', role: 'student', etudiantId: 'ETU001' }
            ]);
        }
    }

    // Vérifie l’email et le mot de passe puis ouvre la session.
    login(email, password) {
        try {
            const users = storage.get(this.usersKey, []);
            // find() cherche le compte dont l'email (sans tenir compte des majuscules) et le mot de passe correspondent.
            const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password);
            if (!user) return { success: false, message: 'Email ou mot de passe incorrect' };
            // Déstructuration + rest (...) : on copie l'utilisateur SANS son mot de passe avant de l'enregistrer.
            const { password: _, ...safeUser } = user;
            storage.set(this.sessionKey, { user: safeUser, loginAt: new Date().toISOString() });
            return { success: true, user: safeUser };
        } catch (e) { return { success: false, message: 'Erreur interne' }; }
    }

    // Ferme la session.
    logout() { storage.remove(this.sessionKey); }
    // Retourne la session enregistrée.
    getSession() { return storage.get(this.sessionKey, null); }
    // Indique si quelqu’un est connecté.
    // « !! » convertit la valeur en vrai booléen (true / false).
    isAuthenticated() { const s = this.getSession(); return !!(s && s.user); }
    // Retourne l’utilisateur connecté.
    getCurrentUser() { const s = this.getSession(); return s ? s.user : null; }
    // Envoie vers le tableau de bord si déjà connecté.
    redirectIfAuthenticated() { if (this.isAuthenticated()) window.location.href = 'dashboard.html'; }
}

const auth = new AuthManager();

// Point d’entrée : exécuté quand la page est chargée.
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    // Ce bloc ne s'exécute que sur la page de connexion (index.html), la seule qui contient #loginForm.
    if (!form) return;
    auth.redirectIfAuthenticated();

    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const emailError = document.getElementById('emailError');
    const passwordError = document.getElementById('passwordError');
    const globalError = document.getElementById('globalError');

    // À l'envoi : e.preventDefault() empêche le rechargement de la page, puis les champs sont validés.
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        globalError.classList.add('d-none');
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        // Expression régulière : texte@texte.texte, sans espaces.
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { emailError.textContent = 'Email invalide'; emailInput.classList.add('is-invalid'); return; }
        emailError.textContent = ''; emailInput.classList.remove('is-invalid');
        if (password.length < 6) { passwordError.textContent = '6 caractères minimum'; passwordInput.classList.add('is-invalid'); return; }
        passwordError.textContent = ''; passwordInput.classList.remove('is-invalid');

        // Connexion réussie → tableau de bord ; échec → le message d'erreur est affiché dans #globalError.
        const result = auth.login(email, password);
        if (result.success) window.location.href = 'dashboard.html';
        else { globalError.textContent = result.message; globalError.classList.remove('d-none'); }
    });

    // Bouton « œil » : alterne le type du champ entre password (masqué) et text (visible).
    document.getElementById('togglePassword')?.addEventListener('click', () => {
        const type = passwordInput.type === 'password' ? 'text' : 'password';
        passwordInput.type = type;
        document.getElementById('togglePassword').innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
    });

    // Boutons de démonstration : remplissent email et mot de passe à partir des attributs data-demo-*.
    document.querySelectorAll('[data-demo-email]').forEach(btn => {
        btn.addEventListener('click', () => {
            emailInput.value = btn.dataset.demoEmail;
            passwordInput.value = btn.dataset.demoPassword;
            emailInput.dispatchEvent(new Event('input'));
            passwordInput.dispatchEvent(new Event('input'));
        });
    });
});