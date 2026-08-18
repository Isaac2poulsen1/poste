import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { useAuth } from '../src/lib/auth';
import { Field, FieldLabel, PostalButton, ErrorNote } from '../src/ui';
import { colors, fonts, spacing } from '../src/theme';

export default function CreateProfile() {
  const { session, refreshProfile } = useAuth();
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    if (!session) {
      setError('You need to sign in first.');
      return;
    }
    const cleaned = handle.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleaned)) {
      setError('Handle must be 3–24 characters: letters, numbers, underscores.');
      return;
    }
    if (!displayName.trim()) {
      setError('Tell us what to print on your envelopes.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from('profiles').insert({
      id: session.user.id,
      handle: cleaned,
      display_name: displayName.trim(),
    });
    setBusy(false);
    if (err) {
      setError(
        err.code === '23505' ? 'That handle is already taken — try another.' : err.message,
      );
    } else {
      await refreshProfile();
      router.replace('/');
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.tag}>ONE LAST FORM — THIS IS STILL A POST OFFICE</Text>
        <ErrorNote message={error} />
        <FieldLabel>Handle (how contacts find you)</FieldLabel>
        <Field
          value={handle}
          onChangeText={setHandle}
          autoCapitalize="none"
          placeholder="e.g. tom_writes"
        />
        <FieldLabel>Name on the envelope</FieldLabel>
        <Field value={displayName} onChangeText={setDisplayName} placeholder="e.g. Tom" />
        <PostalButton title="STAMP MY PAPERWORK" onPress={create} busy={busy} />
        <Text style={styles.note}>Your account starts with 20 Postage — enough for 20 regular letters.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paperDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing(2),
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing(4),
    borderRadius: 3,
  },
  tag: {
    fontFamily: fonts.chrome,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: spacing(3),
  },
  note: {
    fontFamily: fonts.chrome,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing(2),
  },
});
