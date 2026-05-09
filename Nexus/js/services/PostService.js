import AuthService from './AuthService.js';

const BASE_URL = 'http://localhost:8080/PostsAPI/api';

class PostService {
    static async getAll(page = 1, limit = 10) {
        const url = `${BASE_URL}/posts?page=${page}&limit=${limit}`;
        const res = await fetch(url, {
            headers: AuthService.getAuthHeaders()
        });

        const data = await res.json().catch(() => null);
        if (!res.ok) {
            if (res.status === 401) throw new Error("La sesión ha expirado");
            throw new Error(data?.error || "Ocurrió un error al obtener el listado de posts");
        }

        if (Array.isArray(data)) {
            return { items: data, total: data.length, page: 1, limit, totalPages: 1 };
        }
        return data;
    }

    static async getById(id) {
        const res = await fetch(`${BASE_URL}/posts/${id}`, {
            headers: AuthService.getAuthHeaders()
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            if (res.status === 401) throw new Error("La sesión ha expirado");
            throw new Error(data.error || "No se pudo obtener el post");
        }
        return data;
    }

    static async create(title, content) {
        const res = await fetch(`${BASE_URL}/posts`, {
            method: 'POST',
            headers: AuthService.getAuthHeaders(),
            body: JSON.stringify({ title, content })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            if (res.status === 401) throw new Error("La sesión ha expirado");
            throw new Error(data.error || "No se pudo crear el post");
        }
        return data;
    }

    static async update(id, title, content) {
        const res = await fetch(`${BASE_URL}/posts/${id}`, {
            method: 'PUT',
            headers: AuthService.getAuthHeaders(),
            body: JSON.stringify({ title, content })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            if (res.status === 401) throw new Error("La sesión ha expirado");
            throw new Error(data.error || "No se pudo actualizar el post");
        }
        return data;
    }

    static async remove(id) {
        const res = await fetch(`${BASE_URL}/posts/${id}`, {
            method: 'DELETE',
            headers: AuthService.getAuthHeaders()
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            if (res.status === 401) throw new Error("La sesión ha expirado");
            throw new Error(data.error || "No se pudo borrar el post");
        }
        return true;
    }

    static async toggleLike(id) {
        const res = await fetch(`${BASE_URL}/posts/${id}/like`, {
            method: 'POST',
            headers: AuthService.getAuthHeaders()
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            if (res.status === 401) throw new Error("La sesión ha expirado");
            throw new Error(data.error || "No se pudo registrar el like");
        }
        return data;
    }
}

export default PostService;
