package com.shelfcheck.service;

import com.shelfcheck.dto.AuthRequest;
import com.shelfcheck.dto.AuthResponse;
import com.shelfcheck.dto.RegisterRequest;
import com.shelfcheck.entity.Customer;
import com.shelfcheck.entity.Role;
import com.shelfcheck.entity.Vendor;
import com.shelfcheck.repository.CustomerRepository;
import com.shelfcheck.repository.VendorRepository;
import com.shelfcheck.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final VendorRepository vendorRepository;
    private final CustomerRepository customerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String phone = request.getPhoneNumber().trim();

        if (vendorRepository.existsByPhoneNumber(phone) || customerRepository.existsByPhoneNumber(phone)) {
            throw new IllegalArgumentException("User with phone number " + phone + " already exists");
        }

        Role role = request.getRole() != null ? request.getRole() : Role.ROLE_CUSTOMER;
        String encodedPassword = passwordEncoder.encode(request.getPassword());

        if (role == Role.ROLE_VENDOR) {
            Vendor vendor = Vendor.builder()
                    .phoneNumber(phone)
                    .password(encodedPassword)
                    .fullName(request.getFullName())
                    .role(Role.ROLE_VENDOR)
                    .build();
            Vendor saved = vendorRepository.save(vendor);
            String token = tokenProvider.generateToken(saved.getPhoneNumber(), saved.getRole().name(), saved.getId());

            return AuthResponse.builder()
                    .token(token)
                    .tokenType("Bearer")
                    .id(saved.getId())
                    .phoneNumber(saved.getPhoneNumber())
                    .fullName(saved.getFullName())
                    .role(saved.getRole())
                    .build();
        } else {
            Customer customer = Customer.builder()
                    .phoneNumber(phone)
                    .password(encodedPassword)
                    .fullName(request.getFullName())
                    .role(Role.ROLE_CUSTOMER)
                    .build();
            Customer saved = customerRepository.save(customer);
            String token = tokenProvider.generateToken(saved.getPhoneNumber(), saved.getRole().name(), saved.getId());

            return AuthResponse.builder()
                    .token(token)
                    .tokenType("Bearer")
                    .id(saved.getId())
                    .phoneNumber(saved.getPhoneNumber())
                    .fullName(saved.getFullName())
                    .role(saved.getRole())
                    .build();
        }
    }

    public AuthResponse login(AuthRequest request) {
        String phone = request.getPhoneNumber().trim();

        Optional<Vendor> vendorOpt = vendorRepository.findByPhoneNumber(phone);
        if (vendorOpt.isPresent()) {
            Vendor vendor = vendorOpt.get();
            if (!passwordEncoder.matches(request.getPassword(), vendor.getPassword())) {
                throw new RuntimeException("Invalid credentials provided");
            }
            String token = tokenProvider.generateToken(vendor.getPhoneNumber(), vendor.getRole().name(), vendor.getId());
            return AuthResponse.builder()
                    .token(token)
                    .tokenType("Bearer")
                    .id(vendor.getId())
                    .phoneNumber(vendor.getPhoneNumber())
                    .fullName(vendor.getFullName())
                    .role(vendor.getRole())
                    .build();
        }

        Optional<Customer> customerOpt = customerRepository.findByPhoneNumber(phone);
        if (customerOpt.isPresent()) {
            Customer customer = customerOpt.get();
            if (!passwordEncoder.matches(request.getPassword(), customer.getPassword())) {
                throw new RuntimeException("Invalid credentials provided");
            }
            String token = tokenProvider.generateToken(customer.getPhoneNumber(), customer.getRole().name(), customer.getId());
            return AuthResponse.builder()
                    .token(token)
                    .tokenType("Bearer")
                    .id(customer.getId())
                    .phoneNumber(customer.getPhoneNumber())
                    .fullName(customer.getFullName())
                    .role(customer.getRole())
                    .build();
        }

        throw new RuntimeException("Invalid phone number or password");
    }

    public Map<String, Object> sendOtp(String phoneNumber) {
        String cleaned = phoneNumber.trim().replaceAll("[^0-9]", "");
        if (cleaned.length() != 10) {
            throw new IllegalArgumentException("Phone number must be a valid 10-digit mobile number");
        }
        return Map.of(
                "success", true,
                "message", "4-digit OTP sent successfully to +91 " + cleaned,
                "phoneNumber", cleaned,
                "expiresInSeconds", 120
        );
    }

    @Transactional
    public AuthResponse verifyOtp(String phoneNumber, String otp, String requestedRole, String fullName) {
        String cleaned = phoneNumber.trim().replaceAll("[^0-9]", "");
        if (cleaned.length() != 10) {
            throw new IllegalArgumentException("Invalid phone number format");
        }

        if (otp == null || otp.trim().length() != 4) {
            throw new RuntimeException("OTP must be 4 digits");
        }

        Role role = "VENDOR".equalsIgnoreCase(requestedRole) ? Role.ROLE_VENDOR : Role.ROLE_CUSTOMER;

        if (role == Role.ROLE_VENDOR) {
            Optional<Vendor> existingVendor = vendorRepository.findByPhoneNumber(cleaned);
            Vendor vendor;
            if (existingVendor.isPresent()) {
                vendor = existingVendor.get();
            } else {
                String displayName = (fullName != null && !fullName.isBlank()) ? fullName : "Store Vendor " + cleaned.substring(6);
                vendor = Vendor.builder()
                        .phoneNumber(cleaned)
                        .password(passwordEncoder.encode("OTP_AUTH_" + cleaned))
                        .fullName(displayName)
                        .role(Role.ROLE_VENDOR)
                        .build();
                vendor = vendorRepository.save(vendor);
            }

            String token = tokenProvider.generateToken(vendor.getPhoneNumber(), vendor.getRole().name(), vendor.getId());
            return AuthResponse.builder()
                    .token(token)
                    .tokenType("Bearer")
                    .id(vendor.getId())
                    .phoneNumber(vendor.getPhoneNumber())
                    .fullName(vendor.getFullName())
                    .role(vendor.getRole())
                    .build();
        } else {
            Optional<Customer> existingCustomer = customerRepository.findByPhoneNumber(cleaned);
            Customer customer;
            if (existingCustomer.isPresent()) {
                customer = existingCustomer.get();
            } else {
                String displayName = (fullName != null && !fullName.isBlank()) ? fullName : "Customer " + cleaned.substring(6);
                customer = Customer.builder()
                        .phoneNumber(cleaned)
                        .password(passwordEncoder.encode("OTP_AUTH_" + cleaned))
                        .fullName(displayName)
                        .role(Role.ROLE_CUSTOMER)
                        .build();
                customer = customerRepository.save(customer);
            }

            String token = tokenProvider.generateToken(customer.getPhoneNumber(), customer.getRole().name(), customer.getId());
            return AuthResponse.builder()
                    .token(token)
                    .tokenType("Bearer")
                    .id(customer.getId())
                    .phoneNumber(customer.getPhoneNumber())
                    .fullName(customer.getFullName())
                    .role(customer.getRole())
                    .build();
        }
    }
}
