package com.risingstar10x.yoga;

import com.risingstar10x.content.MediaType;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "yoga_schedules")
public class YogaSchedule {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true)
    private short weekday;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "educational_text", nullable = false, columnDefinition = "TEXT")
    private String educationalText;

    @Enumerated(EnumType.STRING)
    @Column(name = "media_type", nullable = false, length = 30)
    private MediaType mediaType;

    @Column(name = "thumbnail_url", nullable = false, columnDefinition = "TEXT")
    private String thumbnailUrl;

    @Column(name = "video_url", columnDefinition = "TEXT")
    private String videoUrl;

    @Column(name = "is_active", nullable = false)
    private boolean isActive;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public YogaSchedule() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public short getWeekday() { return weekday; }
    public void setWeekday(short weekday) { this.weekday = weekday; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getEducationalText() { return educationalText; }
    public void setEducationalText(String educationalText) { this.educationalText = educationalText; }
    public MediaType getMediaType() { return mediaType; }
    public void setMediaType(MediaType mediaType) { this.mediaType = mediaType; }
    public String getThumbnailUrl() { return thumbnailUrl; }
    public void setThumbnailUrl(String thumbnailUrl) { this.thumbnailUrl = thumbnailUrl; }
    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}
