package com.shelfcheck.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InventoryItemResponseDTO {
    private Long id;
    private Long shopId;
    private String shopName;
    private String name;
    private String category;
    private String sku;
    private BigDecimal price;
    private Integer quantity;
    private String unit;
    private Integer lowStockThreshold;
    private boolean isLowStock;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
