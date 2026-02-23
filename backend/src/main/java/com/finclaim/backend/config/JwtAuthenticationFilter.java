package com.finclaim.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Autowired
    private JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        // 1. Get the Authorization header
        final String authHeader = request.getHeader("Authorization");
        final String jwt;
        final String username;

        // 2. If there is no token (or it doesn't start with "Bearer "), skip to the next filter
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        // 3. Extract the token (remove the "Bearer " prefix)
        jwt = authHeader.substring(7);


        System.out.println("DEBUG - Extracted JWT Token: " + jwt);


        try {
            username = jwtUtil.extractUsername(jwt);

            // 4. If we found a username and the user isn't already logged in to this request cycle
            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {

                // 5. Validate the token
                if (jwtUtil.isTokenValid(jwt, username)) {

                    // 6. Extract the role from the token (so Spring knows if they are an ADMIN/MANAGER)
                    String role = jwtUtil.extractClaims(jwt).get("role", String.class);

                    // 7. Create the Authentication object and lock it into the Security Context
                    UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                            username,
                            null,
                            Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + role))
                    );

                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }
        } catch (Exception e) {
            // If the token is expired or tampered with, just let it fail gracefully
            System.out.println("Invalid JWT Token: " + e.getMessage());
        }

        // 8. Continue the request chain
        filterChain.doFilter(request, response);
    }
}

