-- Add tile_number column to properties table for stable QR code generation
ALTER TABLE public.properties 
ADD COLUMN IF NOT EXISTS tile_number integer;

-- Create index for faster lookups
-- Dynamically find the correct column name
DO $$
DECLARE
    col_name text;
BEGIN
    -- Find the session column name (could be session_id or session_ID)
    SELECT column_name INTO col_name
    FROM information_schema.columns
    WHERE table_schema = 'public' 
      AND table_name = 'properties' 
      AND column_name ILIKE 'session%'
    LIMIT 1;
    
    -- Create index with the actual column name
    IF col_name IS NOT NULL THEN
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_properties_tile_number ON public.properties(%I, tile_number)', col_name);
    ELSE
        RAISE EXCEPTION 'Could not find session column in properties table';
    END IF;
END $$;

