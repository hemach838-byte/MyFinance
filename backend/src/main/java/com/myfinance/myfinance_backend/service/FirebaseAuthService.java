
package com.myfinance.myfinance_backend.service;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseToken;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class FirebaseAuthService {

    private static final Logger logger =
            LoggerFactory.getLogger(FirebaseAuthService.class);

    public FirebaseToken verifyToken(String idToken) {

        try {
            return FirebaseAuth.getInstance()
                    .verifyIdToken(idToken);

        } catch (Exception e) {

            logger.error(
                    "Firebase token verification failed: {}",
                    e.getMessage(),
                    e
            );

            throw new RuntimeException(
                    "Invalid Firebase authentication token.", e
            );
        }
    }
}
