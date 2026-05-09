package com.myapp.dto;

public class AuthResponse {
    private String token;
    private String name;
    private String userId;

    public AuthResponse(String token, String name, String userId) {
        this.token = token;
        this.name = name;
        this.userId = userId;
    }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
}
