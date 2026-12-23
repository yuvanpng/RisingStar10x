package com.risingstar10x.habit;

import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "habits")
public class Habit {

    @Id
    private UUID id;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(length = 400)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "occurrence_type", nullable = false, length = 30)
    private HabitOccurrenceType occurrenceType;

    @Column(name = "specific_days", length = 40)
    private String specificDays;

    @Column(name = "target_per_week")
    private Integer targetPerWeek;

    @Column(name = "display_order", nullable = false)
    private int displayOrder = 0;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public HabitOccurrenceType getOccurrenceType() {
        return occurrenceType;
    }

    public void setOccurrenceType(HabitOccurrenceType occurrenceType) {
        this.occurrenceType = occurrenceType;
    }

    public String getSpecificDays() {
        return specificDays;
    }

    public void setSpecificDays(String specificDays) {
        this.specificDays = specificDays;
    }

    public Integer getTargetPerWeek() {
        return targetPerWeek;
    }

    public void setTargetPerWeek(Integer targetPerWeek) {
        this.targetPerWeek = targetPerWeek;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(int displayOrder) {
        this.displayOrder = displayOrder;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(OffsetDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
