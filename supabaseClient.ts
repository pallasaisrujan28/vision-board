import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ogtdxbiggjenribpzkod.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_aFXJ5bMSByxpzoRmH_D2Fw_blm0cEnX';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);