SET @col_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'workers'
      AND COLUMN_NAME = 'approved'
);

SET @ddl := IF(
    @col_exists = 0,
    'ALTER TABLE workers ADD COLUMN approved BOOLEAN NOT NULL DEFAULT TRUE',
    'SELECT 1'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
