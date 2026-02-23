package com.finclaim.backend.dto;

public class LoginRequestDTO {

    private String username;
    private String password;

    // --- GETTERS AND SETTERS ---
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}