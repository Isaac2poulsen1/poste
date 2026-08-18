import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Link, router } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { Field, FieldLabel, PostalButton, ErrorNote } from '../src/ui';
import { colors, fonts, spacing } from '../src/theme';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const signUp = async () => {
    if (password.length < 8) {
      setError('Password needs at least 8 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (err) {
      setError(err.message);
    } else if (data.session) {
      router.replace('/create-profile');
    } else {
      // Email confirmation is on: Supabase has sent a confirmation link.
      setNeedsConfirm(true);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.title}>POSTE</Text>
        <Text style={styles.tag}>OPEN A POST OFFICE BOX</Text>
        {needsConfirm ? (
          <Text style={styles.confirm}>
            A confirmation letter is on its way to {email}. Click the link inside, then sign in.
            (The irony of this one arriving instantly is not lost on us.)
          </Text>
        ) : (
          <>
            <ErrorNote message={error} />
            <FieldLabel>Email</FieldLabel>
            <Field
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
            />
            <FieldLabel>Password</FieldLabel>
            <Field
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="8+ characters"
            />
            <PostalButton title="OPEN MY BOX" onPress={signUp} busy={busy} />
          </>
        )}
        <Link href="/sign-in" style={styles.link}>
          <Text style={styles.linkText}>← Already have a box? Sign in</Text>
        </Link>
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
  title: {
    fontFamily: fonts.typewriter,
    fontSize: 34,
    letterSpacing: 10,
    color: colors.ink,
    fontWeight: '700',
    textAlign: 'center',
  },
  tag: {
    fontFamily: fonts.chrome,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing(0.5),
    marginBottom: spacing(3),
  },
  confirm: {
    fontFamily: fonts.typewriter,
    fontSize: 14,
    lineHeight: 22,
    color: colors.ink,
    marginBottom: spacing(2),
  },
  link: { marginTop: spacing(2), alignSelf: 'center' },
  linkText: { fontFamily: fonts.chrome, color: colors.postalBlue, fontSize: 13 },
});
