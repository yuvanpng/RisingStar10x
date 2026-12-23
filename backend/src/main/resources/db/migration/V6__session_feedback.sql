-- Session Feedback (Rating 1-5 and feedback text after Yoga and Mastery sessions)

CREATE TABLE session_feedbacks (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    session_type VARCHAR(20) NOT NULL CHECK (session_type IN ('YOGA', 'MASTERY')),
    reference_id VARCHAR(100) NOT NULL,
    session_title VARCHAR(200) NOT NULL,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    feedback_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_session_feedback_user_type_ref UNIQUE (user_id, session_type, reference_id)
);

CREATE INDEX idx_session_feedbacks_type_created ON session_feedbacks (session_type, created_at DESC);
CREATE INDEX idx_session_feedbacks_created ON session_feedbacks (created_at DESC);
