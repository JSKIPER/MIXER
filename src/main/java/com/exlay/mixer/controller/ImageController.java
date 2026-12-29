package com.exlay.mixer.controller;

import com.exlay.mixer.service.MessageService;
import org.springframework.core.io.Resource;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;


@RestController
@RequestMapping("/api/images")
@RequiredArgsConstructor
public class ImageController {

    private final MessageService messageService;

    @GetMapping("/{chatId}/{filename}")
    public ResponseEntity<Resource> getImage(
            @PathVariable Long chatId,
            @PathVariable String filename,
            Authentication authentication
    ) {
        Resource image = messageService.getImage(
                chatId,
                filename,
                authentication.getName()
        );

        MediaType mediaType = filename.endsWith(".png")
                ? MediaType.IMAGE_PNG
                : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok()
                .contentType(mediaType)
                .body(image);
    }
}