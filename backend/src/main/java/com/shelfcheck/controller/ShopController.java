package com.shelfcheck.controller;

import com.shelfcheck.dto.PagedResponse;
import com.shelfcheck.dto.ShopRequestDTO;
import com.shelfcheck.dto.ShopResponseDTO;
import com.shelfcheck.service.ShopService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/shops")
@RequiredArgsConstructor
public class ShopController {

    private final ShopService shopService;

    /**
     * Map Explorer Endpoint: GET /api/shops
     * Returns paginated shops using Spring Data Pageable (Default: 20 per page)
     * STRICT DTO Pattern: Returns PagedResponse<ShopResponseDTO>
     */
    @GetMapping
    public ResponseEntity<PagedResponse<ShopResponseDTO>> getShopsPaged(
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        PagedResponse<ShopResponseDTO> response = shopService.getAllShopsPaged(pageable);
        return ResponseEntity.ok(response);
    }

    /**
     * All shops list endpoint: GET /api/shops/all
     * For rapid Leaflet map pin clustering
     */
    @GetMapping("/all")
    public ResponseEntity<List<ShopResponseDTO>> getAllShops() {
        List<ShopResponseDTO> shops = shopService.getAllShopsList();
        return ResponseEntity.ok(shops);
    }

    /**
     * Haversine Distance Endpoint: GET /api/shops/nearby?lat={lat}&lng={lng}&radiusKm={radiusKm}
     * Calculates exact geodesic distance between customer coordinates and vendor shops
     * Returns shops sorted by proximity with distanceMeters, distanceKm, and formattedDistance
     */
    @GetMapping("/nearby")
    public ResponseEntity<List<ShopResponseDTO>> getNearbyShops(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "50.0") double radiusKm) {
        List<ShopResponseDTO> nearby = shopService.getNearbyShops(lat, lng, radiusKm);
        return ResponseEntity.ok(nearby);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ShopResponseDTO> getShopById(@PathVariable Long id) {
        ShopResponseDTO shop = shopService.getShopById(id);
        return ResponseEntity.ok(shop);
    }

    /**
     * Create shop associated with authenticated vendor phone number
     * STRICT DTO Pattern: Accepts ShopRequestDTO, returns ShopResponseDTO
     */
    @PostMapping("/create")
    public ResponseEntity<ShopResponseDTO> createShop(
            @Valid @RequestBody ShopRequestDTO request,
            Authentication authentication) {
        String phoneNumber = authentication != null ? authentication.getName() : null;
        ShopResponseDTO created = shopService.createShop(request, phoneNumber);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
