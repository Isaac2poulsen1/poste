import { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Link, Redirect, useFocusEffect, router } from 'expo-router';
import { useAuth } from '../src/lib/auth';
import { supabase } from '../src/lib/supabase';
import { colors, fonts, spacing } from '../src/theme';

type InboxRow = {
  id: string;
  posted_at: string;
  service_tier: string;
  sender: { display_name: string } | null;
  letter_outcomes: { damage: string | null }[] | { damage: string | null } | null;
};
type OutboxRow = {
  id: string;
  posted_at: string;
  status: string;
  est_hours: number | null;
  recipient: { display_name: string } | null;
};

export default function Mailbox() {
  const { session, profile, loading } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const [inbox, setInbox] = useState<InboxRow[]>([]);
  const [outbox, setOutbox] = useState<OutboxRow[]>([]);

  const load = useCallback(async () => {
    if (!session || !profile) return;
    const me = session.user.id;
    const [{ data: bal }, { data: rec }, { data: sent }] = await Promise.all([
      supabase.rpc('my_postage_balance'),
      supabase
        .from('letters')
        .select('id, posted_at, service_tier, sender:profiles!letters_sender_id_fkey(display_name), letter_outcomes(damage)')
        .eq('recipient_id', me)
        .order('posted_at', { ascending: false }),
      supabase
        .from('letters')
        .select('id, posted_at, status, est_hours, recipient:profiles!letters_recipient_id_fkey(display_name)')
        .eq('sender_id', me)
        .order('posted_at', { ascending: false })
        .limit(10),
    ]);
    if (typeof bal === 'number') setBalance(bal);
    setInbox((rec ?? []) as any);
    setOutbox((sent ?? []) as any);
  }, [session?.user.id, profile?.id]);

  useEffect(() => {
    load();
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.postalRed} />
      </View>
    );
  }
  if (!session) return <Redirect href="/sign-in" />;
  if (!profile) return <Redirect href="/create-profile" />;

  const transitLabel = (o: OutboxRow) => {
    if (o.status !== 'in_transit') return o.status.replace('_', ' ').toUpperCase();
    if (!o.est_hours) return 'IN TRANSIT';
    const elapsedH = (Date.now() - new Date(o.posted_at).getTime()) / 36e5;
    const remaining = Number(o.est_hours) - elapsedH;
    if (remaining > 0) {
      return remaining < 48 ? `~${Math.ceil(remaining)}h to go` : `~${(remaining / 24).toFixed(1)}d to go`;
    }
    return 'running late…';
  };

  return (
    <View style={styles.screen}>
      <View style={styles.chevronBand}>
        {Array.from({ length: 24 }).map((_, i) => (
          <View
            key={i}
            style={[styles.chevron, { backgroundColor: i % 2 === 0 ? colors.postalRed : colors.postalBlue }]}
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

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: spacing(3) }}>
        <Text style={styles.sectionLabel}>YOUR MAILBOX</Text>
        {inbox.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyGlyph}>📭</Text>
            <Text style={styles.emptyText}>
              Nothing yet. Mail arrives when somebody writes to you — add a contact and give them a
              reason to.
            </Text>
          </View>
        ) : (
          inbox.map((m) => {
            const oc: any = Array.isArray(m.letter_outcomes) ? m.letter_outcomes[0] : m.letter_outcomes;
            return (
              <Pressable key={m.id} style={styles.envelope} onPress={() => router.push(`/letter/${m.id}`)}>
                <View style={styles.stamp}>
                  <Text style={styles.stampText}>1</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fromLine}>From {m.sender?.display_name ?? 'Unknown'}</Text>
                  <Text style={styles.placeLine}>
                    {new Date(m.posted_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}
                    {' · '}
                    {m.service_tier}
                  </Text>
                </View>
                <Text style={[styles.status, oc?.damage ? styles.damaged : null]}>
                  {oc?.damage ? 'DAMAGED' : 'ARRIVED'}
                </Text>
              </Pressable>
            );
          })
        )}

        {outbox.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>IN THE POST</Text>
            {outbox.map((o) => (
              <Pressable key={o.id} style={[styles.envelope, { opacity: o.status === 'in_transit' ? 1 : 0.75 }]}
                onPress={() => router.push(`/letter/${o.id}`)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fromLine}>To {o.recipient?.display_name ?? 'Unknown'}</Text>
                  <Text style={styles.placeLine}>
                    posted {new Date(o.posted_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}
                  </Text>
                </View>
                <Text style={styles.status}>{transitLabel(o)}</Text>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>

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
  masthead: { alignItems: 'center', paddingVertical: spacing(4) },
  title: { fontFamily: fonts.typewriter, fontSize: 40, letterSpacing: 12, color: colors.ink, fontWeight: '700' },
  subtitle: { fontFamily: fonts.chrome, fontSize: 11, letterSpacing: 3, color: colors.muted, marginTop: spacing(1) },
  balanceChip: {
    marginTop: spacing(1.5), borderWidth: 1, borderStyle: 'dashed', borderColor: colors.stampGold,
    paddingHorizontal: spacing(1.5), paddingVertical: spacing(0.5),
  },
  balanceText: { fontFamily: fonts.typewriter, fontSize: 12, letterSpacing: 1, color: colors.stampGold, fontWeight: '700' },
  sectionLabel: {
    fontFamily: fonts.chrome, fontSize: 11, letterSpacing: 2, color: colors.inkFaded,
    marginBottom: spacing(1), marginTop: spacing(2),
  },
  envelope: {
    flexDirection: 'row', alignItems: 'center', gap: spacing(2),
    backgroundColor: colors.paperDark, borderWidth: 1, borderColor: colors.line,
    borderRadius: 3, padding: spacing(2), marginBottom: spacing(1),
  },
  stamp: {
    width: 34, height: 40, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.postalRed,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper,
  },
  stampText: { fontFamily: fonts.typewriter, color: colors.postalRed, fontWeight: '700' },
  fromLine: { fontFamily: fonts.typewriter, fontSize: 16, color: colors.ink },
  placeLine: { fontFamily: fonts.chrome, fontSize: 12, color: colors.muted, marginTop: 2 },
  status: { fontFamily: fonts.chrome, fontSize: 10, letterSpacing: 1.5, color: colors.muted },
  damaged: { color: colors.postalRed, fontWeight: '700' },
  empty: {
    alignItems: 'center', padding: spacing(4), borderWidth: 1, borderStyle: 'dashed',
    borderColor: colors.line, borderRadius: 3,
  },
  emptyGlyph: { fontSize: 34, marginBottom: spacing(1) },
  emptyText: { fontFamily: fonts.chrome, fontSize: 13, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  navRow: { flexDirection: 'row', gap: spacing(1.5), marginHorizontal: spacing(3), marginTop: spacing(1.5) },
  navBtn: {
    flex: 1, borderWidth: 1, borderColor: colors.postalBlue, paddingVertical: spacing(1.5),
    alignItems: 'center', borderRadius: 3,
  },
  navText: { fontFamily: fonts.chrome, color: colors.postalBlue, fontSize: 11, letterSpacing: 2, fontWeight: '700' },
  cta: {
    margin: spacing(3), marginTop: spacing(1.5), backgroundColor: colors.postalRed,
    paddingVertical: spacing(2), alignItems: 'center', borderRadius: 3,
  },
  ctaText: { fontFamily: fonts.chrome, color: colors.paper, fontSize: 14, letterSpacing: 3, fontWeight: '700' },
  signOut: { alignSelf: 'center', paddingBottom: spacing(2) },
  signOutText: { fontFamily: fonts.chrome, fontSize: 10, letterSpacing: 2, color: colors.muted },
});
