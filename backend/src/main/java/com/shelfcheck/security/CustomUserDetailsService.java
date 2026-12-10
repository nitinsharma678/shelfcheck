package com.shelfcheck.security;

import com.shelfcheck.entity.Customer;
import com.shelfcheck.entity.Vendor;
import com.shelfcheck.repository.CustomerRepository;
import com.shelfcheck.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final VendorRepository vendorRepository;
    private final CustomerRepository customerRepository;

    @Override
    public UserDetails loadUserByUsername(String phoneNumber) throws UsernameNotFoundException {
        // Authenticate Vendor by phoneNumber
        Optional<Vendor> vendorOpt = vendorRepository.findByPhoneNumber(phoneNumber);
        if (vendorOpt.isPresent()) {
            Vendor vendor = vendorOpt.get();
            return new User(
                    vendor.getPhoneNumber(),
                    vendor.getPassword(),
                    Collections.singletonList(new SimpleGrantedAuthority(vendor.getRole().name()))
            );
        }

        // Authenticate Customer by phoneNumber
        Optional<Customer> customerOpt = customerRepository.findByPhoneNumber(phoneNumber);
        if (customerOpt.isPresent()) {
            Customer customer = customerOpt.get();
            return new User(
                    customer.getPhoneNumber(),
                    customer.getPassword(),
                    Collections.singletonList(new SimpleGrantedAuthority(customer.getRole().name()))
            );
        }

        throw new UsernameNotFoundException("User not found with phone number: " + phoneNumber);
    }
}
