package com.comedor.shared.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiErrorResponse(
        String code,
        String message,
        Map<String, String> fieldErrors,
        Instant timestamp) {

    public ApiErrorResponse(String code, String message) {
        this(code, message, null, Instant.now());
    }

    public ApiErrorResponse(String code, String message, Map<String, String> fieldErrors) {
        this(code, message, fieldErrors, Instant.now());
    }

    public static ApiErrorResponse of(String code, String message) {
        return new ApiErrorResponse(code, message, null, Instant.now());
    }

    public static ApiErrorResponse of(String code, String message, Map<String, String> fieldErrors) {
        return new ApiErrorResponse(code, message, fieldErrors, Instant.now());
    }
}
