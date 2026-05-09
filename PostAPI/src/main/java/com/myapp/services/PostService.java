package com.myapp.services;

import com.myapp.dao.PostDAO;
import com.myapp.dto.PaginatedPosts;
import com.myapp.models.Post;
import com.myapp.models.User;
import java.util.Map;

public class PostService {
    private final PostDAO postDAO = new PostDAO();
    private final AuthService authService = new AuthService();

    public Post createPost(String title, String content, String userId) throws Exception {
        if (title == null || title.trim().isEmpty()) throw new Exception("El título es obligatorio");
        if (content == null || content.trim().isEmpty()) throw new Exception("El contenido es obligatorio");

        User user = authService.getUserById(userId);
        if (user == null) throw new Exception("Usuario no válido");

        Post post = new Post();
        post.setTitle(title.trim());
        post.setContent(content.trim());
        post.setUserId(userId);
        post.setAuthorName(user.getName());
        postDAO.insert(post);
        return post;
    }

    public PaginatedPosts getPaginated(int page, int limit) {
        int safePage = Math.max(1, page);
        int safeLimit = Math.min(50, Math.max(1, limit));
        return new PaginatedPosts(
                postDAO.findAll(safePage, safeLimit),
                postDAO.count(),
                safePage,
                safeLimit
        );
    }

    public Post getPostById(String id) {
        return postDAO.findById(id);
    }

    public Post updatePost(String postId, String title, String content, String userId) throws Exception {
        Post existing = postDAO.findById(postId);
        if (existing == null) throw new Exception("Post no encontrado");
        if (!existing.getUserId().equals(userId)) {
            throw new Exception("No tienes permiso para editar este post");
        }
        if (title == null || title.trim().isEmpty()) throw new Exception("El título es obligatorio");
        if (content == null || content.trim().isEmpty()) throw new Exception("El contenido es obligatorio");

        postDAO.update(postId, title.trim(), content.trim());
        return postDAO.findById(postId);
    }

    public void deletePost(String postId, String userId) throws Exception {
        Post existing = postDAO.findById(postId);
        if (existing == null) throw new Exception("Post no encontrado");
        if (!existing.getUserId().equals(userId)) {
            throw new Exception("No tienes permiso para borrar este post");
        }
        postDAO.deleteById(postId);
    }

    public Map<String, Object> toggleLike(String postId, String userId) {
        return postDAO.toggleLike(postId, userId);
    }
}
