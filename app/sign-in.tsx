import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Link, router } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { Field, FieldLabel, PostalButton, ErrorNote } from '../src/ui';
import { colors, fonts, spacing } from '../src/theme';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (err) {
      setError(err.message);
    } else {
      router.replace('/');
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.title}>POSTE</Text>
        <Text style={styles.tag}>GENERAL POST OFFICE — SIGN IN</Text>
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
        <Field value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
        <PostalButton title="SIGN IN" onPress={signIn} busy={busy} />
        <Link href="/sign-up" style={styles.link}>
          <Text style={styles.linkText}>New here? Open a post office box →</Text>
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
  link: { marginTop: spacing(2), alignSelf: 'center' },
  linkText: { fontFamily: fonts.chrome, color: colors.postalBlue, fontSize: 13 },
});
