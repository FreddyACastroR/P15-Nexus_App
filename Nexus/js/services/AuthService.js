const BASE_URL = 'http://localhost:8080/PostsAPI/api';

class AuthService {
    static async login(email, password) {
        const resp = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await resp.json().catch(() => ({}));

        if (!resp.ok) throw new Error(data.error || data.message || "Error al iniciar sesión");

        if (data.token) {
            localStorage.setItem('token', data.token);

            localStorage.setItem('user', JSON.stringify({
                id: data.userId ?? null,
                email,
                name: data.name ?? AuthService.getKnownName(email) ?? email.split('@')[0]
            }));
        }
        return data;
    }

    static async register(name, email, password) {
        const resp = await fetch(`${BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await resp.json().catch(() => ({}));

        if (!resp.ok) throw new Error(data.error || data.message || "Error al registrar el usuario");

        AuthService.rememberName(email, name);
        return data;
    }

    static logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }

    static isAuthenticated() {
        return !!localStorage.getItem('token');
    }

    static isAuthenticate() {
        return AuthService.isAuthenticated();
    }

    static getToken() {
        return localStorage.getItem('token');
    }

    static getUser() {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
    }

    static getAuthHeaders() {
        const token = AuthService.getToken();
        return {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        };
    }

    static rememberName(email, name) {
        const map = JSON.parse(localStorage.getItem('nameMap') || '{}');
        map[email] = name;
        localStorage.setItem('nameMap', JSON.stringify(map));
    }

    static getKnownName(email) {
        const map = JSON.parse(localStorage.getItem('nameMap') || '{}');
        return map[email] || null;
    }
}

export default AuthService;
