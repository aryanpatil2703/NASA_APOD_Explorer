package com.apod.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.client.RestClientException;

import java.util.HashMap;
import java.util.Map;

@ControllerAdvice
public class RestExceptionHandler {

    @ExceptionHandler(RestClientException.class)
    public ResponseEntity<Map<String, String>> handleRestClient(RestClientException ex) {
        Map<String, String> body = new HashMap<>();
        body.put("error", "Upstream NASA API error");
        body.put("message", ex.getMessage());

        HttpHeaders headers = new HttpHeaders();
        try {
            java.lang.reflect.Method m = ex.getClass().getMethod("getHeaders");
            Object maybeHeaders = m.invoke(ex);
            if (maybeHeaders instanceof HttpHeaders) {
                String ra = ((HttpHeaders) maybeHeaders).getFirst("Retry-After");
                if (ra != null) {
                    headers.add("Retry-After", ra);
                }
            }
        } catch (Exception ignored) {
            // ignore - not all RestClientException implementations expose headers
        }

        return ResponseEntity.status(HttpStatus.BAD_GATEWAY).headers(headers).body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleGeneric(Exception ex) {
        Map<String, String> body = new HashMap<>();
        body.put("error", "Internal server error");
        body.put("message", ex.getMessage());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }
}
