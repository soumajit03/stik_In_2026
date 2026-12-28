package com.stikin.backend.common;

import com.stikin.backend.config.AppProperties;
import java.time.Instant;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Basic service liveness endpoint used during local development and deployment checks.
 */
@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final AppProperties appProperties;

    public HealthController(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<HealthStatus>> health() {
        HealthStatus payload = new HealthStatus(
                "UP",
                appProperties.name(),
                appProperties.version(),
                appProperties.environment(),
                Instant.now()
        );
        return ResponseEntity.ok(ApiResponse.ok(payload, "Service is running"));
    }

    public record HealthStatus(
            String status,
            String service,
            String version,
            String environment,
            Instant timestamp
    ) {}
}
