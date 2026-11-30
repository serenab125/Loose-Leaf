import { supabase } from '../supabaseClient';

/** ensures at signed-in account has a profiles row without needing quiz answers */
export async function ensureUserProfile(user) {
    if (!user?.id) {
        throw new Error('You must be signed in to save your profile.');
    }

    const profile = {
        id: user.id,
        update_at: new Date().toISOString(),
    };
    const fullName = String(user.user_metadata?.full_name || '').trim();

    if (fullName) profile.full_name = fullName;
    if (user.email) profile.email = user.email;

    const { data, error} = await supabase
        .from('profiles')
        .upsert(profile, { onConflict: 'id"'})
        .select('id')
        .single();

    if (error) throw error;
    if (!data?.id) throw new Error('The profile was not saved');

    return data;
}