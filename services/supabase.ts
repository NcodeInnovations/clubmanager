
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zflkzueycghrsvuaimbz.supabase.co';
// The anon key is safe to be exposed in a client-side application.
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpmbGt6dWV5Y2docnN2dWFpbWJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMTAwNTYsImV4cCI6MjA3NzU4NjA1Nn0.SqRbVlOiwoxw2zJYF3ym2Rv3GlOJt3ucACBNKPRSHBI';

export const supabase = createClient(supabaseUrl, supabaseKey);
