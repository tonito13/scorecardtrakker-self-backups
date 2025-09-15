-- =====================================================
-- AUDIT SYSTEM DATABASE TABLES
-- Run these queries in pgAdmin for both central and company databases
-- =====================================================

-- 1. AUDIT_LOGS TABLE (Central Database: scorecardtrakker)
-- =====================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id VARCHAR(255) NOT NULL,
    user_id INTEGER NOT NULL,
    username VARCHAR(255) NOT NULL,
    action VARCHAR(100) NOT NULL, -- CREATE, UPDATE, DELETE, LOGIN, LOGOUT, EVALUATE, etc.
    entity_type VARCHAR(100) NOT NULL, -- scorecard, employee, job_role, evaluation, user, etc.
    entity_id VARCHAR(255), -- The unique identifier of the affected entity
    entity_name VARCHAR(500), -- Human-readable name of the affected entity
    description TEXT, -- Human-readable description of what happened
    ip_address VARCHAR(45), -- IPv4 or IPv6 address
    user_agent TEXT, -- Browser/client information
    request_data JSONB, -- Request parameters and data
    response_data JSONB, -- Response data if relevant
    status VARCHAR(20) NOT NULL DEFAULT 'success', -- success, error, warning
    error_message TEXT, -- Error message if status is error
    created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for audit_logs table
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_id ON audit_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_username ON audit_logs(username);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_id ON audit_logs(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created);
CREATE INDEX IF NOT EXISTS idx_audit_logs_status ON audit_logs(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_created ON audit_logs(company_id, created);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_entity_created ON audit_logs(company_id, entity_type, created);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_action_created ON audit_logs(company_id, action, created);

-- 2. AUDIT_LOG_DETAILS TABLE (Central Database: scorecardtrakker)
-- =====================================================
CREATE TABLE IF NOT EXISTS audit_log_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_log_id UUID NOT NULL,
    field_name VARCHAR(255) NOT NULL, -- Name of the field that changed
    field_label VARCHAR(255), -- Human-readable label for the field
    old_value TEXT, -- Previous value of the field
    new_value TEXT, -- New value of the field
    change_type VARCHAR(20) NOT NULL DEFAULT 'changed', -- added, changed, removed
    created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (audit_log_id) REFERENCES audit_logs(id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Indexes for audit_log_details table
CREATE INDEX IF NOT EXISTS idx_audit_log_details_audit_log_id ON audit_log_details(audit_log_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_details_field_name ON audit_log_details(field_name);
CREATE INDEX IF NOT EXISTS idx_audit_log_details_change_type ON audit_log_details(change_type);
CREATE INDEX IF NOT EXISTS idx_audit_log_details_created ON audit_log_details(created);

-- =====================================================
-- COMPANY DATABASE TABLES (200001, 200002, etc.)
-- =====================================================

-- 3. AUDIT_LOGS TABLE (Company Database: 200001)
-- =====================================================
-- Run this for each company database (200001, 200002, etc.)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id VARCHAR(255) NOT NULL,
    user_id INTEGER NOT NULL,
    username VARCHAR(255) NOT NULL,
    action VARCHAR(100) NOT NULL, -- CREATE, UPDATE, DELETE, LOGIN, LOGOUT, EVALUATE, etc.
    entity_type VARCHAR(100) NOT NULL, -- scorecard, employee, job_role, evaluation, user, etc.
    entity_id VARCHAR(255), -- The unique identifier of the affected entity
    entity_name VARCHAR(500), -- Human-readable name of the affected entity
    description TEXT, -- Human-readable description of what happened
    ip_address VARCHAR(45), -- IPv4 or IPv6 address
    user_agent TEXT, -- Browser/client information
    request_data JSONB, -- Request parameters and data
    response_data JSONB, -- Response data if relevant
    status VARCHAR(20) NOT NULL DEFAULT 'success', -- success, error, warning
    error_message TEXT, -- Error message if status is error
    created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for company audit_logs table
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_id ON audit_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_username ON audit_logs(username);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_id ON audit_logs(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created);
CREATE INDEX IF NOT EXISTS idx_audit_logs_status ON audit_logs(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_created ON audit_logs(company_id, created);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_entity_created ON audit_logs(company_id, entity_type, created);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_action_created ON audit_logs(company_id, action, created);

-- 4. AUDIT_LOG_DETAILS TABLE (Company Database: 200001)
-- =====================================================
-- Run this for each company database (200001, 200002, etc.)
CREATE TABLE IF NOT EXISTS audit_log_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_log_id UUID NOT NULL,
    field_name VARCHAR(255) NOT NULL, -- Name of the field that changed
    field_label VARCHAR(255), -- Human-readable label for the field
    old_value TEXT, -- Previous value of the field
    new_value TEXT, -- New value of the field
    change_type VARCHAR(20) NOT NULL DEFAULT 'changed', -- added, changed, removed
    created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (audit_log_id) REFERENCES audit_logs(id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Indexes for company audit_log_details table
CREATE INDEX IF NOT EXISTS idx_audit_log_details_audit_log_id ON audit_log_details(audit_log_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_details_field_name ON audit_log_details(field_name);
CREATE INDEX IF NOT EXISTS idx_audit_log_details_change_type ON audit_log_details(change_type);
CREATE INDEX IF NOT EXISTS idx_audit_log_details_created ON audit_log_details(created);

-- =====================================================
-- SAMPLE DATA FOR TESTING
-- =====================================================

-- Insert sample audit log entries (run in company database)
INSERT INTO audit_logs (
    company_id, user_id, username, action, entity_type, entity_id, entity_name, 
    description, ip_address, user_agent, status
) VALUES 
(
    '200001', 1, 'admin', 'CREATE', 'scorecard', 'scid-20241212-abc123', 
    'Q4 Sales Target', 'Created new scorecard: Q4 Sales Target', 
    '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 
    'success'
),
(
    '200001', 1, 'admin', 'UPDATE', 'employee', 'emp-20241212-xyz789', 
    'John Doe', 'Updated employee information for John Doe', 
    '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 
    'success'
),
(
    '200001', 1, 'admin', 'EVALUATE', 'scorecard', 'scid-20241212-abc123', 
    'Q4 Sales Target', 'Evaluated scorecard: Q4 Sales Target with grade A', 
    '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 
    'success'
);

-- Insert sample audit log details (run in company database)
INSERT INTO audit_log_details (
    audit_log_id, field_name, field_label, old_value, new_value, change_type
) VALUES 
(
    (SELECT id FROM audit_logs WHERE entity_id = 'scid-20241212-abc123' LIMIT 1),
    'scorecard_code', 'Scorecard Code', NULL, 'Q4-SALES-001', 'added'
),
(
    (SELECT id FROM audit_logs WHERE entity_id = 'scid-20241212-abc123' LIMIT 1),
    'deadline', 'Deadline', NULL, '2024-12-31', 'added'
),
(
    (SELECT id FROM audit_logs WHERE entity_id = 'emp-20241212-xyz789' LIMIT 1),
    'first_name', 'First Name', 'John', 'Jonathan', 'changed'
),
(
    (SELECT id FROM audit_logs WHERE entity_id = 'emp-20241212-xyz789' LIMIT 1),
    'email', 'Email Address', 'john@company.com', 'jonathan@company.com', 'changed'
);
