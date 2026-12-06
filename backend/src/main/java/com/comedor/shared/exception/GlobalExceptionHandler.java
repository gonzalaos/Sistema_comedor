package com.comedor.shared.exception;

import java.util.HashMap;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidationException(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new HashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.put(error.getField(), error.getDefaultMessage());
        }
        ApiErrorResponse body = ApiErrorResponse.of(
                "VALIDATION_ERROR",
                "Por favor revisa los datos ingresados.",
                fieldErrors
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiErrorResponse> handleApiException(ApiException ex) {
        ApiErrorResponse body = ApiErrorResponse.of(
                ex.getCode(),
                ex.getMessage(),
                ex.getFieldErrors()
        );
        return ResponseEntity.status(ex.getStatus()).body(body);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiErrorResponse> handleMaxUploadSizeExceeded(MaxUploadSizeExceededException ex) {
        ApiErrorResponse body = ApiErrorResponse.of(
                "FILE_TOO_LARGE",
                "La imagen supera el tamaño máximo permitido de 5 MB."
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrityViolation(DataIntegrityViolationException ex) {
        String msg = ex.getMessage();
        if (msg != null && msg.contains("uq_dishes_establishment_lower_name")) {
            ApiErrorResponse body = ApiErrorResponse.of(
                    "DISH_NAME_ALREADY_EXISTS",
                    "Ya existe un plato con ese nombre en este establecimiento."
            );
            return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
        }
        if (msg != null && msg.contains("uk_users_staff_contact_email")) {
            ApiErrorResponse body = ApiErrorResponse.of(
                    "CONTACT_EMAIL_ALREADY_EXISTS",
                    "Ya existe un empleado registrado con ese correo personal."
            );
            return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
        }
        if (msg != null && msg.contains("uk_users_email")) {
            ApiErrorResponse body = ApiErrorResponse.of(
                    "EMAIL_ALREADY_EXISTS",
                    "Este correo electrónico ya está registrado."
            );
            return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
        }
        ApiErrorResponse body = ApiErrorResponse.of(
                "DATA_INTEGRITY_VIOLATION",
                "La operación viola una restricción de datos del sistema."
        );
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleGenericException(Exception ex) {
        ApiErrorResponse body = ApiErrorResponse.of(
                "INTERNAL_ERROR",
                "No pudimos completar la solicitud. Intenta nuevamente."
        );
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }
}
