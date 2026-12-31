package com.exlay.mixer.dto;

import java.time.LocalDateTime;

public record PresenceResponse(
        Long userId,
        boolean online
) {}