-- Run this once only if nisacycle_db already existed before the PIN update.
-- It safely adds user_settings.pin_hash only when the column is missing.
SET @column_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'user_settings'
    AND COLUMN_NAME = 'pin_hash'
);
SET @migration_sql = IF(
  @column_exists = 0,
  'ALTER TABLE user_settings ADD COLUMN pin_hash VARCHAR(255) NULL AFTER qada_reminder_enabled',
  'SELECT ''pin_hash column already exists'' AS migration_status'
);
PREPARE migration_stmt FROM @migration_sql;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;
