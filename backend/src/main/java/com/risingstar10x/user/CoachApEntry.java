package com.risingstar10x.user;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "coach_ap_entries")
public class CoachApEntry {

    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "entry_type", nullable = false, length = 20)
    private CoachApType entryType;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    public CoachApEntry() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public CoachApType getEntryType() { return entryType; }
    public void setEntryType(CoachApType entryType) { this.entryType = entryType; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}
