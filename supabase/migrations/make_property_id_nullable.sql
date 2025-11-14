-- Make property_ID nullable in questions table to allow general questions
ALTER TABLE public.questions 
ALTER COLUMN property_ID DROP NOT NULL;

