-- Migration 1733000008000-CreateAuthSessions (DOWN / rollback)
-- PERINGATAN: menghapus semua sesi aktif; seluruh user harus login ulang.

DROP TABLE IF EXISTS `auth_sessions`;
