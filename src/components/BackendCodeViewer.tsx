import React, { useState } from 'react';
import { Code, Copy, Check, FileText, Database, Shield, Server, Terminal, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface BackendCodeViewerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackendCodeViewer: React.FC<BackendCodeViewerProps> = ({ isOpen, onClose }) => {
  const [selectedFile, setSelectedFile] = useState<string>('application.properties');
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const files: Record<string, { title: string; category: string; code: string }> = {
    'application.properties': {
      title: 'application.properties',
      category: 'Configuration',
      code: `# ShelfCheck - Hyperlocal SaaS Enterprise Configuration
server.port=8080

# PostgreSQL Database Configuration
spring.datasource.url=jdbc:postgresql://localhost:5432/shelfcheck
spring.datasource.username=postgres
spring.datasource.password=postgres
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA & Hibernate Settings (Zero mock data seeded at boot)
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect

# JWT Security Configuration
shelfcheck.jwt.secret=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
shelfcheck.jwt.expiration-ms=86400000

# CORS Configuration allowing Vite frontend
shelfcheck.cors.allowed-origins=http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000`,
    },
    'Shop.java': {
      title: 'Shop.java (Entity)',
      category: 'Entities & JPA',
      code: `package com.shelfcheck.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "shops")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Shop {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false)
    private String name;

    private String description;

    @NotBlank
    @Column(nullable = false)
    private String address;

    @NotNull
    @Column(nullable = false)
    private Double latitude; // Default Punjab coordinates: 31.0667

    @NotNull
    @Column(nullable = false)
    private Double longitude; // Default Punjab coordinates: 75.3833

    private String phone;
    private String category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendor_id")
    private Vendor vendor;

    @OneToMany(mappedBy = "shop", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<InventoryItem> inventoryItems = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
}`,
    },
    'InventoryItem.java': {
      title: 'InventoryItem.java (Entity)',
      category: 'Entities & JPA',
      code: `package com.shelfcheck.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_items")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class InventoryItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false)
    private String name;

    private String category;
    private String sku;

    @DecimalMin(value = "0.0")
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Min(0)
    @Column(nullable = false)
    private Integer quantity;

    private String unit;

    @Column(name = "low_stock_threshold", nullable = false)
    @Builder.Default
    private Integer lowStockThreshold = 5;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shop_id", nullable = false)
    private Shop shop;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}`,
    },
    'GlobalExceptionHandler.java': {
      title: 'GlobalExceptionHandler.java (@ControllerAdvice)',
      category: 'Exception Handling',
      code: `package com.shelfcheck.exception;

import com.shelfcheck.dto.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex, HttpServletRequest req) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
            ErrorResponse.builder()
                .timestamp(LocalDateTime.now())
                .status(404)
                .error("Not Found")
                .message(ex.getMessage())
                .path(req.getRequestURI())
                .build()
        );
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponse> handleAuth(BadCredentialsException ex, HttpServletRequest req) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
            ErrorResponse.builder()
                .timestamp(LocalDateTime.now())
                .status(401)
                .error("Unauthorized")
                .message("Invalid phone number or password credentials")
                .path(req.getRequestURI())
                .build()
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest req) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e -> errors.put(e.getField(), e.getDefaultMessage()));
        return ResponseEntity.badRequest().body(
            ErrorResponse.builder()
                .timestamp(LocalDateTime.now())
                .status(400)
                .error("Validation Failed")
                .message("Input validation error on payload")
                .path(req.getRequestURI())
                .validationErrors(errors)
                .build()
        );
    }
}`,
    },
    'PagedResponse.java': {
      title: 'PagedResponse.java (Pagination DTO)',
      category: 'DTO Pattern',
      code: `package com.shelfcheck.dto;

import lombok.*;
import org.springframework.data.domain.Page;
import java.util.List;

@Data @Builder
@NoArgsConstructor @AllArgsConstructor
public class PagedResponse<T> {
    private List<T> content;
    private int pageNumber;
    private int pageSize;
    private long totalElements;
    private int totalPages;
    private boolean last;

    public static <T, E> PagedResponse<T> from(Page<E> page, List<T> mapped) {
        return PagedResponse.<T>builder()
                .content(mapped)
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }
}`,
    },
    'EntityDtoMapper.java': {
      title: 'EntityDtoMapper.java (DTO Mapper)',
      category: 'DTO Pattern',
      code: `package com.shelfcheck.mapper;

import com.shelfcheck.dto.*;
import com.shelfcheck.entity.*;
import org.springframework.stereotype.Component;
import java.util.stream.Collectors;

@Component
public class EntityDtoMapper {

    public ShopResponseDTO toShopResponseDTO(Shop s) {
        return ShopResponseDTO.builder()
                .id(s.getId())
                .name(s.getName())
                .address(s.getAddress())
                .latitude(s.getLatitude())
                .longitude(s.getLongitude())
                .phone(s.getPhone())
                .category(s.getCategory())
                .vendorPhoneNumber(s.getVendor() != null ? s.getVendor().getPhoneNumber() : null)
                .inventoryCount(s.getInventoryItems() != null ? s.getInventoryItems().size() : 0)
                .build();
    }

    public InventoryItemResponseDTO toInventoryItemResponseDTO(InventoryItem i) {
        boolean lowStock = i.getQuantity() <= (i.getLowStockThreshold() != null ? i.getLowStockThreshold() : 5);
        return InventoryItemResponseDTO.builder()
                .id(i.getId())
                .shopId(i.getShop().getId())
                .shopName(i.getShop().getName())
                .name(i.getName())
                .category(i.getCategory())
                .sku(i.getSku())
                .price(i.getPrice())
                .quantity(i.getQuantity())
                .unit(i.getUnit())
                .lowStockThreshold(i.getLowStockThreshold())
                .isLowStock(lowStock)
                .build();
    }
}`,
    },
    'ShopController.java': {
      title: 'ShopController.java (REST Controller)',
      category: 'Controllers',
      code: `package com.shelfcheck.controller;

import com.shelfcheck.dto.*;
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

@RestController
@RequestMapping("/api/shops")
@RequiredArgsConstructor
public class ShopController {

    private final ShopService shopService;

    // Advanced Querying & Pagination: GET /api/shops (Default: 20 per page)
    @GetMapping
    public ResponseEntity<PagedResponse<ShopResponseDTO>> getShopsPaged(
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(shopService.getAllShopsPaged(pageable));
    }

    // Haversine Distance Nearby Endpoint: GET /api/shops/nearby?lat={lat}&lng={lng}&radiusKm={radiusKm}
    @GetMapping("/nearby")
    public ResponseEntity<List<ShopResponseDTO>> getNearbyShops(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "50.0") double radiusKm) {
        return ResponseEntity.ok(shopService.getNearbyShops(lat, lng, radiusKm));
    }

    @PostMapping("/create")
    public ResponseEntity<ShopResponseDTO> createShop(
            @Valid @RequestBody ShopRequestDTO request, 
            Authentication auth) {
        String phone = auth != null ? auth.getName() : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(shopService.createShop(request, phone));
    }
}`,
    },
    'ShopService.java': {
      title: 'ShopService.java (Haversine Formula)',
      category: 'Haversine Algorithm',
      code: `package com.shelfcheck.service;

import com.shelfcheck.dto.*;
import com.shelfcheck.entity.Shop;
import com.shelfcheck.repository.ShopRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ShopService {

    private final ShopRepository shopRepository;
    private static final double EARTH_RADIUS_KM = 6371.0;

    /**
     * Haversine Distance Formula:
     * Calculates spherical distance between two GPS coordinates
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

    @Transactional(readOnly = true)
    public List<ShopResponseDTO> getNearbyShops(double customerLat, double customerLng, double radiusKm) {
        return shopRepository.findAll().stream()
            .map(shop -> {
                double distKm = calculateHaversineDistanceKm(customerLat, customerLng, shop.getLatitude(), shop.getLongitude());
                long distM = Math.round(distKm * 1000);
                return ShopResponseDTO.builder()
                    .id(shop.getId())
                    .name(shop.getName())
                    .address(shop.getAddress())
                    .latitude(shop.getLatitude())
                    .longitude(shop.getLongitude())
                    .distanceKm(Math.round(distKm * 100.0) / 100.0)
                    .distanceMeters(distM)
                    .formattedDistance(distM < 1000 ? distM + "m away" : String.format("%.1f km away", distKm))
                    .build();
            })
            .filter(s -> s.getDistanceKm() <= radiusKm)
            .sorted((a, b) -> Double.compare(a.getDistanceKm(), b.getDistanceKm()))
            .collect(Collectors.toList());
    }
}`,
    },
    'InventoryController.java': {
      title: 'InventoryController.java (REST Controller)',
      category: 'Controllers',
      code: `package com.shelfcheck.controller;

import com.shelfcheck.dto.*;
import com.shelfcheck.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    // Advanced Querying & Pagination: GET /api/inventory (Default: 20 per page)
    @GetMapping
    public ResponseEntity<PagedResponse<InventoryItemResponseDTO>> getInventoryPaged(
            @RequestParam(required = false) Long shopId,
            @PageableDefault(size = 20) Pageable pageable) {
        if (shopId != null) {
            return ResponseEntity.ok(inventoryService.getItemsByShopPaged(shopId, pageable));
        }
        return ResponseEntity.ok(inventoryService.getAllInventoryPaged(pageable));
    }

    @PostMapping("/add")
    public ResponseEntity<InventoryItemResponseDTO> addInventory(@Valid @RequestBody InventoryItemRequestDTO request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inventoryService.addInventory(request));
    }

    // AI Camera Scanner Server-side OCR Endpoint
    @PostMapping("/ocr-scan")
    public ResponseEntity<OcrScanResponseDTO> processOcrScan(@Valid @RequestBody OcrScanRequestDTO request) {
        return ResponseEntity.ok(inventoryService.processOcrScan(request));
    }
}`,
    },
    'SecurityConfig.java': {
      title: 'SecurityConfig.java (Spring Security)',
      category: 'Security & JWT',
      code: `package com.shelfcheck.config;

import com.shelfcheck.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> {})
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**", "/api/health", "/api/shops/all").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/inventory/add").authenticated()
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }
}`,
    },
        'OrderRecord.java': {
      title: 'OrderRecord.java (Entity)',
      category: 'Entities',
      code: `package com.shelfcheck.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "order_records")
public class OrderRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String orderNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shop_id", nullable = false)
    private Shop shop;

    @Column(nullable = false)
    private String customerName;

    @Column(nullable = false)
    private String customerPhone;

    @Column(nullable = false, length = 1000)
    private String deliveryAddress;

    @Column(nullable = false)
    private Double totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status = OrderStatus.PENDING;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String itemsJson;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.orderNumber == null) {
            this.orderNumber = "ORD-" + System.currentTimeMillis();
        }
    }
}`,
    },
    'OrderController.java': {
      title: 'OrderController.java (REST Controller)',
      category: 'Controllers',
      code: `package com.shelfcheck.controller;

import com.shelfcheck.dto.OrderRequestDTO;
import com.shelfcheck.dto.OrderResponseDTO;
import com.shelfcheck.service.OrderService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<OrderResponseDTO> createOrder(
            @RequestBody OrderRequestDTO request,
            Authentication authentication) {
        String phone = authentication != null ? authentication.getName() : request.getCustomerPhone();
        OrderResponseDTO created = orderService.createOrder(request, phone);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @GetMapping("/customer")
    public ResponseEntity<List<OrderResponseDTO>> getCustomerOrders(Authentication authentication) {
        String phone = authentication != null ? authentication.getName() : "";
        return ResponseEntity.ok(orderService.getOrdersByCustomerPhone(phone));
    }

    @GetMapping("/shop/{shopId}")
    public ResponseEntity<List<OrderResponseDTO>> getShopOrders(@PathVariable Long shopId) {
        return ResponseEntity.ok(orderService.getOrdersByShopId(shopId));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<OrderResponseDTO> updateOrderStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> statusBody) {
        String newStatus = statusBody.getOrDefault("status", "PENDING");
        return ResponseEntity.ok(orderService.updateOrderStatus(id, newStatus));
    }
}`,
    },
    'schema.sql': {
      title: 'schema.sql (PostgreSQL DDL)',
      category: 'Database',
      code: `-- ShelfCheck PostgreSQL DDL Schema
CREATE TABLE IF NOT EXISTS vendors (
    id BIGSERIAL PRIMARY KEY,
    phone_number VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'ROLE_VENDOR',
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
    id BIGSERIAL PRIMARY KEY,
    phone_number VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'ROLE_CUSTOMER',
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shops (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(255) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    category VARCHAR(100) DEFAULT 'General Store',
    vendor_id BIGINT REFERENCES vendors(id),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id BIGSERIAL PRIMARY KEY,
    shop_id BIGINT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) DEFAULT 'General',
    sku VARCHAR(100) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity >= 0),
    unit VARCHAR(50) DEFAULT 'pcs',
    low_stock_threshold INTEGER DEFAULT 5,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);`,
    },
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(files[selectedFile].code);
    setCopied(true);
    toast.success(`Copied ${files[selectedFile].title} to clipboard!`);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl h-[85vh] bg-white border border-gray-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                Java Spring Boot 3 Enterprise Source Code
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                  Port 8080 • PostgreSQL
                </span>
              </h3>
              <p className="text-xs text-gray-500">
                Entities, Repositories, Services, Controllers, and Security Configuration
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Sidebar + Code Editor */}
        <div className="flex-1 flex overflow-hidden">
          {/* File Explorer Sidebar */}
          <div className="w-64 bg-gray-50 border-r border-gray-200 p-3 space-y-1 overflow-y-auto">
            <div className="text-[10px] uppercase font-mono font-bold text-gray-500 px-2 py-1">
              Backend Source Files
            </div>
            {Object.entries(files).map(([key, item]) => (
              <button
                key={key}
                onClick={() => setSelectedFile(key)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition ${
                  selectedFile === key
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 font-medium'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{item.title}</span>
                </div>
              </button>
            ))}

            <div className="pt-4 mt-4 border-t border-gray-200 px-2">
              <div className="text-[11px] font-bold text-gray-800 flex items-center gap-1.5 mb-1">
                <Terminal className="w-3.5 h-3.5 text-emerald-600" />
                Maven Quick Run
              </div>
              <code className="text-[10px] font-mono text-emerald-700 block bg-emerald-50 p-2 rounded-xl border border-emerald-200 break-all select-all font-semibold">
                mvn clean spring-boot:run
              </code>
            </div>
          </div>

          {/* Code Viewer */}
          <div className="flex-1 flex flex-col bg-gray-900 overflow-hidden">
            {/* Tab Header with Copy Button */}
            <div className="px-5 py-2.5 bg-gray-950/90 border-b border-gray-800 flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-gray-300">
                {files[selectedFile].title}
              </span>
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white flex items-center gap-1.5 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>

            {/* Code Content */}
            <div className="flex-1 p-5 overflow-auto font-mono text-xs leading-relaxed text-gray-200 bg-gray-950/60">
              <pre>
                <code>{files[selectedFile].code}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
