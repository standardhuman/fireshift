-- Create the shift_leads table (renamed from users for clarity)
CREATE TABLE shift_leads (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    required_shifts INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
    -- role TEXT DEFAULT 'shift_lead' -- Consider if Supabase Auth roles are sufficient
);

-- Create the shifts table
CREATE TABLE shifts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    shift_type TEXT NOT NULL, -- 'Grave', 'Morning', 'Noon', 'Swing'
    positions_available INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT check_shift_type CHECK (shift_type IN ('Grave', 'Morning', 'Noon', 'Swing')),
    CONSTRAINT check_positions_available CHECK (positions_available > 0)
);

-- Create the preferences table
CREATE TABLE preferences (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES shift_leads(id) ON DELETE CASCADE,
    shift_id UUID NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
    preference_level TEXT NOT NULL, -- 'Preferred', 'Neutral', 'Not Preferred', 'Not Available'
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT check_preference_level CHECK (preference_level IN ('Preferred', 'Neutral', 'Not Preferred', 'Not Available')),
    UNIQUE (user_id, shift_id)
);

-- Create the schedule table
CREATE TABLE schedule (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    shift_id UUID NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES shift_leads(id) ON DELETE CASCADE,
    position TEXT, -- 'Shift Lead A', 'Shift Lead B', or NULL if only one position
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (shift_id, user_id) -- Ensures a user isn't scheduled twice for the same shift
    -- Add constraint if position is required when positions_available > 1 for a shift
);

-- Optional: Add RLS (Row Level Security) policies if needed later.
-- For example, users should only be able to see their own preferences and schedule.
-- Admins should be able to see everything.

-- Add comments to tables and columns for better understanding
COMMENT ON TABLE shift_leads IS 'Stores information about shift leads.';
COMMENT ON COLUMN shift_leads.required_shifts IS 'Number of shifts this lead must work.';

COMMENT ON TABLE shifts IS 'Defines all possible shifts for an event cycle.';
COMMENT ON COLUMN shifts.shift_type IS 'Type of shift: Grave, Morning, Noon, Swing.';
COMMENT ON COLUMN shifts.positions_available IS 'Number of leads needed for this shift (1 for Grave, 2 for others).';

COMMENT ON TABLE preferences IS 'Stores shift preferences indicated by each shift lead.';
COMMENT ON COLUMN preferences.preference_level IS 'Preference level: Preferred, Neutral, Not Preferred, Not Available.';

COMMENT ON TABLE schedule IS 'The final generated schedule assigning leads to shifts.';
COMMENT ON COLUMN schedule.position IS 'Specific role if multiple leads are on a shift (e.g., Shift Lead A/B).'; 