package com.shelfcheck.repository;

import com.shelfcheck.entity.OrderRecord;
import com.shelfcheck.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRecordRepository extends JpaRepository<OrderRecord, Long> {
    List<OrderRecord> findByCustomerPhoneOrderByCreatedAtDesc(String customerPhone);
    List<OrderRecord> findByShopIdOrderByCreatedAtDesc(Long shopId);
    Optional<OrderRecord> findByOrderNumber(String orderNumber);
    List<OrderRecord> findByStatusOrderByCreatedAtDesc(OrderStatus status);
}
