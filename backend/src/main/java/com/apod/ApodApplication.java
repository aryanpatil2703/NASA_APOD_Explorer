package com.apod;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class ApodApplication {
    public static void main(String[] args) {
        SpringApplication.run(ApodApplication.class, args);
    }
}
