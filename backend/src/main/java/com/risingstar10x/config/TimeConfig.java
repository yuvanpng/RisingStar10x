package com.risingstar10x.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

/**
 * Provides the authoritative Asia/Kolkata business Clock bean.
 */
@Configuration
public class TimeConfig {

    public static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");

    @Bean
    public Clock businessClock() {
        return Clock.system(IST_ZONE);
    }
}
