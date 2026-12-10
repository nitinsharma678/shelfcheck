package com.shelfcheck.mapper;

import com.shelfcheck.dto.*;
import com.shelfcheck.entity.InventoryItem;
import com.shelfcheck.entity.Shop;
import com.shelfcheck.entity.Vendor;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Enterprise Entity-DTO Mapper
 * Completely isolates internal JPA @Entity models from REST API consumers
 */
@Component
public class EntityDtoMapper {

    public ShopResponseDTO toShopResponseDTO(Shop shop) {
        if (shop == null) return null;

        List<InventoryItemResponseDTO> items = shop.getInventoryItems() != null
                ? shop.getInventoryItems().stream()
                .map(this::toInventoryItemResponseDTO)
                .collect(Collectors.toList())
                : Collections.emptyList();

        Vendor vendor = shop.getVendor();

        return ShopResponseDTO.builder()
                .id(shop.getId())
                .name(shop.getName())
                .description(shop.getDescription())
                .address(shop.getAddress())
                .latitude(shop.getLatitude())
                .longitude(shop.getLongitude())
                .phone(shop.getPhone())
                .category(shop.getCategory())
                .vendorId(vendor != null ? vendor.getId() : null)
                .vendorFullName(vendor != null ? vendor.getFullName() : null)
                .vendorPhoneNumber(vendor != null ? vendor.getPhoneNumber() : null)
                .inventoryCount(items.size())
                .items(items)
                .createdAt(shop.getCreatedAt())
                .build();
    }

    public InventoryItemResponseDTO toInventoryItemResponseDTO(InventoryItem item) {
        if (item == null) return null;

        boolean isLowStock = item.getQuantity() != null &&
                item.getLowStockThreshold() != null &&
                item.getQuantity() <= item.getLowStockThreshold();

        return InventoryItemResponseDTO.builder()
                .id(item.getId())
                .shopId(item.getShop() != null ? item.getShop().getId() : null)
                .shopName(item.getShop() != null ? item.getShop().getName() : null)
                .name(item.getName())
                .category(item.getCategory())
                .sku(item.getSku())
                .price(item.getPrice())
                .quantity(item.getQuantity())
                .unit(item.getUnit())
                .lowStockThreshold(item.getLowStockThreshold())
                .isLowStock(isLowStock)
                .createdAt(item.getCreatedAt())
                .updatedAt(item.getUpdatedAt())
                .build();
    }

    public Shop toShopEntity(ShopRequestDTO dto, Vendor vendor) {
        if (dto == null) return null;

        return Shop.builder()
                .name(dto.getName().trim())
                .description(dto.getDescription())
                .address(dto.getAddress().trim())
                .latitude(dto.getLatitude())
                .longitude(dto.getLongitude())
                .phone(dto.getPhone() != null && !dto.getPhone().isBlank() ? dto.getPhone().trim() : (vendor != null ? vendor.getPhoneNumber() : null))
                .category(dto.getCategory() != null && !dto.getCategory().isBlank() ? dto.getCategory().trim() : "General Store")
                .vendor(vendor)
                .build();
    }

    public InventoryItem toInventoryItemEntity(InventoryItemRequestDTO dto, Shop shop) {
        if (dto == null) return null;

        String sku = dto.getSku();
        if (sku == null || sku.isBlank()) {
            sku = "SKU-" + System.currentTimeMillis() % 1000000;
        }

        return InventoryItem.builder()
                .shop(shop)
                .name(dto.getName().trim())
                .category(dto.getCategory() != null && !dto.getCategory().isBlank() ? dto.getCategory().trim() : "General")
                .sku(sku.trim())
                .price(dto.getPrice())
                .quantity(dto.getQuantity())
                .unit(dto.getUnit() != null && !dto.getUnit().isBlank() ? dto.getUnit().trim() : "pcs")
                .lowStockThreshold(dto.getLowStockThreshold() != null ? dto.getLowStockThreshold() : 5)
                .build();
    }
}
