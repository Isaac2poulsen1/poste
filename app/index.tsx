import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Link, Redirect } from 'expo-router';
import { useAuth } from '../src/lib/auth';
import { supabase } from '../src/lib/supabase';
import { colors, fonts, spacing } from '../src/theme';

export default function Mailbox() {
  const { session, profile, loading } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    if (session && profile) {
      supabase.rpc('my_postage_balance').then(({ data }) => {
        if (typeof data === 'number') setBalance(data);
      });
    }
  }, [session?.user.id, profile?.id]);

  if (loading) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.postalRed} />
      </View>
    );
  }
  if (!session) return <Redirect href="/sign-in" />;
  if (!profile) return <Redirect href="/create-profile" />;

  return (
    <View style={styles.screen}>
      {/* Airmail chevron header band */}
      <View style={styles.chevronBand}>
        {Array.from({ length: 24 }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.chevron,
              { backgroundColor: i % 2 === 0 ? colors.postalRed : colors.postalBlue },
            ]}
          />
        ))}
      </View>

      <View style={styles.masthead}>
        <Text style={styles.title}>POSTE</Text>
        <Text style={styles.subtitle}>BOX HOLDER: {profile.display_name.toUpperCase()}</Text>
        {balance !== null && (
          <View style={styles.balanceChip}>
            <Text style={styles.balanceText}>POSTAGE: {balance}</Text>
          </View>
        )}
      </View>

      <View style={styles.mailbox}>
        <Text style={styles.sectionLabel}>YOUR MAILBOX</Text>
        <View style={styles.empty}>
          <Text style={styles.emptyGlyph}>📭</Text>
          <Text style={styles.emptyText}>
            Nothing yet. Mail arrives when somebody writes to you — add a contact and give them a
            reason to.
          </Text>
        </View>
      </View>

      <View style={styles.navRow}>
        <Link href="/contacts" asChild>
          <Pressable style={styles.navBtn}>
            <Text style={styles.navText}>CORRESPONDENTS</Text>
          </Pressable>
        </Link>
        <Link href="/set-location" asChild>
          <Pressable style={styles.navBtn}>
            <Text style={styles.navText}>MY ADDRESS</Text>
          </Pressable>
        </Link>
      </View>

      <Link href="/write" asChild>
        <Pressable style={styles.cta}>
          <Text style={styles.ctaText}>WRITE A LETTER</Text>
        </Pressable>
      </Link>

      <Pressable onPress={() => supabase.auth.signOut()} style={styles.signOut}>
        <Text style={styles.signOutText}>SIGN OUT</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  center: { alignItems: 'center', justifyContent: 'center' },
  chevronBand: { flexDirection: 'row', height: 14, overflow: 'hidden' },
  chevron: { flex: 1, marginHorizontal: 1, transform: [{ skewX: '-30deg' }] },
  masthead: { alignItems: 'center', paddingVertical: spacing(5) },
  title: {
    fontFamily: fonts.typewriter,
    fontSize: 44,
    letterSpacing: 12,
    color: colors.ink,
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: fonts.chrome,
    fontSize: 11,
    letterSpacing: 3,
    color: colors.muted,
    marginTop: spacing(1),
  },
  balanceChip: {
    marginTop: spacing(1.5),
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.stampGold,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(0.5),
  },
  balanceText: {
    fontFamily: fonts.typewriter,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.stampGold,
    fontWeight: '700',
  },
  mailbox: { paddingHorizontal: spacing(3), gap: spacing(2) },
  sectionLabel: {
    fontFamily: fonts.chrome,
    fontSize: 11,
    letterSpacing: 2,
    color: colors.inkFaded,
    marginBottom: spacing(1),
  },
  empty: {
    alignItems: 'center',
    padding: spacing(4),
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    borderRadius: 3,
  },
  emptyGlyph: { fontSize: 34, marginBottom: spacing(1) },
  emptyText: {
    fontFamily: fonts.chrome,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  navRow: {
    flexDirection: 'row',
    gap: spacing(1.5),
    marginTop: 'auto',
    marginHorizontal: spacing(3),
  },
  navBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.postalBlue,
    paddingVertical: spacing(1.5),
    alignItems: 'center',
    borderRadius: 3,
  },
  navText: {
    fontFamily: fonts.chrome,
    color: colors.postalBlue,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '700',
  },
  cta: {
    margin: spacing(3),
    marginTop: spacing(1.5),
    backgroundColor: colors.postalRed,
    paddingVertical: spacing(2),
    alignItems: 'center',
    borderRadius: 3,
  },
  ctaText: {
    fontFamily: fonts.chrome,
    color: colors.paper,
    fontSize: 14,
    letterSpacing: 3,
    fontWeight: '700',
  },
  signOut: { alignSelf: 'center', paddingBottom: spacing(2) },
  signOutText: { fontFamily: fonts.chrome, fontSize: 10, letterSpacing: 2, color: colors.muted },
});
