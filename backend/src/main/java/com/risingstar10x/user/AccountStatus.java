package com.risingstar10x.user;

/**
 * Lifecycle statuses for user accounts.
 */
public enum AccountStatus {
    PENDING_VERIFICATION,
    PENDING_APPROVAL,
    ACTIVE,
    EXPIRED,
    REACTIVATION_PENDING,
    DEACTIVATED,
    REJECTED
}
