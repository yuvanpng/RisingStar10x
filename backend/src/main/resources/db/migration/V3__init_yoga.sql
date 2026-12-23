-- Phase 5: Yoga Module (7 fixed weekday assignments + date-based completion logs)

CREATE TABLE yoga_schedules (
    id UUID PRIMARY KEY,
    weekday SMALLINT NOT NULL UNIQUE CHECK (weekday BETWEEN 1 AND 7),
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    educational_text TEXT NOT NULL,
    media_type VARCHAR(30) NOT NULL DEFAULT 'IMAGE_PLACEHOLDER',
    thumbnail_url TEXT NOT NULL,
    video_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE yoga_logs (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    session_date DATE NOT NULL,
    schedule_id UUID NOT NULL REFERENCES yoga_schedules (id),
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    completed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_yoga_user_date UNIQUE (user_id, session_date)
);

CREATE INDEX idx_yoga_logs_user_date ON yoga_logs (user_id, session_date DESC);

-- Seed Monday (1) through Sunday (7) Yoga assignments
INSERT INTO yoga_schedules (id, weekday, title, description, educational_text, media_type, thumbnail_url, is_active, updated_at) VALUES
('44444444-4444-4444-4444-444444444401', 1, 'Monday Yoga — Energizing Sun Salutations', 'Awaken your spine and build steady morning momentum.', 'Begin with 5 slow rounds of Surya Namaskar, syncing each movement to a calm nasal inhale or exhale.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=900&q=80', TRUE, CURRENT_TIMESTAMP),
('44444444-4444-4444-4444-444444444402', 2, 'Tuesday Yoga — Core & Balance Flow', 'Strengthen deep stabilizers with standing balance postures.', 'Hold Tree Pose and Warrior III for 5 steady breaths per side, keeping your gaze fixed on a calm focal point.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=900&q=80', TRUE, CURRENT_TIMESTAMP),
('44444444-4444-4444-4444-444444444403', 3, 'Wednesday Yoga — Midweek Hip & Spine Release', 'Undo desk stiffness with gentle twists and hip openers.', 'Move mindfully between Cat-Cow, Low Lunge, and Supine Twist to restore pelvic and thoracic mobility.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1575052814086-f385e2e2ad1b?auto=format&fit=crop&w=900&q=80', TRUE, CURRENT_TIMESTAMP),
('44444444-4444-4444-4444-444444444404', 4, 'Thursday Yoga — Strength & Breath Endurance', 'Build heat and focus through sustained Warrior sequences.', 'Maintain even Ujjayi breathing across Warrior I, Warrior II, and Side Angle holds.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80', TRUE, CURRENT_TIMESTAMP),
('44444444-4444-4444-4444-444444444405', 5, 'Friday Yoga — Shoulder & Neck Decompression', 'Release upper-body tension accumulated during the week.', 'Practice Eagle Arms, Puppy Pose, and gentle neck rolls while lengthening every exhale.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1552196563-55cd4e45efb3?auto=format&fit=crop&w=900&q=80', TRUE, CURRENT_TIMESTAMP),
('44444444-4444-4444-4444-444444444406', 6, 'Saturday Yoga — Deep Flexibility & Stretch', 'Lengthen hamstrings, calves, and lower back safely.', 'Use a strap or bend your knees generously in Seated Forward Fold—prioritize spinal length over depth.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1510894347713-fc3ed6fdf539?auto=format&fit=crop&w=900&q=80', TRUE, CURRENT_TIMESTAMP),
('44444444-4444-4444-4444-444444444407', 7, 'Sunday Yoga — Restorative & Pranayama', 'Calm the nervous system and prepare for the week ahead.', 'Spend 10 minutes in Legs-Up-the-Wall followed by 5 minutes of alternate nostril breathing (Nadi Shodhana).', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=900&q=80', TRUE, CURRENT_TIMESTAMP);
