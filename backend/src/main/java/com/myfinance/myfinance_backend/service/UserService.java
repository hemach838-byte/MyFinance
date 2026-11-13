
package com.myfinance.myfinance_backend.service;

import java.util.Locale;
import java.util.UUID;

import com.google.firebase.auth.FirebaseToken;

import com.myfinance.myfinance_backend.dto.LoginResponse;
import com.myfinance.myfinance_backend.dto.UserResponse;
import com.myfinance.myfinance_backend.entity.User;
import com.myfinance.myfinance_backend.repository.UserRepository;
import com.myfinance.myfinance_backend.security.JwtService;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final FirebaseAuthService firebaseAuthService;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            FirebaseAuthService firebaseAuthService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.firebaseAuthService = firebaseAuthService;
    }

    // User registration
    public User registerUser(User user) {

        if (userRepository.existsByEmail(user.getEmail())) {
            throw new RuntimeException("Email already registered");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));

        return userRepository.save(user);
    }

    // Normal email and password login
    public LoginResponse loginUser(String email, String password) {

        String normalizedEmail = email.trim()
                .toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() ->
                        new RuntimeException("Invalid email or password"));

        boolean passwordMatches =
                passwordEncoder.matches(password, user.getPassword());

        if (!passwordMatches) {
            throw new RuntimeException("Invalid email or password");
        }

        return createLoginResponse(user);
    }

    // Google login
    public LoginResponse googleLogin(String idToken) {

        if (idToken == null || idToken.isBlank()) {
            throw new RuntimeException("Firebase ID token is required.");
        }

        FirebaseToken firebaseToken =
                firebaseAuthService.verifyToken(idToken);

        if (!firebaseToken.isEmailVerified()) {
            throw new RuntimeException("Google email is not verified.");
        }

        String email = firebaseToken.getEmail();

        if (email == null || email.isBlank()) {
            throw new RuntimeException("Google email is missing.");
        }

        final String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseGet(() -> {

                    String name = firebaseToken.getName();

                    if (name == null || name.isBlank()) {
                        name = normalizedEmail.substring(
                                0, normalizedEmail.indexOf("@"));
                    }

                    String randomPassword = UUID.randomUUID().toString();

                    String encodedPassword =
                            passwordEncoder.encode(randomPassword);

                    User newUser = new User(
                            name,
                            normalizedEmail,
                            encodedPassword
                    );

                    return userRepository.save(newUser);
                });

        return createLoginResponse(user);
    }

    // Generate MyFinance JWT response
    private LoginResponse createLoginResponse(User user) {

        String token = jwtService.generateToken(user.getEmail());

        UserResponse userResponse = new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail()
        );

        return new LoginResponse(
                "Login successful",
                token,
                userResponse
        );
    }
}
