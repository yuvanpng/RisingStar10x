-- Phase 9: Add username for login and make mobile_number optional (email OTP signup)

ALTER TABLE users ADD COLUMN username VARCHAR(60);
ALTER TABLE users ADD CONSTRAINT uk_users_username UNIQUE (username);
ALTER TABLE users ALTER COLUMN mobile_number DROP NOT NULL;
