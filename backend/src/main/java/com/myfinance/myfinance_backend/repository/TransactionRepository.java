
package com.myfinance.myfinance_backend.repository;

import com.myfinance.myfinance_backend.entity.Transaction;
import com.myfinance.myfinance_backend.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TransactionRepository
        extends JpaRepository<Transaction, Long> {

    List<Transaction> findByUser(User user);

    List<Transaction> findByUserId(Long userId);
}
