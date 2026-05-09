import AuthService from "../services/AuthService.js";
import PostService from "../services/PostService.js";
import CommentService from "../services/CommentService.js";

document.addEventListener('DOMContentLoaded', () => {
    if (!AuthService.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }

    const composerUserInfo = document.getElementById('composer-user-info');
    const postsContainer = document.getElementById('posts-container');
    const logoutBtn = document.getElementById('logout-btn');
    const modalRoot = document.getElementById('modal-root');

    const user = AuthService.getUser();
    const displayName = user?.name || user?.email?.split('@')[0] || 'Usuario';
    const currentUserId = user?.id || null;

    const PAGE_SIZE = 10;
    let currentPage = 1;
    let totalPages = 1;

    const escapeHtml = (str) => String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const formatDate = (raw) => {
        if (!raw) return 'Hace un momento';
        const d = new Date(raw);
        if (isNaN(d.getTime())) return 'Hace un momento';
        return d.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
    };

    const handleAuthError = (err) => {
        if (err?.message?.includes('expirado')) {
            AuthService.logout();
            window.location.href = 'login.html';
            return true;
        }
        return false;
    };

    const renderComposer = () => {
        composerUserInfo.innerHTML = `
            <img class="avatar"
                 src="https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=4F46E5&color=fff"
                 alt="Profile">
            <div class="composer-trigger" id="open-post-modal">
                ¿Qué estás pensando, ${escapeHtml(displayName)}?
            </div>
        `;
        document.getElementById('open-post-modal')
            .addEventListener('click', () => openPostModal());
    };

    const renderPostCard = (post) => {
        const userLiked = (post.likes || []).includes(currentUserId);
        const likeCount = (post.likes || []).length;
        const isOwner = post.userId === currentUserId;

        return `
            <div class="post-card fade-in" data-post-id="${escapeHtml(post.id)}">
                <div class="post-header">
                    <img class="avatar"
                         src="https://ui-avatars.com/api/?name=${encodeURIComponent(post.authorName || 'Usuario')}&background=random"
                         alt="Avatar">
                    <div class="post-user-info" style="flex-grow:1;">
                        <h3>${escapeHtml(post.authorName || 'Usuario')}</h3>
                        <span>${escapeHtml(formatDate(post.createdAt))}</span>
                    </div>
                    ${isOwner ? `
                        <div class="post-owner-actions">
                            <button class="icon-btn edit-btn" title="Editar" data-post-id="${escapeHtml(post.id)}">
                                <i class="far fa-edit"></i>
                            </button>
                            <button class="icon-btn delete-btn" title="Borrar" data-post-id="${escapeHtml(post.id)}">
                                <i class="far fa-trash-alt"></i>
                            </button>
                        </div>
                    ` : ''}
                </div>
                <div class="post-content">
                    <div class="post-title">${escapeHtml(post.title)}</div>
                    <p>${escapeHtml(post.content)}</p>
                </div>
                <div class="post-actions">
                    <button class="action-btn like-btn ${userLiked ? 'active' : ''}" data-post-id="${escapeHtml(post.id)}">
                        <i class="${userLiked ? 'fas' : 'far'} fa-thumbs-up"></i>
                        Me gusta${likeCount > 0 ? ` (${likeCount})` : ''}
                    </button>
                    <button class="action-btn comment-trigger" data-post-id="${escapeHtml(post.id)}">
                        <i class="far fa-comment"></i> Comentar
                    </button>
                </div>
                <div class="comments-section" id="comments-${escapeHtml(post.id)}">
                    ${(post.comments || []).map(c => `
                        <div class="comment">
                            <img class="avatar" style="width: 32px; height: 32px;"
                                 src="https://ui-avatars.com/api/?name=${encodeURIComponent(c.authorName || 'U')}&background=random"
                                 alt="Avatar">
                            <div class="comment-bubble">
                                <div class="comment-user">${escapeHtml(c.authorName || 'Usuario')}</div>
                                <div class="comment-text">${escapeHtml(c.content)}</div>
                            </div>
                        </div>
                    `).join('')}
                    <form class="comment-form" data-post-id="${escapeHtml(post.id)}">
                        <img class="avatar" style="width: 32px; height: 32px;"
                             src="https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=4F46E5&color=fff"
                             alt="Avatar">
                        <input type="text" class="comment-input" placeholder="Escribe un comentario..." required>
                    </form>
                </div>
            </div>
        `;
    };

    const renderEmptyState = () => {
        postsContainer.innerHTML = `
            <div style="text-align: center; padding: 20px; color: var(--text-sub);">
                No hay posts todavía. ¡Sé el primero en publicar!
            </div>
        `;
    };

    const renderFeedFooter = () => {
        let footer = document.getElementById('feed-footer');
        if (!footer) {
            footer = document.createElement('div');
            footer.id = 'feed-footer';
            footer.style.textAlign = 'center';
            footer.style.padding = '12px 0 24px';
            postsContainer.parentElement.appendChild(footer);
        }
        if (totalPages <= 1 || currentPage >= totalPages) {
            footer.innerHTML = totalPages === 0
                ? ''
                : `<small style="color: var(--text-sub);">No hay más publicaciones</small>`;
            return;
        }
        footer.innerHTML = `
            <button class="btn btn-primary" id="load-more-btn" style="max-width: 220px; margin: 0 auto;">
                Cargar más
            </button>
        `;
        document.getElementById('load-more-btn').addEventListener('click', async (e) => {
            e.target.disabled = true;
            e.target.textContent = 'Cargando...';
            currentPage++;
            await loadPosts(true);
        });
    };

    const loadPosts = async (append = false) => {
        if (!append) {
            postsContainer.innerHTML = `
                <div style="text-align: center; padding: 20px;">
                    <i class="fas fa-circle-notch fa-spin" style="color: var(--primary);"></i> Cargando posts...
                </div>
            `;
            currentPage = 1;
        }
        try {
            const { items, totalPages: tp } = await PostService.getAll(currentPage, PAGE_SIZE);
            totalPages = tp || 1;

            if (!append) postsContainer.innerHTML = '';

            if (!append && (!items || items.length === 0)) {
                renderEmptyState();
                renderFeedFooter();
                return;
            }

            const html = items.map(renderPostCard).join('');
            postsContainer.insertAdjacentHTML('beforeend', html);
            renderFeedFooter();
        } catch (err) {
            if (handleAuthError(err)) return;
            postsContainer.innerHTML = `
                <p style="text-align:center; color:#b00; padding: 20px;">
                    ${escapeHtml(err.message)}
                </p>
            `;
        }
    };

    const openPostModal = (post = null) => {
        const isEdit = !!post;
        const titleVal = escapeHtml(post?.title || '');
        const contentVal = escapeHtml(post?.content || '');

        modalRoot.innerHTML = `
            <div class="modal-overlay" style="display:flex;">
                <div class="modal-content fade-in">
                    <div class="modal-header">
                        <h2>${isEdit ? 'Editar publicación' : 'Crear publicación'}</h2>
                        <button class="close-modal" type="button" aria-label="Cerrar">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="post-form">
                            <div class="form-group">
                                <input type="text" id="post-title" placeholder="Título de tu post"
                                       required maxlength="120" value="${titleVal}">
                            </div>
                            <div class="form-group">
                                <textarea id="post-content" placeholder="¿Qué estás pensando?"
                                    style="width: 100%; min-height: 150px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); resize: none; font-size: 1.1rem; outline: none; font-family: inherit;"
                                    required maxlength="2000">${contentVal}</textarea>
                            </div>
                            <button type="submit" class="btn btn-primary">
                                ${isEdit ? 'Guardar cambios' : 'Publicar'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        `;

        const overlay = modalRoot.querySelector('.modal-overlay');
        const close = () => { modalRoot.innerHTML = ''; };

        modalRoot.querySelector('.close-modal').addEventListener('click', close);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

        const titleInput = document.getElementById('post-title');
        titleInput.focus();
        titleInput.setSelectionRange(titleInput.value.length, titleInput.value.length);

        document.getElementById('post-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = titleInput.value.trim();
            const content = document.getElementById('post-content').value.trim();
            if (!title || !content) return;

            const submitBtn = e.target.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = isEdit ? 'Guardando...' : 'Publicando...';

            try {
                if (isEdit) {
                    await PostService.update(post.id, title, content);
                } else {
                    await PostService.create(title, content);
                }
                close();
                await loadPosts();
            } catch (err) {
                if (handleAuthError(err)) return;
                alert(err.message);
                submitBtn.disabled = false;
                submitBtn.textContent = isEdit ? 'Guardar cambios' : 'Publicar';
            }
        });
    };

    const findPostInDom = (postId) => {
        const card = postsContainer.querySelector(`.post-card[data-post-id="${postId}"]`);
        if (!card) return null;
        return {
            id: postId,
            title: card.querySelector('.post-title')?.textContent || '',
            content: card.querySelector('.post-content p')?.textContent || ''
        };
    };

    postsContainer.addEventListener('submit', async (e) => {
        if (!e.target.classList.contains('comment-form')) return;
        e.preventDefault();

        const input = e.target.querySelector('.comment-input');
        const postId = e.target.dataset.postId;
        const content = input.value.trim();
        if (!content) return;

        input.disabled = true;
        try {
            await CommentService.add(postId, content);
            input.value = '';
            await loadPosts();
        } catch (err) {
            if (handleAuthError(err)) return;
            alert(err.message);
        } finally {
            input.disabled = false;
        }
    });

    postsContainer.addEventListener('click', async (e) => {
        const likeBtn = e.target.closest('.like-btn');
        if (likeBtn) {
            const postId = likeBtn.dataset.postId;
            likeBtn.disabled = true;
            try {
                const { liked, count } = await PostService.toggleLike(postId);
                likeBtn.classList.toggle('active', liked);
                likeBtn.innerHTML = `
                    <i class="${liked ? 'fas' : 'far'} fa-thumbs-up"></i>
                    Me gusta${count > 0 ? ` (${count})` : ''}
                `;
            } catch (err) {
                if (!handleAuthError(err)) alert(err.message);
            } finally {
                likeBtn.disabled = false;
            }
            return;
        }

        const commentTrigger = e.target.closest('.comment-trigger');
        if (commentTrigger) {
            const postId = commentTrigger.dataset.postId;
            const section = document.getElementById(`comments-${postId}`);
            section?.querySelector('.comment-input')?.focus();
            return;
        }

        const editBtn = e.target.closest('.edit-btn');
        if (editBtn) {
            const postId = editBtn.dataset.postId;
            const post = findPostInDom(postId);
            if (post) openPostModal(post);
            return;
        }

        const deleteBtn = e.target.closest('.delete-btn');
        if (deleteBtn) {
            const postId = deleteBtn.dataset.postId;
            if (!confirm('¿Seguro que quieres borrar esta publicación?')) return;
            deleteBtn.disabled = true;
            try {
                await PostService.remove(postId);
                await loadPosts();
            } catch (err) {
                if (!handleAuthError(err)) alert(err.message);
                deleteBtn.disabled = false;
            }
            return;
        }
    });

    logoutBtn.addEventListener('click', () => {
        AuthService.logout();
        window.location.href = 'login.html';
    });

    renderComposer();
    loadPosts();
});
