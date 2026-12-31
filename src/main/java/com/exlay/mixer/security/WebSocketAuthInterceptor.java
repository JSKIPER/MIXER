package com.exlay.mixer.security;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import com.exlay.mixer.service.PresenceService;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.web.server.ResponseStatusException;

@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final JwtUtil jwtUtil;
    private final CustomUserDetailsService userDetailsService;
    private final ObjectProvider<PresenceService> presenceServiceProvider;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authHeader = accessor.getFirstNativeHeader(HttpHeaders.AUTHORIZATION);

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new AccessDeniedException("Missing JWT token");
            }

            try {
                String token = authHeader.substring(7);
                Long userId = jwtUtil.extractUserId(token);

                if (!jwtUtil.validateToken(token, userId)) {
                    throw new AccessDeniedException("Invalid JWT token");
                }

                UserDetails userDetails = userDetailsService.loadUserById(userId);

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                userDetails.getAuthorities()
                        );

                accessor.setUser(authentication);

            } catch (Exception exception) {
                throw new AccessDeniedException("Invalid or expired JWT token");
            }
        }
        if (accessor != null &&
                StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {

            String destination = accessor.getDestination();

            if (accessor.getUser() == null || destination == null) {
                throw new AccessDeniedException("Unauthorized subscription");
            }

            if (destination.matches("/topic/presence/[1-9][0-9]*")) {
                try {
                    Long userId = Long.parseLong(
                            destination.substring("/topic/presence/".length())
                    );

                    String email = accessor.getUser().getName();

                    presenceServiceProvider.getObject()
                            .getUserPresence(userId, email);

                } catch (ResponseStatusException | NumberFormatException e) {
                    throw new AccessDeniedException("Access denied");
                }

            } else if (!destination.equals("/user/queue/messages")) {
                throw new AccessDeniedException("Unknown subscription");
            }
        }

        if (accessor != null &&
                StompCommand.SEND.equals(accessor.getCommand())) {
            throw new AccessDeniedException("Client publishing is disabled");
        }

        return message;
    }
}