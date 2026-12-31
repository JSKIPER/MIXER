package com.exlay.mixer.controller;

import com.exlay.mixer.dto.PresenceResponse;
import com.exlay.mixer.dto.UserResponse;
import com.exlay.mixer.model.User;
import com.exlay.mixer.repository.UserRepository;
import com.exlay.mixer.service.PresenceService;
import com.exlay.mixer.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;
    private final PresenceService presenceService;

    @GetMapping("/me")
    public UserResponse me(Authentication authentication) {
        String email = authentication.getName();
        return userService.findByEmail(email);


    }
    @GetMapping("/search")
    public UserResponse findByTag(@RequestParam String tag){
        return userService.findByTag(tag);

    }

    @GetMapping("/{userId}/presence")
    public PresenceResponse getUserPresence(
            @PathVariable Long userId,
            Authentication authentication
    ) {
        return presenceService.getUserPresence(
                userId,
                authentication.getName()
        );
    }
}