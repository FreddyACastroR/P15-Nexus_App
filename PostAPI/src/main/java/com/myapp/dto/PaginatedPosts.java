package com.myapp.dto;

import com.myapp.models.Post;
import java.util.List;

public class PaginatedPosts {
    private List<Post> items;
    private long total;
    private int page;
    private int limit;
    private int totalPages;

    public PaginatedPosts(List<Post> items, long total, int page, int limit) {
        this.items = items;
        this.total = total;
        this.page = page;
        this.limit = limit;
        this.totalPages = (int) Math.ceil((double) total / Math.max(1, limit));
    }

    public List<Post> getItems() { return items; }
    public long getTotal() { return total; }
    public int getPage() { return page; }
    public int getLimit() { return limit; }
    public int getTotalPages() { return totalPages; }
}
