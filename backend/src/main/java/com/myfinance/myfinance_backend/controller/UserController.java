
package com.myfinance.myfinance_backend.controller;

import com.myfinance.myfinance_backend.dto.LoginRequest;
import com.myfinance.myfinance_backend.dto.LoginResponse;
import com.myfinance.myfinance_backend.dto.UserResponse;
import com.myfinance.myfinance_backend.dto.GoogleLoginRequest;
import com.myfinance.myfinance_backend.entity.User;
import com.myfinance.myfinance_backend.service.UserService;

import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    // Get logged-in user profile
    @GetMapping("/profile")
    public ResponseEntity<String> getProfile(
            Authentication authentication) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                "Authenticated user: " + email
        );
    }

    // User registration
    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerUser(
            @RequestBody User user) {

        User registeredUser = userService.registerUser(user);

        UserResponse response = new UserResponse(
                registeredUser.getId(),
                registeredUser.getName(),
                registeredUser.getEmail()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Normal email and password login
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> loginUser(
            @RequestBody LoginRequest loginRequest) {

        try {
            LoginResponse response = userService.loginUser(
                    loginRequest.getEmail(),
                    loginRequest.getPassword()
            );

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .build();
        }
    }

    // Google login using Firebase
    @PostMapping("/google-login")
    public ResponseEntity<LoginResponse> googleLogin(
            @RequestBody GoogleLoginRequest request) {

        try {
            LoginResponse response =
                    userService.googleLogin(request.getIdToken());

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .build();
        }
    }
}
