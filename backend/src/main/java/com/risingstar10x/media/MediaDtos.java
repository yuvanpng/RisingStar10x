package com.risingstar10x.media;

import java.util.UUID;

public final class MediaDtos {

    private MediaDtos() {}

    public record UploadedImageResponse(
            UUID id,
            String url,
            String originalFilename,
            String contentType,
            long sizeBytes
    ) {}
}
