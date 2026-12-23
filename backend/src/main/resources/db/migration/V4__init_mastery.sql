-- Phase 6: Mastery Modules (Life Mastery, Money Mastery, Health Mastery)

CREATE TABLE mastery_courses (
    id UUID PRIMARY KEY,
    category_id UUID NOT NULL REFERENCES categories (id),
    slug VARCHAR(60) NOT NULL UNIQUE,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    thumbnail_url TEXT NOT NULL,
    publication_status VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
    display_order INT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE mastery_sessions (
    id UUID PRIMARY KEY,
    course_id UUID NOT NULL REFERENCES mastery_courses (id) ON DELETE CASCADE,
    session_number INT NOT NULL,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    educational_text TEXT NOT NULL,
    media_type VARCHAR(30) NOT NULL DEFAULT 'IMAGE_PLACEHOLDER',
    thumbnail_url TEXT NOT NULL,
    video_url TEXT,
    display_order INT NOT NULL,
    publication_status VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_mastery_course_session_num UNIQUE (course_id, session_number)
);

CREATE INDEX idx_mastery_sessions_order ON mastery_sessions (course_id, publication_status, display_order);

CREATE TABLE mastery_progress (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES mastery_courses (id) ON DELETE CASCADE,
    session_id UUID NOT NULL REFERENCES mastery_sessions (id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    completed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_mastery_user_session UNIQUE (user_id, session_id)
);

CREATE INDEX idx_mastery_progress_user_course ON mastery_progress (user_id, course_id);

-- Seed 3 Mastery Courses
INSERT INTO mastery_courses (id, category_id, slug, title, description, thumbnail_url, publication_status, display_order, created_at, updated_at) VALUES
('55555555-5555-5555-5555-555555555501', '22222222-2222-2222-2222-222222222207', 'life-mastery', 'Life Mastery', 'Sequential personal growth, clarity, and intentional living sessions.', 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=900&q=80', 'PUBLISHED', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('55555555-5555-5555-5555-555555555502', '22222222-2222-2222-2222-222222222208', 'money-mastery', 'Money Mastery', 'Structured financial clarity, cashflow habits, and long-term wealth.', 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=900&q=80', 'PUBLISHED', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('55555555-5555-5555-5555-555555555503', '22222222-2222-2222-2222-222222222209', 'health-mastery', 'Health Mastery', 'Step-by-step vitality, nutrition, and sustainable energy mastery.', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80', 'PUBLISHED', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Seed Ordered Sessions (3 per course)
INSERT INTO mastery_sessions (id, course_id, session_number, title, description, educational_text, media_type, thumbnail_url, display_order, publication_status, created_at, updated_at) VALUES
('66666666-6666-6666-6666-666666666101', '55555555-5555-5555-5555-555555555501', 1, 'Session 1: Foundations of Intentional Living', 'Clarify your core values and daily non-negotiables.', 'Write down three values that guide your best decisions. Align your morning 30 minutes with those values before checking notifications.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=900&q=80', 1, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('66666666-6666-6666-6666-666666666102', '55555555-5555-5555-5555-555555555501', 2, 'Session 2: Habit Architecture & Focus', 'Design friction-free systems for consistent daily action.', 'Anchor every new habit to an existing daily cue, keep the first step under two minutes, and track streaks without self-judgment.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=900&q=80', 2, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('66666666-6666-6666-6666-666666666103', '55555555-5555-5555-5555-555555555501', 3, 'Session 3: Emotional Resilience & Reflection', 'Build calm perspective under pressure.', 'Practice a 5-minute evening review: note one win, one lesson, and one priority for tomorrow.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=900&q=80', 3, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

('66666666-6666-6666-6666-666666666201', '55555555-5555-5555-5555-555555555502', 1, 'Session 1: Cashflow Clarity & Awareness', 'Map income, fixed essentials, and mindful spending.', 'Track every outflow for 14 days without guilt—clarity alone reveals 15–20% of effortless savings.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=900&q=80', 1, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('66666666-6666-6666-6666-666666666202', '55555555-5555-5555-5555-555555555502', 2, 'Session 2: Emergency Buffer & Protection', 'Build a calm 3–6 month safety net.', 'Automate a fixed transfer on payday into a separate high-liquidity reserve before discretionary spending.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80', 2, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('66666666-6666-6666-6666-666666666203', '55555555-5555-5555-5555-555555555502', 3, 'Session 3: Long-Term Compounding Habits', 'Align consistent investing with life goals.', 'Time in the market and low-cost diversification outperform short-term speculation.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80', 3, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

('66666666-6666-6666-6666-666666666301', '55555555-5555-5555-5555-555555555503', 1, 'Session 1: Metabolic Energy & Hydration', 'Stabilize daily blood sugar and cellular hydration.', 'Begin your day with 500ml water and protein-rich whole foods to prevent mid-morning energy crashes.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80', 1, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('66666666-6666-6666-6666-666666666302', '55555555-5555-5555-5555-555555555503', 2, 'Session 2: Movement & Recovery Balance', 'Combine strength, mobility, and restorative sleep.', 'Alternate higher-intensity training days with active recovery walks and mobility work.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80', 2, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('66666666-6666-6666-6666-666666666303', '55555555-5555-5555-5555-555555555503', 3, 'Session 3: Sustainable Longevity Blueprint', 'Integrate nutrition, breathwork, and community.', 'Longevity is built on repeatable 80/20 habits you can enjoy every week for decades.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=900&q=80', 3, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
