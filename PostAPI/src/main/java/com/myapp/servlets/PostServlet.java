package com.myapp.servlets;

import com.myapp.dto.PaginatedPosts;
import com.myapp.models.Post;
import com.myapp.services.PostService;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;

@WebServlet("/api/posts/*")
public class PostServlet extends BaseServlet {
    private final PostService postService = new PostService();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();

        if (path == null || path.equals("/")) {
            int page = parseInt(request.getParameter("page"), 1);
            int limit = parseInt(request.getParameter("limit"), 10);
            PaginatedPosts result = postService.getPaginated(page, limit);
            sendResponse(response, result, HttpServletResponse.SC_OK);
            return;
        }

        String id = trimSlashes(path);
        Post post = postService.getPostById(id);
        if (post != null) {
            sendResponse(response, post, HttpServletResponse.SC_OK);
        } else {
            sendError(response, "Post not found", HttpServletResponse.SC_NOT_FOUND);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String userId = (String) request.getAttribute("userId");
        String path = request.getPathInfo();

        if (path != null && path.matches("^/[^/]+/like/?$")) {
            String id = path.split("/")[1];
            try {
                Map<String, Object> result = postService.toggleLike(id, userId);
                if (result == null) {
                    sendError(response, "Post no encontrado", HttpServletResponse.SC_NOT_FOUND);
                    return;
                }
                sendResponse(response, result, HttpServletResponse.SC_OK);
            } catch (Exception e) {
                sendError(response, e.getMessage(), HttpServletResponse.SC_BAD_REQUEST);
            }
            return;
        }

        if (path == null || path.equals("/")) {
            try {
                Post postData = gson.fromJson(request.getReader(), Post.class);
                Post newPost = postService.createPost(postData.getTitle(), postData.getContent(), userId);
                sendResponse(response, newPost, HttpServletResponse.SC_CREATED);
            } catch (Exception e) {
                sendError(response, e.getMessage(), HttpServletResponse.SC_BAD_REQUEST);
            }
            return;
        }

        sendError(response, "Ruta no soportada", HttpServletResponse.SC_NOT_FOUND);
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String userId = (String) request.getAttribute("userId");
        String path = request.getPathInfo();

        if (path == null || path.equals("/")) {
            sendError(response, "Falta id del post", HttpServletResponse.SC_BAD_REQUEST);
            return;
        }

        String id = trimSlashes(path);
        try {
            Post body = gson.fromJson(request.getReader(), Post.class);
            Post updated = postService.updatePost(id, body.getTitle(), body.getContent(), userId);
            sendResponse(response, updated, HttpServletResponse.SC_OK);
        } catch (Exception e) {
            sendError(response, e.getMessage(), HttpServletResponse.SC_FORBIDDEN);
        }
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String userId = (String) request.getAttribute("userId");
        String path = request.getPathInfo();

        if (path == null || path.equals("/")) {
            sendError(response, "Falta id del post", HttpServletResponse.SC_BAD_REQUEST);
            return;
        }

        String id = trimSlashes(path);
        try {
            postService.deletePost(id, userId);
            response.setStatus(HttpServletResponse.SC_NO_CONTENT);
        } catch (Exception e) {
            sendError(response, e.getMessage(), HttpServletResponse.SC_FORBIDDEN);
        }
    }

    private static int parseInt(String s, int defaultVal) {
        if (s == null) return defaultVal;
        try { return Integer.parseInt(s); } catch (NumberFormatException e) { return defaultVal; }
    }

    private static String trimSlashes(String path) {
        return path.replaceAll("^/+", "").replaceAll("/+$", "");
    }
}
