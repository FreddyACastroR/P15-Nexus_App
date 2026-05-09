import AuthService from './AuthService.js';

const BASE_URL = 'http://localhost:8080/PostsAPI/api';

class CommentService {
    static async add(postId, content) {
        const res = await fetch(`${BASE_URL}/comments`, {
            method: 'POST',
            headers: AuthService.getAuthHeaders(),
            body: JSON.stringify({ postId, content })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            if (res.status === 401) throw new Error("La sesión ha expirado");
            throw new Error(data.error || "No se pudo publicar el comentario");
        }
        return data;
    }
}

export default CommentService;
