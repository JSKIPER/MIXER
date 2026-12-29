package com.exlay.mixer.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Iterator;
import java.util.Locale;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path uploadDir;
    private static final long MAX_PIXELS = 20_000_000;

    public FileStorageService(@Value("${file.upload-dir}") String uploadDir) {
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();

        try {
            Files.createDirectories(this.uploadDir);
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory", e);
        }
    }

    public String saveImage(Long chatId, MultipartFile file) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }


        String extension = validateImage(file);
        String filename = UUID.randomUUID() + extension;

        try {
            Path chatDirectory = uploadDir.resolve(chatId.toString());

            Files.createDirectories(chatDirectory);

            Path filePath = chatDirectory.resolve(filename);

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, filePath);
            }

            return "/api/images/" + chatId + "/" + filename;

        } catch (IOException e) {
            throw new RuntimeException("Could not save image", e);
        }
    }

    public Resource loadImage(Long chatId, String filename) {
        if (!filename.matches("[a-f0-9-]{36}\\.(jpg|png)")) {
            throw new IllegalArgumentException("Invalid filename");
        }

        Path filePath = uploadDir.resolve(chatId.toString()).resolve(filename);

        if (!Files.isRegularFile(filePath)) {
            throw new RuntimeException("Image not found");
        }

        return new FileSystemResource(filePath);
    }

    private String validateImage(MultipartFile file) {
        try (
                InputStream input = file.getInputStream();
                ImageInputStream imageInput =
                        ImageIO.createImageInputStream(input)
        ) {
            if (imageInput == null) {
                throw new IllegalArgumentException("Invalid image");
            }

            Iterator<ImageReader> readers =
                    ImageIO.getImageReaders(imageInput);

            if (!readers.hasNext()) {
                throw new IllegalArgumentException("Invalid image");
            }

            ImageReader reader = readers.next();

            try {
                reader.setInput(imageInput);

                String format = reader.getFormatName()
                        .toLowerCase(Locale.ROOT);

                String extension = switch (format) {
                    case "jpeg", "jpg" -> ".jpg";
                    case "png" -> ".png";
                    default -> throw new IllegalArgumentException(
                            "Only JPEG and PNG images are supported"
                    );
                };

                long pixels = (long) reader.getWidth(0)
                        * reader.getHeight(0);

                if (pixels > MAX_PIXELS) {
                    throw new IllegalArgumentException("Image is too large");
                }

                reader.read(0);

                return extension;

            } finally {
                reader.dispose();
            }

        } catch (IOException e) {
            throw new IllegalArgumentException("Invalid image", e);
        }
    }
}