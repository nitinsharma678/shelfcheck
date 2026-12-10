package com.shelfcheck.repository;

import com.shelfcheck.entity.Shop;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ShopRepository extends JpaRepository<Shop, Long> {
    Page<Shop> findAll(Pageable pageable);

    Page<Shop> findByVendorId(Long vendorId, Pageable pageable);

    List<Shop> findByVendorId(Long vendorId);

    @Query("SELECT s FROM Shop s LEFT JOIN FETCH s.inventoryItems")
    List<Shop> findAllWithInventory();
}
