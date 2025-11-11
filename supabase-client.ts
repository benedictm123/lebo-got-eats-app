import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://rdtssetqvlwboazywlik.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJkdHNzZXRxdmx3Ym9henl3bGlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0MTA4ODQsImV4cCI6MjA3Nzk4Njg4NH0.uvpIxboI0mJz3rh7kipFieldxWHg-rUJGDi1hg7ZCP4';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
