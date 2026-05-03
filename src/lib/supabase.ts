import { createClient } from '@supabase/supabase-js';

// 这些值应该从环境变量中读取
// 在生产环境中，请在 .env 文件中设置这些值
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'YOUR_SUPABASE_URL';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
