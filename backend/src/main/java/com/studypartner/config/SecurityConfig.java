
package com.studypartner.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.studypartner.security.ActivityDeviceAuthenticationFilter;
import com.studypartner.security.JwtAuthenticationFilter;
import com.studypartner.service.ActivityDeviceTokenService;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final ActivityDeviceTokenService deviceTokenService;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            ActivityDeviceTokenService deviceTokenService) {

        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.deviceTokenService = deviceTokenService;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:5173")
        );

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "DELETE", "OPTIONS")
        );

        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type")
        );

        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/api/**", configuration);

        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        ActivityDeviceAuthenticationFilter deviceFilter =
                new ActivityDeviceAuthenticationFilter(
                        deviceTokenService
                );

        http
            .cors(cors ->
                cors.configurationSource(corsConfigurationSource())
            )
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session ->
                session.sessionCreationPolicy(
                        SessionCreationPolicy.STATELESS
                )
            )
            .authorizeHttpRequests(auth -> auth

                .requestMatchers(
                        "/api/auth/register",
                        "/api/auth/login"
                ).permitAll()

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/activity-devices/pair"
                ).permitAll()

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/activity-logs/device"
                ).hasRole("DEVICE")

                .requestMatchers(
                        HttpMethod.GET,
                        "/api/activity-devices/subjects"
                ).hasRole("DEVICE")

                .anyRequest().authenticated()
            )
            .addFilterBefore(
                    jwtAuthenticationFilter,
                    UsernamePasswordAuthenticationFilter.class
            )
            .addFilterAfter(
                    deviceFilter,
                    JwtAuthenticationFilter.class
            );

        return http.build();
    }
}
