package com.risingstar10x.common.dto;

import java.time.OffsetDateTime;
import java.util.Map;

/**
 * Standardized JSON error payload returned by GlobalExceptionHandler.
 */
public record ErrorResponse(
        OffsetDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors
) {
}
