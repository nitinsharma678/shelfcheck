package com.shelfcheck.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shelfcheck.dto.OrderRequestDTO;
import com.shelfcheck.dto.OrderResponseDTO;
import com.shelfcheck.entity.Customer;
import com.shelfcheck.entity.InventoryItem;
import com.shelfcheck.entity.OrderRecord;
import com.shelfcheck.entity.OrderStatus;
import com.shelfcheck.entity.Shop;
import com.shelfcheck.exception.ResourceNotFoundException;
import com.shelfcheck.repository.CustomerRepository;
import com.shelfcheck.repository.InventoryItemRepository;
import com.shelfcheck.repository.OrderRecordRepository;
import com.shelfcheck.repository.ShopRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private final OrderRecordRepository orderRecordRepository;
    private final ShopRepository shopRepository;
    private final CustomerRepository customerRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final ObjectMapper objectMapper;

    public OrderService(OrderRecordRepository orderRecordRepository,
                        ShopRepository shopRepository,
                        CustomerRepository customerRepository,
                        InventoryItemRepository inventoryItemRepository,
                        ObjectMapper objectMapper) {
        this.orderRecordRepository = orderRecordRepository;
        this.shopRepository = shopRepository;
        this.customerRepository = customerRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public OrderResponseDTO createOrder(OrderRequestDTO request, String authenticatedPhone) {
        Long shopIdVal;
        try {
            shopIdVal = Long.parseLong(request.getShopId());
        } catch (Exception e) {
            shopIdVal = 1L;
        }

        Shop shop = shopRepository.findById(shopIdVal).orElse(null);

        Customer customer = null;
        if (authenticatedPhone != null && !authenticatedPhone.isEmpty()) {
            customer = customerRepository.findByPhoneNumber(authenticatedPhone).orElse(null);
        }

        String itemsJson = request.getItemsJson() != null ? request.getItemsJson() : "[]";

        OrderRecord order = new OrderRecord();
        order.setShop(shop);
        order.setCustomer(customer);
        order.setCustomerName(request.getCustomerName() != null
                ? request.getCustomerName()
                : (customer != null ? customer.getFullName() : "Customer"));
        order.setCustomerPhone(authenticatedPhone != null ? authenticatedPhone : request.getCustomerPhone());
        order.setDeliveryAddress(request.getDeliveryAddress() != null
                ? request.getDeliveryAddress()
                : (customer != null ? customer.getDeliveryAddress() : "Pickup"));
        order.setTotalAmount(request.getTotalAmount() != null ? request.getTotalAmount() : 0.0);
        order.setStatus(OrderStatus.PENDING);
        order.setItemsJson(itemsJson);

        OrderRecord saved = orderRecordRepository.save(order);

        // Auto-deduct ordered quantities from store inventory
        deductInventoryStock(itemsJson);

        return mapToDTO(saved);
    }

    private void deductInventoryStock(String itemsJson) {
        try {
            JsonNode rootNode = objectMapper.readTree(itemsJson);
            if (!rootNode.isArray()) return;

            for (JsonNode node : rootNode) {
                if (!node.has("id") || !node.has("quantity")) continue;

                Long itemId = node.get("id").asLong();
                int orderedQty = node.get("quantity").asInt();

                inventoryItemRepository.findById(itemId).ifPresent(invItem -> {
                    int currentQty = invItem.getQuantity() != null ? invItem.getQuantity() : 0;
                    int updatedQty = Math.max(0, currentQty - orderedQty);
                    invItem.setQuantity(updatedQty);
                    inventoryItemRepository.save(invItem);
                });
            }
        } catch (Exception e) {
            System.err.println("[ShelfCheck] Stock deduction warning: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<OrderResponseDTO> getOrdersByCustomerPhone(String phone) {
        return orderRecordRepository.findByCustomerPhoneOrderByCreatedAtDesc(phone)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderResponseDTO> getOrdersByShopId(Long shopId) {
        return orderRecordRepository.findByShopIdOrderByCreatedAtDesc(shopId)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public OrderResponseDTO updateOrderStatus(Long orderId, String newStatus) {
        OrderRecord order = orderRecordRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        try {
            order.setStatus(OrderStatus.valueOf(newStatus.toUpperCase()));
        } catch (IllegalArgumentException e) {
            order.setStatus(OrderStatus.PENDING);
        }

        OrderRecord updated = orderRecordRepository.save(order);
        return mapToDTO(updated);
    }

    private OrderResponseDTO mapToDTO(OrderRecord entity) {
        OrderResponseDTO dto = new OrderResponseDTO();
        dto.setId(entity.getId());
        dto.setOrderNumber(entity.getOrderNumber());
        if (entity.getShop() != null) {
            dto.setShopId(String.valueOf(entity.getShop().getId()));
            dto.setShopName(entity.getShop().getName());
            dto.setShopPhone(entity.getShop().getPhone());
        }
        dto.setCustomerName(entity.getCustomerName());
        dto.setCustomerPhone(entity.getCustomerPhone());
        dto.setDeliveryAddress(entity.getDeliveryAddress());
        dto.setTotalAmount(entity.getTotalAmount());
        dto.setStatus(entity.getStatus().name());
        dto.setItemsJson(entity.getItemsJson());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}
