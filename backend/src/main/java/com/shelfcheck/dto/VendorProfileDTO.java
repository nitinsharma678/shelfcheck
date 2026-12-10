package com.shelfcheck.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VendorProfileDTO {
    private String fullName;
    private String phoneNumber;
    private String businessName;
    private String address;
}
