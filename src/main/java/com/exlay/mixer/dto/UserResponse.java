package com.exlay.mixer.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class UserResponse {
    private Long id;
    private String username;
    private String tag;
    private String email;
    private String profilePhotoId;
}