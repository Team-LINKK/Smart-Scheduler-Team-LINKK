package com.teamlinkk.scheduler.exception;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.fasterxml.jackson.databind.exc.InvalidFormatException;
import com.fasterxml.jackson.databind.exc.InvalidTypeIdException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, Object> handleHttpMessageNotReadable(HttpMessageNotReadableException ex) {
        Throwable root = ex.getMostSpecificCause();

        if (root instanceof InvalidTypeIdException typeError) {
            return Map.of(
                    "action", "REJECT",
                    "message", "Unsupported event type. Use one of: PERSONAL, ONE_ON_ONE, GROUP.",
                    "error", typeError.getOriginalMessage()
            );
        }

        if (root instanceof InvalidFormatException formatError) {
            return Map.of(
                    "action", "REJECT",
                    "message", "Invalid request format for one or more fields.",
                    "error", formatError.getOriginalMessage()
            );
        }

        return Map.of(
                "action", "REJECT",
                "message", "Invalid request payload.",
                "error", root != null ? root.getMessage() : ex.getMessage()
        );
    }
}
