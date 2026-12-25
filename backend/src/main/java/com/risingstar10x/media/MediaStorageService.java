package com.risingstar10x.media;

import com.risingstar10x.audit.AuditService;
import com.risingstar10x.common.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import static com.risingstar10x.media.MediaDtos.UploadedImageResponse;

/**
 * Validates and persists uploaded placeholder/thumbnail images in PostgreSQL.
 */
@Service
public class MediaStorageService {

    static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final Map<String, String> ALLOWED_CONTENT_TYPES = Map.of(
            "image/jpeg", "image/jpeg",
            "image/jpg", "image/jpeg",
            "image/png", "image/png",
            "image/webp", "image/webp",
            "image/gif", "image/gif"
    );

    private final UploadedImageRepository repository;
    private final AuditService auditService;
    private final Clock clock;

    public MediaStorageService(
            UploadedImageRepository repository,
            AuditService auditService,
            Clock clock
    ) {
        this.repository = repository;
        this.auditService = auditService;
        this.clock = clock;
    }

    @Transactional
    public UploadedImageResponse storeImage(UUID adminId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "IMAGE_REQUIRED", "Please select an image file to upload.");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "IMAGE_TOO_LARGE", "Image size cannot exceed 5 MB.");
        }

        String rawType = file.getContentType() == null ? "" : file.getContentType().trim().toLowerCase(Locale.ROOT);
        String normalizedType = ALLOWED_CONTENT_TYPES.get(rawType);
        if (normalizedType == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "UNSUPPORTED_IMAGE_TYPE",
                    "Only JPEG, PNG, WebP, and GIF images are supported."
            );
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "IMAGE_READ_FAILED", "Unable to read the uploaded image.");
        }

        if (bytes.length == 0 || !matchesImageSignature(normalizedType, bytes)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_IMAGE_FILE",
                    "The uploaded file does not match a valid JPEG, PNG, WebP, or GIF image."
            );
        }

        String safeFilename = sanitizeFilename(file.getOriginalFilename());
        UUID imageId = UUID.randomUUID();

        UploadedImage entity = new UploadedImage();
        entity.setId(imageId);
        entity.setOriginalFilename(safeFilename);
        entity.setContentType(normalizedType);
        entity.setSizeBytes(bytes.length);
        entity.setData(bytes);
        entity.setUploadedBy(adminId);
        entity.setCreatedAt(OffsetDateTime.now(clock));

        UploadedImage saved = repository.save(entity);
        auditService.record(
                adminId,
                "IMAGE_UPLOADED",
                "UPLOADED_IMAGE",
                saved.getId(),
                "Uploaded image " + safeFilename + " (" + normalizedType + ", " + bytes.length + " bytes)"
        );

        return new UploadedImageResponse(
                saved.getId(),
                "/api/media/images/" + saved.getId(),
                saved.getOriginalFilename(),
                saved.getContentType(),
                saved.getSizeBytes()
        );
    }

    @Transactional(readOnly = true)
    public UploadedImage getImage(UUID imageId) {
        return repository.findById(imageId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "IMAGE_NOT_FOUND", "Image not found."));
    }

    private static String sanitizeFilename(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return "image";
        }
        String base = originalFilename.replace('\\', '/');
        int idx = base.lastIndexOf('/');
        String leaf = (idx >= 0 ? base.substring(idx + 1) : base).trim();
        if (leaf.isEmpty()) {
            return "image";
        }
        return leaf.length() > 255 ? leaf.substring(0, 255) : leaf;
    }

    private static boolean matchesImageSignature(String normalizedType, byte[] bytes) {
        return switch (normalizedType) {
            case "image/jpeg" -> bytes.length >= 3
                    && (bytes[0] & 0xFF) == 0xFF
                    && (bytes[1] & 0xFF) == 0xD8
                    && (bytes[2] & 0xFF) == 0xFF;
            case "image/png" -> bytes.length >= 8
                    && (bytes[0] & 0xFF) == 0x89
                    && bytes[1] == 0x50
                    && bytes[2] == 0x4E
                    && bytes[3] == 0x47
                    && bytes[4] == 0x0D
                    && bytes[5] == 0x0A
                    && bytes[6] == 0x1A
                    && bytes[7] == 0x0A;
            case "image/gif" -> bytes.length >= 6
                    && bytes[0] == 'G'
                    && bytes[1] == 'I'
                    && bytes[2] == 'F'
                    && bytes[3] == '8'
                    && (bytes[4] == '7' || bytes[4] == '9')
                    && bytes[5] == 'a';
            case "image/webp" -> bytes.length >= 12
                    && bytes[0] == 'R'
                    && bytes[1] == 'I'
                    && bytes[2] == 'F'
                    && bytes[3] == 'F'
                    && bytes[8] == 'W'
                    && bytes[9] == 'E'
                    && bytes[10] == 'B'
                    && bytes[11] == 'P';
            default -> false;
        };
    }
}
