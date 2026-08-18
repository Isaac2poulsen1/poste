import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// The publishable key is safe to ship in the client — it only grants what
// row-level security allows. The service-role key must NEVER appear here.
const SUPABASE_URL = 'https://jczmxryzlinnhthiuwbd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_y_R7CSgsR0OQn_jh4zGRHA_-_sHaH0h';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    // On native, persist the session in AsyncStorage; on web the default
    // (localStorage) is correct and AsyncStorage would break SSR.
    ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
});
