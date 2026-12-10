package com.shelfcheck.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OcrScanRequestDTO {
    // Base64 encoded image or data URL captured via WebRTC
    @NotBlank(message = "Image data is required")
    private String imageBase64;

    private Long shopId;
}
