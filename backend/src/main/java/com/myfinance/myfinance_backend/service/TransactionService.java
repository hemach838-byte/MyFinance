
package com.myfinance.myfinance_backend.service;

import com.myfinance.myfinance_backend.entity.Transaction;
import com.myfinance.myfinance_backend.entity.User;
import com.myfinance.myfinance_backend.repository.TransactionRepository;
import com.myfinance.myfinance_backend.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public TransactionService(
            TransactionRepository transactionRepository,
            UserRepository userRepository) {

        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    public Transaction addTransaction(
            Transaction transaction, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        transaction.setUser(user);

        return transactionRepository.save(transaction);
    }

    public List<Transaction> getTransactions(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        return transactionRepository.findByUser(user);
    }

    // Update an existing transaction
    public Transaction updateTransaction(
            Long transactionId,
            Transaction updatedTransaction,
            String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        Transaction existingTransaction =
                transactionRepository.findById(transactionId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Transaction not found"));

        // Check transaction ownership
        if (!existingTransaction.getUser().getId()
                .equals(user.getId())) {

            throw new RuntimeException(
                    "You are not authorized to update this transaction");
        }

        existingTransaction.setTitle(updatedTransaction.getTitle());
        existingTransaction.setAmount(updatedTransaction.getAmount());
        existingTransaction.setType(updatedTransaction.getType());
        existingTransaction.setCategory(updatedTransaction.getCategory());
        existingTransaction.setDescription(updatedTransaction.getDescription());
        existingTransaction.setTransactionDate(
                updatedTransaction.getTransactionDate());

        return transactionRepository.save(existingTransaction);
    }

    // Delete an existing transaction
    public void deleteTransaction(Long transactionId, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        Transaction transaction =
                transactionRepository.findById(transactionId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Transaction not found"));

        // Check transaction ownership
        if (!transaction.getUser().getId()
                .equals(user.getId())) {

            throw new RuntimeException(
                    "You are not authorized to delete this transaction");
        }

        transactionRepository.delete(transaction);
    }
}
