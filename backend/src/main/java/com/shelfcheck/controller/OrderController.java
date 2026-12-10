package com.shelfcheck.controller;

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
        List<OrderResponseDTO> orders = orderService.getOrdersByCustomerPhone(phone);
        return ResponseEntity.ok(orders);
    }

    @GetMapping("/shop/{shopId}")
    public ResponseEntity<List<OrderResponseDTO>> getShopOrders(@PathVariable Long shopId) {
        List<OrderResponseDTO> orders = orderService.getOrdersByShopId(shopId);
        return ResponseEntity.ok(orders);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<OrderResponseDTO> updateOrderStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> statusBody) {
        String newStatus = statusBody.getOrDefault("status", "PENDING");
        OrderResponseDTO updated = orderService.updateOrderStatus(id, newStatus);
        return ResponseEntity.ok(updated);
    }
}
