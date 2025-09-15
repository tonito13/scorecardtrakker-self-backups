-- Create scorecard_evaluations table for company databases (200001, 200002, etc.)
-- Run this in each company database after running the central database script

CREATE TABLE IF NOT EXISTS scorecard_evaluations (
    id SERIAL PRIMARY KEY,
    scorecard_unique_id VARCHAR(255) NOT NULL,
    evaluator_username VARCHAR(255) NOT NULL,
    evaluated_employee_username VARCHAR(255) NOT NULL,
    performance_period VARCHAR(50) NOT NULL,
    period_value VARCHAR(50) NOT NULL,
    grade DECIMAL(5,2) NULL,
    notes TEXT NULL,
    evaluation_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted BOOLEAN NOT NULL DEFAULT FALSE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_scorecard_evaluations_scorecard_id ON scorecard_evaluations(scorecard_unique_id);
CREATE INDEX IF NOT EXISTS idx_scorecard_evaluations_evaluator ON scorecard_evaluations(evaluator_username);
CREATE INDEX IF NOT EXISTS idx_scorecard_evaluations_employee ON scorecard_evaluations(evaluated_employee_username);
CREATE INDEX IF NOT EXISTS idx_scorecard_evaluations_period ON scorecard_evaluations(performance_period, period_value);
CREATE INDEX IF NOT EXISTS idx_scorecard_evaluations_status ON scorecard_evaluations(status);
CREATE INDEX IF NOT EXISTS idx_scorecard_evaluations_date ON scorecard_evaluations(evaluation_date);

-- Add comments for documentation
COMMENT ON TABLE scorecard_evaluations IS 'Stores scorecard evaluations with grades and notes';
COMMENT ON COLUMN scorecard_evaluations.scorecard_unique_id IS 'Reference to the scorecard being evaluated';
COMMENT ON COLUMN scorecard_evaluations.evaluator_username IS 'Username of the person performing the evaluation';
COMMENT ON COLUMN scorecard_evaluations.evaluated_employee_username IS 'Username of the employee being evaluated';
COMMENT ON COLUMN scorecard_evaluations.performance_period IS 'Monthly, Quarterly, or Annual';
COMMENT ON COLUMN scorecard_evaluations.period_value IS 'M1-M12 for monthly, Q1-Q4 for quarterly, Y1 for annual';
COMMENT ON COLUMN scorecard_evaluations.grade IS 'Numerical grade given (0-100)';
COMMENT ON COLUMN scorecard_evaluations.notes IS 'Evaluation notes and comments';
COMMENT ON COLUMN scorecard_evaluations.evaluation_date IS 'Date when the evaluation was performed';
COMMENT ON COLUMN scorecard_evaluations.status IS 'draft, submitted, approved, rejected';
