package com.amts.backend;

import com.amts.backend.security.AuthInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;
import java.util.Objects;

@SpringBootApplication
public class AmtsBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(AmtsBackendApplication.class, args);
    }

    @Bean
    public WebMvcConfigurer webMvcConfigurer(
            AuthInterceptor authInterceptor,
            @Value("${app.cors.allowed-origins:http://localhost:3000,http://localhost:5173,http://localhost:5174}") String allowedOrigins
    ) {
        String[] origins = Objects.requireNonNull(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new));

        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(@NonNull CorsRegistry registry) {
                registry.addMapping("/**")
                        .allowedOrigins(origins)
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("Authorization", "Content-Type")
                        .allowCredentials(true);
            }

            @Override
            public void addInterceptors(@NonNull InterceptorRegistry registry) {
                registry.addInterceptor(Objects.requireNonNull(authInterceptor)).addPathPatterns("/api/**");
            }
        };
    }
}
