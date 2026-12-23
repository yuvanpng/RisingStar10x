-- Coach & AP directory for customer registration dropdowns and user assignment

ALTER TABLE users ADD COLUMN coach_name VARCHAR(120);
ALTER TABLE users ADD COLUMN ap_name VARCHAR(120);

CREATE TABLE coach_ap_entries (
    id UUID PRIMARY KEY,
    entry_type VARCHAR(20) NOT NULL CHECK (entry_type IN ('COACH', 'AP')),
    name VARCHAR(120) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_coach_ap_entries_type_name UNIQUE (entry_type, name)
);

CREATE INDEX idx_coach_ap_entries_type_name
    ON coach_ap_entries (entry_type, name);
