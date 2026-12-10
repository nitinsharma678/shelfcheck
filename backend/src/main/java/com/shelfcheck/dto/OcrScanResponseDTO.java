package com.shelfcheck.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OcrScanResponseDTO {
    private String detectedProductName;
    private Integer detectedQuantity;
    private String detectedCategory;
    private String suggestedSku;
    private BigDecimal estimatedPrice;
    private String unit;
    private Double confidenceScore;
    private String message;
}
