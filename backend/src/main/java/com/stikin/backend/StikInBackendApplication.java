package com.stikin.backend;

import com.stikin.backend.config.AppProperties;
import com.stikin.backend.config.SecurityProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({AppProperties.class, SecurityProperties.class})
public class StikInBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(StikInBackendApplication.class, args);
    }
}
