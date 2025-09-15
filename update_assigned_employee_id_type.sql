-- Update assigned_employee_id column to accept string values (employee unique IDs)
-- Run this SQL in pgAdmin to change the column type from integer to varchar

ALTER TABLE scorecard_template_answers 
ALTER COLUMN assigned_employee_id TYPE VARCHAR(255);
