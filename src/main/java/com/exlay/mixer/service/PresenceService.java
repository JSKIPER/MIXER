package com.exlay.mixer.service;

import com.exlay.mixer.dto.PresenceResponse;
import com.exlay.mixer.model.User;
import com.exlay.mixer.repository.ChatRepository;
import com.exlay.mixer.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class PresenceService {

    private final SimpUserRegistry userRegistry;
    private final UserRepository userRepository;
    private final ChatRepository chatRepository;

    public boolean isOnline(String email) {
        return userRegistry.getUser(email) != null;
    }

    @Transactional(readOnly = true)
    public PresenceResponse getUserPresence(
            Long userId,
            String currentUserEmail
    ) {
        User currentUser = userRepository.findByEmail(currentUserEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Current user not found"
                ));

        if (currentUser.getId().equals(userId) ||
                chatRepository.findDirectChatBetween(
                        currentUser.getId(), userId
                ).isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You do not share a chat with this user"
            );
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"
                ));

        return new PresenceResponse(
                user.getId(),
                isOnline(user.getEmail())
        );
    }
}