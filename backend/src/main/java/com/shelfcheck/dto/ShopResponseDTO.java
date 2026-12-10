package com.shelfcheck.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShopResponseDTO {
    private Long id;
    private String name;
    private String description;
    private String address;
    private Double latitude;
    private Double longitude;
    private String phone;
    private String category;
    private Long vendorId;
    private String vendorFullName;
    private String vendorPhoneNumber;
    private Integer inventoryCount;
    private List<InventoryItemResponseDTO> items;
    private LocalDateTime createdAt;

    // Haversine geodesic distance fields
    private Double distanceKm;
    private Long distanceMeters;
    private String formattedDistance;
}
