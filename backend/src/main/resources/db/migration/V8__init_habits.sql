-- Habit Tracker: global admin-managed habits & per-user daily completion logs

CREATE TABLE habits (
    id UUID PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    description VARCHAR(400),
    occurrence_type VARCHAR(30) NOT NULL CHECK (occurrence_type IN ('SPECIFIC_DAYS', 'TIMES_PER_WEEK')),
    specific_days VARCHAR(40),
    target_per_week INT,
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE habit_logs (
    id UUID PRIMARY KEY,
    habit_id UUID NOT NULL REFERENCES habits (id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    log_date DATE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_habit_user_date UNIQUE (habit_id, user_id, log_date)
);

CREATE INDEX idx_habit_logs_user_date ON habit_logs (user_id, log_date DESC);
CREATE INDEX idx_habit_logs_habit_user_date ON habit_logs (habit_id, user_id, log_date DESC);

-- Starter habits (admin can edit or delete these anytime)
INSERT INTO habits (id, title, description, occurrence_type, specific_days, target_per_week, display_order, is_active, created_at, updated_at) VALUES
('55555555-5555-5555-5555-555555555501', 'Hydrate 3L Water', 'Steady hydration from morning to evening', 'SPECIFIC_DAYS', '1,2,3,4,5,6,7', NULL, 1, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('55555555-5555-5555-5555-555555555502', '20-Min Mindful Walk', 'Brisk outdoor walk without phone distractions', 'TIMES_PER_WEEK', NULL, 4, 2, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('55555555-5555-5555-5555-555555555503', '10-Min Evening Gratitude', 'Reflect on three wins before sleep', 'SPECIFIC_DAYS', '1,3,5', NULL, 3, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
