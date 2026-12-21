-- Migration 1733000008000-CreateAuthSessions (UP)
-- Jalankan manual, mis.:
--   mysql -u familykep_prod -p familykep_prod < deployment/sql/1733000008000-CreateAuthSessions.up.sql

CREATE TABLE IF NOT EXISTS `auth_sessions` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `current_jti` VARCHAR(64) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `revoked_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_auth_sessions_current_jti` (`current_jti`),
  KEY `idx_auth_sessions_user_id` (`user_id`),
  CONSTRAINT `fk_auth_sessions_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Verifikasi:
-- SHOW CREATE TABLE `auth_sessions`;
