package com.myapp.dao;

import com.myapp.config.MongoConnection;
import com.myapp.models.Comment;
import com.myapp.models.Post;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.Sorts;
import com.mongodb.client.model.Updates;
import com.mongodb.client.result.UpdateResult;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.bson.Document;
import org.bson.types.ObjectId;

public class PostDAO {
    private final MongoCollection<Document> collection;

    public PostDAO() {
        MongoDatabase db = MongoConnection.getDatabase();
        this.collection = db.getCollection("posts");
    }

    public void insert(Post post) {
        Document doc = new Document("title", post.getTitle())
                .append("content", post.getContent())
                .append("userId", new ObjectId(post.getUserId()))
                .append("authorName", post.getAuthorName())
                .append("createdAt", new Date())
                .append("comments", new ArrayList<>())
                .append("likes", new ArrayList<>());
        collection.insertOne(doc);
        post.setId(doc.getObjectId("_id").toString());
        post.setCreatedAt(doc.getDate("createdAt"));
    }

    public List<Post> findAll(int page, int limit) {
        List<Post> posts = new ArrayList<>();
        int skip = (Math.max(1, page) - 1) * Math.max(1, limit);
        for (Document doc : collection.find()
                .sort(Sorts.descending("createdAt"))
                .skip(skip)
                .limit(limit)) {
            posts.add(documentToPost(doc));
        }
        return posts;
    }

    public long count() {
        return collection.countDocuments();
    }

    public Post findById(String id) {
        Document doc = collection.find(Filters.eq("_id", new ObjectId(id))).first();
        return doc != null ? documentToPost(doc) : null;
    }

    public boolean deleteById(String id) {
        return collection.deleteOne(Filters.eq("_id", new ObjectId(id))).getDeletedCount() > 0;
    }

    public boolean update(String id, String title, String content) {
        UpdateResult res = collection.updateOne(
                Filters.eq("_id", new ObjectId(id)),
                Updates.combine(
                        Updates.set("title", title),
                        Updates.set("content", content),
                        Updates.set("updatedAt", new Date())
                )
        );
        return res.getMatchedCount() > 0;
    }

    public Map<String, Object> toggleLike(String postId, String userId) {
        ObjectId pid = new ObjectId(postId);
        ObjectId uid = new ObjectId(userId);

        UpdateResult res = collection.updateOne(
                Filters.eq("_id", pid),
                Updates.addToSet("likes", uid)
        );

        if (res.getMatchedCount() == 0) return null;

        boolean wasAdded = res.getModifiedCount() > 0;
        if (!wasAdded) {
            collection.updateOne(
                    Filters.eq("_id", pid),
                    Updates.pull("likes", uid)
            );
        }

        Document post = collection.find(Filters.eq("_id", pid)).first();
        List<ObjectId> likes = post.getList("likes", ObjectId.class, new ArrayList<>());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("liked", wasAdded);
        result.put("count", likes.size());
        return result;
    }

    private Post documentToPost(Document doc) {
        Post post = new Post();
        post.setId(doc.getObjectId("_id").toString());
        post.setTitle(doc.getString("title"));
        post.setContent(doc.getString("content"));
        post.setUserId(doc.getObjectId("userId").toString());
        post.setAuthorName(doc.getString("authorName"));
        post.setCreatedAt(doc.getDate("createdAt"));

        List<Document> commentDocs = (List<Document>) doc.get("comments");
        if (commentDocs != null) {
            List<Comment> comments = new ArrayList<>();
            for (Document cDoc : commentDocs) {
                Comment comment = new Comment();
                comment.setId(cDoc.getObjectId("_id").toString());
                comment.setContent(cDoc.getString("content"));
                comment.setUserId(cDoc.getObjectId("userId").toString());
                comment.setAuthorName(cDoc.getString("authorName"));
                comment.setCreatedAt(cDoc.getDate("createdAt"));
                comments.add(comment);
            }
            post.setComments(comments);
        }

        List<ObjectId> likeOids = doc.getList("likes", ObjectId.class);
        if (likeOids != null) {
            post.setLikes(likeOids.stream().map(ObjectId::toString).collect(Collectors.toList()));
        }

        return post;
    }
}
