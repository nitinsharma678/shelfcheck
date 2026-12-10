package com.shelfcheck.controller;

import com.shelfcheck.dto.CustomerProfileDTO;
import com.shelfcheck.dto.VendorProfileDTO;
import com.shelfcheck.entity.Customer;
import com.shelfcheck.entity.Vendor;
import com.shelfcheck.repository.CustomerRepository;
import com.shelfcheck.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ProfileController {

    private final CustomerRepository customerRepository;
    private final VendorRepository vendorRepository;

    @GetMapping("/customers/profile")
    public ResponseEntity<?> getCustomerProfile(Authentication auth) {
        if (auth == null || auth.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Unauthorized"));
        }

        Optional<Customer> opt = customerRepository.findByPhoneNumber(auth.getName());
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Customer not found with phone: " + auth.getName()));
        }

        Customer customer = opt.get();
        return ResponseEntity.ok(CustomerProfileDTO.builder()
                .fullName(customer.getFullName())
                .phoneNumber(customer.getPhoneNumber())
                .deliveryAddress(customer.getDeliveryAddress())
                .build());
    }

    @PutMapping("/customers/profile")
    @Transactional
    public ResponseEntity<?> updateCustomerProfile(
            @RequestBody CustomerProfileDTO dto,
            Authentication auth) {
        if (auth == null || auth.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Unauthorized"));
        }

        Optional<Customer> opt = customerRepository.findByPhoneNumber(auth.getName());
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Customer not found with phone: " + auth.getName()));
        }

        Customer customer = opt.get();
        if (dto.getFullName() != null && !dto.getFullName().isBlank()) {
            customer.setFullName(dto.getFullName().trim());
        }
        if (dto.getDeliveryAddress() != null) {
            customer.setDeliveryAddress(dto.getDeliveryAddress().trim());
        }

        Customer saved = customerRepository.save(customer);
        return ResponseEntity.ok(CustomerProfileDTO.builder()
                .fullName(saved.getFullName())
                .phoneNumber(saved.getPhoneNumber())
                .deliveryAddress(saved.getDeliveryAddress())
                .build());
    }

    @GetMapping("/vendors/profile")
    public ResponseEntity<?> getVendorProfile(Authentication auth) {
        if (auth == null || auth.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Unauthorized"));
        }

        Optional<Vendor> opt = vendorRepository.findByPhoneNumber(auth.getName());
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Vendor not found with phone: " + auth.getName()));
        }

        Vendor vendor = opt.get();
        return ResponseEntity.ok(VendorProfileDTO.builder()
                .fullName(vendor.getFullName())
                .phoneNumber(vendor.getPhoneNumber())
                .businessName(vendor.getBusinessName())
                .address(vendor.getAddress())
                .build());
    }

    @PutMapping("/vendors/profile")
    @Transactional
    public ResponseEntity<?> updateVendorProfile(
            @RequestBody VendorProfileDTO dto,
            Authentication auth) {
        if (auth == null || auth.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Unauthorized"));
        }

        Optional<Vendor> opt = vendorRepository.findByPhoneNumber(auth.getName());
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Vendor not found with phone: " + auth.getName()));
        }

        Vendor vendor = opt.get();
        if (dto.getFullName() != null && !dto.getFullName().isBlank()) {
            vendor.setFullName(dto.getFullName().trim());
        }
        if (dto.getBusinessName() != null) {
            vendor.setBusinessName(dto.getBusinessName().trim());
        }
        if (dto.getAddress() != null) {
            vendor.setAddress(dto.getAddress().trim());
        }

        Vendor saved = vendorRepository.save(vendor);
        return ResponseEntity.ok(VendorProfileDTO.builder()
                .fullName(saved.getFullName())
                .phoneNumber(saved.getPhoneNumber())
                .businessName(saved.getBusinessName())
                .address(saved.getAddress())
                .build());
    }
}
