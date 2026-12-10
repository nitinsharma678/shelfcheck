package com.shelfcheck;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * ShelfCheck Hyperlocal SaaS Application Entrypoint
 * Spring Boot 3 + PostgreSQL + Spring Security + JWT
 *
 * NOTE: Strict Zero Mock Data Rule enforced. No CommandLineRunner or Data Seeders.
 * The PostgreSQL database starts 100% empty on initialization.
 */
@SpringBootApplication
public class ShelfCheckApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShelfCheckApplication.class, args);
    }
}
