import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/lib/auth';
import { colors, fonts, spacing } from '../../src/theme';

type LetterView = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  service_tier: string;
  posted_at: string;
  status: string;
  est_hours: number | null;
  sender: { display_name: string; handle: string } | null;
  recipient: { display_name: string; handle: string } | null;
  letter_outcomes: { outcome: string; damage: string | null; deliver_at: string } | null;
};
type Tracking = { id: string; event_code: string; description: string; occurs_at: string };

const DAMAGE_NOTICE: Record<string, string> = {
  water: 'This letter arrived water-damaged. Some ink has run beyond saving.',
  torn: 'This letter arrived torn in half. Only part of it survived.',
  dog_chewed: 'This letter was intercepted by a dog. The dog is not sorry.',
  stain: 'This letter arrived with a suspicious brown ring on it.',
  crushed: 'This letter went through a sorting machine the hard way.',
  postmark: 'The franking machine stamped straight over the text. Classic.',
};

export default function LetterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.user.id;
  const [letter, setLetter] = useState<LetterView | null>(null);
  const [tracking, setTracking] = useState<Tracking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase
        .from('letters')
        .select(
          'id, sender_id, recipient_id, body, service_tier, posted_at, status, est_hours, sender:profiles!letters_sender_id_fkey(display_name, handle), recipient:profiles!letters_recipient_id_fkey(display_name, handle), letter_outcomes(outcome, damage, deliver_at)',
        )
        .eq('id', id)
        .maybeSingle(),
      supabase.from('tracking_events').select('*').eq('letter_id', id).order('occurs_at'),
    ]).then(([l, t]) => {
      setLetter(l.data as any);
      setTracking((t.data ?? []) as Tracking[]);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.postalRed} />
      </View>
    );
  }
  if (!letter) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.muted}>This letter is not yours to read. Or it never existed.</Text>
      </View>
    );
  }

  const iAmSender = letter.sender_id === me;
  const outcome = Array.isArray(letter.letter_outcomes)
    ? (letter.letter_outcomes as any)[0] ?? null
    : letter.letter_outcomes;
  const damage = outcome?.damage as string | null;
  const inTransit = letter.status === 'in_transit';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: spacing(2) }}>
      <View style={styles.metaBar}>
        <Text style={styles.metaText}>
          {iAmSender ? `To ${letter.recipient?.display_name}` : `From ${letter.sender?.display_name}`}
          {' · '}
          {letter.service_tier.toUpperCase()}
        </Text>
        <Text style={styles.metaStatus}>{letter.status.replace('_', ' ').toUpperCase()}</Text>
      </View>

      {iAmSender && inTransit && (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            In transit — estimated {letter.est_hours ? `${(Number(letter.est_hours) / 24).toFixed(1)} days` : 'soon'}
            {' '}from posting. This is your copy; the sealed original is on its way.
          </Text>
        </View>
      )}
      {letter.status === 'lost' && (
        <View style={[styles.noticeBox, styles.lostBox]}>
          <Text style={styles.lostText}>
            PRESUMED LOST. No scan events were received. The network offers its sincerest
            bureaucratic condolences.
          </Text>
        </View>
      )}
      {!iAmSender && damage && (
        <View style={[styles.noticeBox, styles.damageBox]}>
          <Text style={styles.damageText}>{DAMAGE_NOTICE[damage] ?? 'This letter arrived damaged.'}</Text>
        </View>
      )}

      <View style={styles.paper}>
        <Text style={styles.dateline}>
          {new Date(letter.posted_at).toLocaleDateString('en-AU', {
            day: 'numeric', month: 'long', year: 'numeric',
          })}
        </Text>
        <Text style={styles.body}>{letter.body}</Text>
      </View>

      {tracking.length > 0 && (
        <View style={styles.trackingBox}>
          <Text style={styles.trackingTitle}>TRACKING</Text>
          {tracking.map((t) => (
            <View key={t.id} style={styles.trackingRow}>
              <Text style={styles.trackingTime}>
                {new Date(t.occurs_at).toLocaleString('en-AU', {
                  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                })}
              </Text>
              <Text style={styles.trackingDesc}>{t.description}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paperDark },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { fontFamily: fonts.chrome, color: colors.muted, fontSize: 13 },
  metaBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: spacing(1.5),
  },
  metaText: { fontFamily: fonts.chrome, fontSize: 12, color: colors.inkFaded },
  metaStatus: {
    fontFamily: fonts.typewriter, fontSize: 11, fontWeight: '700',
    color: colors.postalRed, letterSpacing: 1,
  },
  noticeBox: {
    borderWidth: 1, borderColor: colors.postalBlue, backgroundColor: '#E8EDF5',
    borderRadius: 2, padding: spacing(1.5), marginBottom: spacing(1.5),
  },
  noticeText: { fontFamily: fonts.chrome, fontSize: 12, color: colors.postalBlue, lineHeight: 18 },
  lostBox: { borderColor: colors.muted, backgroundColor: '#EFEBE3' },
  lostText: { fontFamily: fonts.typewriter, fontSize: 12, color: colors.inkFaded, lineHeight: 18 },
  damageBox: { borderColor: colors.postalRed, backgroundColor: '#F7E5E2' },
  damageText: { fontFamily: fonts.chrome, fontSize: 12, color: colors.postalRed, lineHeight: 18 },
  paper: {
    backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line,
    padding: spacing(3), marginBottom: spacing(2),
    shadowColor: colors.ink, shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 3 },
  },
  dateline: {
    fontFamily: fonts.typewriter, color: colors.inkFaded, fontSize: 13,
    textAlign: 'right', marginBottom: spacing(2),
  },
  body: { fontFamily: fonts.typewriter, fontSize: 16, lineHeight: 26, color: colors.ink },
  trackingBox: {
    backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line,
    borderRadius: 3, padding: spacing(2),
  },
  trackingTitle: {
    fontFamily: fonts.chrome, fontSize: 10, letterSpacing: 2,
    color: colors.inkFaded, marginBottom: spacing(1),
  },
  trackingRow: { flexDirection: 'row', gap: spacing(1.5), marginBottom: spacing(0.75) },
  trackingTime: { fontFamily: fonts.typewriter, fontSize: 11, color: colors.muted, width: 110 },
  trackingDesc: { fontFamily: fonts.chrome, fontSize: 12, color: colors.ink, flex: 1 },
});
