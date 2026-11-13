
package com.myfinance.myfinance_backend.controller;

import com.myfinance.myfinance_backend.dto.TransactionResponse;
import com.myfinance.myfinance_backend.entity.Transaction;
import com.myfinance.myfinance_backend.service.TransactionService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    // Add a new transaction
    @PostMapping
    public ResponseEntity<TransactionResponse> addTransaction(
            @RequestBody Transaction transaction,
            Authentication authentication) {

        Transaction savedTransaction =
                transactionService.addTransaction(
                        transaction,
                        authentication.getName()
                );

        TransactionResponse response =
                convertToResponse(savedTransaction);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Get all transactions of the logged-in user
    @GetMapping
    public ResponseEntity<List<TransactionResponse>> getTransactions(
            Authentication authentication) {

        List<TransactionResponse> responses =
                transactionService.getTransactions(
                        authentication.getName()
                )
                .stream()
                .map(this::convertToResponse)
                .toList();

        return ResponseEntity.ok(responses);
    }

    // Update an existing transaction
    @PutMapping("/{id}")
    public ResponseEntity<TransactionResponse> updateTransaction(
            @PathVariable Long id,
            @RequestBody Transaction transaction,
            Authentication authentication) {

        Transaction updatedTransaction =
                transactionService.updateTransaction(
                        id,
                        transaction,
                        authentication.getName()
                );

        return ResponseEntity.ok(
                convertToResponse(updatedTransaction)
        );
    }

    // Delete an existing transaction
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTransaction(
            @PathVariable Long id,
            Authentication authentication) {

        transactionService.deleteTransaction(
                id,
                authentication.getName()
        );

        return ResponseEntity.noContent().build();
    }

    // Convert Transaction entity into TransactionResponse DTO
    private TransactionResponse convertToResponse(
            Transaction transaction) {

        return new TransactionResponse(
                transaction.getId(),
                transaction.getTitle(),
                transaction.getAmount(),
                transaction.getType(),
                transaction.getCategory(),
                transaction.getDescription(),
                transaction.getTransactionDate(),
                transaction.getUser().getId()
        );
    }
}
