package com.shelfcheck.repository;

import com.shelfcheck.entity.InventoryItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InventoryItemRepository extends JpaRepository<InventoryItem, Long> {
    Page<InventoryItem> findAll(Pageable pageable);

    Page<InventoryItem> findByShopId(Long shopId, Pageable pageable);

    List<InventoryItem> findByShopId(Long shopId);

    @Query("SELECT i FROM InventoryItem i WHERE i.quantity <= i.lowStockThreshold")
    Page<InventoryItem> findLowStockItems(Pageable pageable);

    @Query("SELECT i FROM InventoryItem i WHERE i.quantity <= i.lowStockThreshold")
    List<InventoryItem> findLowStockItemsList();

    @Query("SELECT i FROM InventoryItem i WHERE i.shop.id = :shopId AND i.quantity <= i.lowStockThreshold")
    List<InventoryItem> findLowStockItemsByShop(@Param("shopId") Long shopId);
}
