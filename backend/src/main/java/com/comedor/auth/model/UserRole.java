package com.comedor.auth.model;

public enum UserRole {
    DINER,
    CHEF,
    COUNTER_MANAGER,
    ADMIN;

    public String getAuthority() {
        return "ROLE_" + name();
    }
}
