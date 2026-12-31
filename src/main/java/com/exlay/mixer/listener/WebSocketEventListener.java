package com.exlay.mixer.listener;

import com.exlay.mixer.dto.PresenceResponse;
import com.exlay.mixer.model.User;
import com.exlay.mixer.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.user.SimpUser;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

@Component
@RequiredArgsConstructor
public class WebSocketEventListener {

    private final UserRepository userRepository;
    private final SimpUserRegistry userRegistry;
    private final SimpMessagingTemplate messagingTemplate;

    @EventListener
    @Order(1)
    public void handleConnect(SessionConnectedEvent event) {
        if (event.getUser() == null) return;

        String email = event.getUser().getName();

        SimpUser user = userRegistry.getUser(email);

        if (user == null || user.getSessions().size() != 1) return;

        sendPresence(email, true);
    }

    @EventListener
    @Order(1)
    public void handleDisconnect(SessionDisconnectEvent event) {
        if (event.getUser() == null) return;

        String email = event.getUser().getName();

        if (userRegistry.getUser(email) != null) return;

        sendPresence(email, false);
    }

    private void sendPresence(String email, boolean online) {
        User user = userRepository.findByEmail(email)
                .orElse(null);

        if (user == null) return;

        PresenceResponse response = new PresenceResponse(
                user.getId(),
                online
        );

        messagingTemplate.convertAndSend(
                "/topic/presence/" + user.getId(),
                response
        );
    }
}