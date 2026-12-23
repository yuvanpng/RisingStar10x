-- Phase 4: Categories and Static Content Modules (with future video compatibility)

CREATE TABLE categories (
    id UUID PRIMARY KEY,
    slug VARCHAR(60) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    module_type VARCHAR(30) NOT NULL,
    thumbnail_url TEXT NOT NULL,
    accent_color VARCHAR(20) NOT NULL,
    display_order INT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_categories_order ON categories (is_active, display_order);

CREATE TABLE content_items (
    id UUID PRIMARY KEY,
    category_id UUID NOT NULL REFERENCES categories (id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    short_description TEXT NOT NULL,
    detailed_description TEXT NOT NULL,
    educational_text TEXT NOT NULL,
    media_type VARCHAR(30) NOT NULL DEFAULT 'IMAGE_PLACEHOLDER',
    thumbnail_url TEXT NOT NULL,
    video_url TEXT,
    supporting_resources TEXT,
    display_order INT NOT NULL DEFAULT 1,
    publication_status VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_content_category_status_order ON content_items (category_id, publication_status, display_order);

-- Seed all 9 platform categories
INSERT INTO categories (id, slug, name, description, module_type, thumbnail_url, accent_color, display_order, is_active, created_at, updated_at) VALUES
('22222222-2222-2222-2222-222222222201', 'body-anatomy', 'Body Anatomy', 'Explore muscular, skeletal, and vital body systems.', 'STATIC', 'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=800&q=80', 'sky', 1, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222202', 'yoga', 'Yoga', 'Daily weekday Yoga sessions with previous-day grace.', 'YOGA', 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80', 'lime', 2, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222203', 'exercise', 'Exercise', 'Strength, mobility, and functional fitness routines.', 'STATIC', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80', 'peach', 3, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222204', 'wellness', 'Wellness', 'Mindfulness, sleep hygiene, and stress recovery.', 'STATIC', 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80', 'lime', 4, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222205', 'products', 'Products', 'Curated wellness essentials and nutrition guides.', 'STATIC', 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=800&q=80', 'peach', 5, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222206', 'blue-zone', 'Blue Zone', 'Longevity habits from the world''s healthiest communities.', 'STATIC', 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=800&q=80', 'sky', 6, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222207', 'life-mastery', 'Life Mastery', 'Sequential personal growth and mindset sessions.', 'MASTERY', 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80', 'lime', 7, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222208', 'money-mastery', 'Money Mastery', 'Structured financial clarity and wealth habits.', 'MASTERY', 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=800&q=80', 'peach', 8, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('22222222-2222-2222-2222-222222222209', 'health-mastery', 'Health Mastery', 'Step-by-step vitality, nutrition, and energy mastery.', 'MASTERY', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=800&q=80', 'sky', 9, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Seed initial educational placeholder content for the 5 static categories
INSERT INTO content_items (id, category_id, title, short_description, detailed_description, educational_text, media_type, thumbnail_url, display_order, publication_status, created_at, updated_at) VALUES
('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'Skeletal Alignment & Posture', 'How spinal alignment supports daily energy and joint longevity.', 'A foundational guide to understanding cervical, thoracic, and lumbar curves and how posture affects breathing and nervous system balance.', 'Your spine acts as the central pillar of movement. Maintaining neutral alignment reduces unnecessary muscular tension, improves diaphragmatic breathing capacity, and protects intervertebral discs during daily sitting and standing.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=900&q=80', 1, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', 'Core & Fascia Mechanics', 'Understanding deep stabilizing muscles and connective tissue.', 'Explore how the transverse abdominis, pelvic floor, and myofascial chains coordinate stability across every movement.', 'True core strength goes beyond surface abdominal muscles. Deep stabilizers engage milliseconds before limb movement, creating a supportive cylinder around your spine while hydrated fascia glides smoothly.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80', 2, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222203', 'Joint Mobility Warm-Up', '10-minute full-body mobility sequence for stiff mornings.', 'Prepare shoulders, hips, and ankles for pain-free movement with controlled articular rotations.', 'Start from the neck and work down to the ankles. Spend 30 seconds per joint moving slowly through your comfortable range of motion while breathing steadily through your nose.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80', 1, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222203', 'Functional Strength Foundations', 'Build resilient everyday strength with bodyweight patterns.', 'Master the five primal movement patterns: squat, hinge, push, pull, and carry.', 'Consistent functional training two to three times per week preserves lean muscle mass, improves bone density, and boosts metabolic insulin sensitivity.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80', 2, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

('33333333-3333-3333-3333-333333333305', '22222222-2222-2222-2222-222222222204', 'Restorative Sleep Architecture', 'Design an evening wind-down ritual for deep REM recovery.', 'Learn how light exposure, room temperature, and evening breathwork regulate your circadian rhythm.', 'Dim bright overhead screens 60 minutes before bed, keep your bedroom cool, and practice 4-7-8 nasal breathing to shift your nervous system into parasympathetic rest.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=900&q=80', 1, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('33333333-3333-3333-3333-333333333306', '22222222-2222-2222-2222-222222222204', 'Mindful Stress Reset', 'Practical 5-minute breathwork to calm cortisol spikes.', 'Use physiological sighs and box breathing to restore mental clarity during busy workdays.', 'Two quick inhales through the nose followed by a long, slow exhale through the mouth rapidly offloads carbon dioxide and signals safety to the autonomic nervous system.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=900&q=80', 2, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

('33333333-3333-3333-3333-333333333307', '22222222-2222-2222-2222-222222222205', 'Daily Hydration & Electrolytes', 'Essential mineral balance for energy and mental focus.', 'Understand how sodium, potassium, and magnesium work together to support cellular hydration.', 'Plain water alone is not always enough after intense exercise or warm weather. Balancing trace minerals supports nerve signaling, muscle recovery, and steady afternoon focus.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=900&q=80', 1, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('33333333-3333-3333-3333-333333333308', '22222222-2222-2222-2222-222222222205', 'Clean Plant & Micronutrient Essentials', 'How to evaluate daily wellness supplements and whole-food blends.', 'A clear checklist for reading ingredient labels, bioavailability, and third-party purity standards.', 'Prioritize whole-food foundations first, then use targeted, transparently sourced essentials to bridge seasonal or dietary gaps.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80', 2, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

('33333333-3333-3333-3333-333333333309', '22222222-2222-2222-2222-222222222206', 'The 80% Rule (Hara Hachi Bu)', 'Longevity eating habits from Okinawa and Sardinia.', 'Discover how mindful portioning and plant-forward meals support metabolic health across decades.', 'Eating slowly until 80% satisfied gives satiety hormones time to register, reducing digestive load and supporting healthy cellular aging.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=900&q=80', 1, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('33333333-3333-3333-3333-333333333310', '22222222-2222-2222-2222-222222222206', 'Natural Movement & Community', 'Why daily walking and social connection extend healthspan.', 'Blue Zone centenarians rarely rely on extreme workouts—they weave natural movement and purpose into every day.', 'Gardening, walking after meals, and nurturing close friendships lower chronic inflammation and add vibrant years to life.', 'IMAGE_PLACEHOLDER', 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80', 2, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
