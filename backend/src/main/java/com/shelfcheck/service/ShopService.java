package com.shelfcheck.service;

import com.shelfcheck.dto.PagedResponse;
import com.shelfcheck.dto.ShopRequestDTO;
import com.shelfcheck.dto.ShopResponseDTO;
import com.shelfcheck.entity.Shop;
import com.shelfcheck.entity.Vendor;
import com.shelfcheck.exception.ResourceNotFoundException;
import com.shelfcheck.mapper.EntityDtoMapper;
import com.shelfcheck.repository.ShopRepository;
import com.shelfcheck.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ShopService {

    private final ShopRepository shopRepository;
    private final VendorRepository vendorRepository;
    private final EntityDtoMapper mapper;

    /**
     * Earth mean radius in kilometers
     */
    private static final double EARTH_RADIUS_KM = 6371.0;

    /**
     * Haversine Distance Formula:
     * d = 2 * R * asin(sqrt(sin^2(dlat/2) + cos(lat1)*cos(lat2)*sin^2(dlng/2)))
     */
    public static double calculateHaversineDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                   Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                   Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_KM * c;
    }

    /**
     * Paginated retrieval of shops with Spring Data JPA Pageable
     */
    @Transactional(readOnly = true)
    public PagedResponse<ShopResponseDTO> getAllShopsPaged(Pageable pageable) {
        Page<Shop> shopPage = shopRepository.findAll(pageable);
        List<ShopResponseDTO> dtoList = shopPage.getContent().stream()
                .map(mapper::toShopResponseDTO)
                .collect(Collectors.toList());

        return PagedResponse.from(shopPage, dtoList);
    }

    /**
     * Unpaginated list for quick map clustering fallback
     */
    @Transactional(readOnly = true)
    public List<ShopResponseDTO> getAllShopsList() {
        return shopRepository.findAll().stream()
                .map(mapper::toShopResponseDTO)
                .collect(Collectors.toList());
    }

    /**
     * Nearby Shops Query using Haversine Geodesic Distance
     * GET /api/shops/nearby?lat={lat}&lng={lng}&radiusKm={radiusKm}
     */
    @Transactional(readOnly = true)
    public List<ShopResponseDTO> getNearbyShops(double customerLat, double customerLng, double radiusKm) {
        return shopRepository.findAll().stream()
                .map(shop -> {
                    ShopResponseDTO dto = mapper.toShopResponseDTO(shop);
                    double distKm = calculateHaversineDistanceKm(customerLat, customerLng, shop.getLatitude(), shop.getLongitude());
                    long distMeters = Math.round(distKm * 1000);
                    dto.setDistanceKm(Math.round(distKm * 100.0) / 100.0);
                    dto.setDistanceMeters(distMeters);
                    if (distMeters < 1000) {
                        dto.setFormattedDistance(distMeters + "m away");
                    } else {
                        dto.setFormattedDistance(String.format("%.1f km away", distKm));
                    }
                    return dto;
                })
                .filter(dto -> dto.getDistanceKm() <= radiusKm)
                .sorted((a, b) -> Double.compare(a.getDistanceKm(), b.getDistanceKm()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ShopResponseDTO getShopById(Long id) {
        Shop shop = shopRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found with id: " + id));
        return mapper.toShopResponseDTO(shop);
    }

    /**
     * Strict Transaction Management: Rollback on any RuntimeException
     */
    @Transactional(rollbackFor = Exception.class)
    public ShopResponseDTO createShop(ShopRequestDTO dto, String userPhoneNumber) {
        Vendor vendor = null;
        if (userPhoneNumber != null && !userPhoneNumber.isBlank()) {
            vendor = vendorRepository.findByPhoneNumber(userPhoneNumber).orElse(null);
        }

        Shop shop = mapper.toShopEntity(dto, vendor);
        Shop saved = shopRepository.save(shop);
        return mapper.toShopResponseDTO(saved);
    }
}
