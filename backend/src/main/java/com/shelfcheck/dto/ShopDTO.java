package com.shelfcheck.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class ShopDTO {
    private Long id;

    @NotBlank(message = "Shop name is required")
    private String name;

    private String description;

    @NotBlank(message = "Address is required")
    private String address;

    @NotNull(message = "Latitude is required")
    private Double latitude;

    @NotNull(message = "Longitude is required")
    private Double longitude;

    private String phone;

    private String category;

    private Long vendorId;
    private String vendorName;

    private Integer inventoryCount;
    private List<InventoryItemDTO> items;
    private LocalDateTime createdAt;

    // Haversine geodesic distance fields
    private Double distanceKm;
    private Long distanceMeters;
    private String formattedDistance;
}
