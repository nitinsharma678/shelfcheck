package com.shelfcheck.controller;

import com.shelfcheck.dto.*;
import com.shelfcheck.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    /**
     * Paginated Inventory Query Endpoint: GET /api/inventory
     * Spring Data JPA Pageable (Default: 20 per page, sorted by id desc)
     * STRICT DTO Pattern: Returns PagedResponse<InventoryItemResponseDTO>
     */
    @GetMapping
    public ResponseEntity<PagedResponse<InventoryItemResponseDTO>> getInventoryPaged(
            @RequestParam(required = false) Long shopId,
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        if (shopId != null) {
            return ResponseEntity.ok(inventoryService.getItemsByShopPaged(shopId, pageable));
        }
        return ResponseEntity.ok(inventoryService.getAllInventoryPaged(pageable));
    }

    /**
     * Unpaginated list for immediate frontend live audio alert monitoring
     */
    @GetMapping("/all")
    public ResponseEntity<List<InventoryItemResponseDTO>> getAllInventory() {
        return ResponseEntity.ok(inventoryService.getAllInventoryList());
    }

    /**
     * Add inventory item to shop
     * STRICT DTO Pattern: Accepts InventoryItemRequestDTO, returns InventoryItemResponseDTO
     */
    @PostMapping("/add")
    public ResponseEntity<InventoryItemResponseDTO> addInventory(@Valid @RequestBody InventoryItemRequestDTO request) {
        InventoryItemResponseDTO created = inventoryService.addInventory(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * AI Camera Scanner Server-side OCR Endpoint
     * Processes WebRTC image snapshot and extracts product attributes
     */
    @PostMapping("/ocr-scan")
    public ResponseEntity<OcrScanResponseDTO> processOcrScan(@Valid @RequestBody OcrScanRequestDTO request) {
        OcrScanResponseDTO response = inventoryService.processOcrScan(request);
        return ResponseEntity.ok(response);
    }

    /**
     * Paginated low-stock items
     */
    @GetMapping("/low-stock")
    public ResponseEntity<PagedResponse<InventoryItemResponseDTO>> getLowStockItems(
            @PageableDefault(size = 20, sort = "quantity", direction = Sort.Direction.ASC) Pageable pageable) {
        return ResponseEntity.ok(inventoryService.getLowStockItemsPaged(pageable));
    }

    /**
     * Update stock count
     */
    @PutMapping("/update-stock")
    public ResponseEntity<InventoryItemResponseDTO> updateStock(@RequestBody Map<String, Object> payload) {
        Long id = Long.valueOf(payload.get("id").toString());
        Integer quantity = Integer.valueOf(payload.get("quantity").toString());
        InventoryItemResponseDTO updated = inventoryService.updateStock(id, quantity);
        return ResponseEntity.ok(updated);
    }
}
