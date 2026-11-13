
package com.myfinance.myfinance_backend.dto;

public class LoginResponse {

    private String message;
    private String token;
    private String tokenType;
    private UserResponse user;

    public LoginResponse(String message, String token, UserResponse user) {
        this.message = message;
        this.token = token;
        this.tokenType = "Bearer";
        this.user = user;
    }

    public String getMessage() {
        return message;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
    }

    public UserResponse getUser() {
        return user;
    }
}
