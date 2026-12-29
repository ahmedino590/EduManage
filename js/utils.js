const Utils = {
    formatDate(iso, locale = 'fr-FR') {
        if (!iso) return '-';
        try { return new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }); }
        catch { return '-'; }
    },
    formatNumber(n) { return new Intl.NumberFormat('fr-FR').format(n ?? 0); },
    formatMoney(n) { return `${Utils.formatNumber(n)} DH`; },
    debounce(fn, delay = 300) {
        let timer;
        return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn.apply(this, args), delay); };
    },
    generateId(prefix = 'ID') {
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `${prefix}${Date.now().toString().slice(-4)}${random}`;
    },
    initials(name = '') {
        return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
    },
    escapeHtml(str = '') {
        const div = document.createElement('div'); div.textContent = str; return div.innerHTML;
    },
    noteColor(note) {
        if (note >= 16) return '#16a34a';
        if (note >= 12) return '#0ea5e9';
        if (note >= 10) return '#f59e0b';
        return '#dc2626';
    }
};

/* ============ RÔLES ============ */
Utils.getRole = () => { try { return auth.getCurrentUser()?.role || null; } catch { return null; } };
Utils.isAdmin = () => Utils.getRole() === 'admin';
Utils.isTeacher = () => Utils.getRole() === 'teacher';
Utils.isStudent = () => Utils.getRole() === 'student';
Utils.getEnseignantId = () => { try { return auth.getCurrentUser()?.enseignantId || null; } catch { return null; } };
Utils.getEtudiantId = () => { try { return auth.getCurrentUser()?.etudiantId || null; } catch { return null; } };

/* ============ NAVIGATION PAR RÔLE ============ */
Utils.applyRoleNavigation = () => {
    const role = Utils.getRole();
    if (role === 'admin') return;

    const hideByHref = (filenames) => {
        document.querySelectorAll('.sidebar-link').forEach(link => {
            const href = link.getAttribute('href') || '';
            if (filenames.some(f => href.includes(f))) {
                link.style.display = 'none';
            }
        });
    };

    if (role === 'teacher') {
        // Prof : masquer Étudiants, Enseignants, Inscriptions
        hideByHref(['etudiants.html', 'enseignants.html', 'inscriptions.html']);
    }

    if (role === 'student') {
        // Étudiant : masquer Étudiants, Enseignants, Classes, Inscriptions
        // Il voit Dashboard + Cours + Notes
        hideByHref(['etudiants.html', 'enseignants.html', 'classes.html', 'inscriptions.html']);
    }
};