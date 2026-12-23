package com.risingstar10x;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class RisingStar10xApplication {

    public static void main(String[] args) {
        SpringApplication.run(RisingStar10xApplication.class, args);
    }
}
