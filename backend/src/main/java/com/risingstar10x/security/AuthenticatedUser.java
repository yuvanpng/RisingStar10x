package com.risingstar10x.security;

import java.util.List;
import java.util.UUID;

/**
 * Authenticated principal stored in SecurityContext after JWT validation.
 */
public record AuthenticatedUser(
        UUID userId,
        String email,
        List<String> roles
) {
}
