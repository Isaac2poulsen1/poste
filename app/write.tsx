import { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Modal } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { useAuth } from '../src/lib/auth';
import { PostalButton, ErrorNote } from '../src/ui';
import { colors, fonts, spacing } from '../src/theme';
import { Globe } from '../src/components/globe/Globe';

type Correspondent = { id: string; handle: string; display_name: string };
type Tier = 'regular' | 'priority' | 'express' | 'registered';
type Estimate = {
  distance_km: number;
  estimated_hours: number;
  origin: { label: string; lat: number; lng: number };
  destination: { label: string; lat: number; lng: number };
} | null;

const TIERS: { key: Tier; name: string; cost: number; blurb: string }[] = [
  { key: 'regular', name: 'Regular Post', cost: 1, blurb: 'Takes its time. Takes its chances.' },
  { key: 'priority', name: 'Priority', cost: 3, blurb: 'Faster, and handled with mild care.' },
  { key: 'express', name: 'Express Courier', cost: 8, blurb: 'Fast, tracked, rarely eaten.' },
  { key: 'registered', name: 'Registered', cost: 15, blurb: 'Cannot be lost. That is a promise.' },
];

function fmtHours(h: number) {
  if (h < 48) return `${Math.round(h)} hours`;
  return `${(h / 24).toFixed(1)} days`;
}

export default function Write() {
  const { session } = useAuth();
  const me = session?.user.id;
  const [correspondents, setCorrespondents] = useState<Correspondent[]>([]);
  const [recipient, setRecipient] = useState<Correspondent | null>(null);
  const [tier, setTier] = useState<Tier>('regular');
  const [estimate, setEstimate] = useState<Estimate>(null);
  const [body, setBody] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ distance_km: number; estimated_hours: number; cost: number } | null>(null);

  useEffect(() => {
    if (!me) return;
    supabase
      .from('contacts')
      .select('contact_profile_id, target:profiles!contacts_contact_profile_id_fkey(id, handle, display_name)')
      .eq('profile_id', me)
      .eq('status', 'accepted')
      .then(({ data }) => {
        setCorrespondents(((data ?? []) as any[]).map((r) => r.target).filter(Boolean));
      });
  }, [me]);

  useEffect(() => {
    if (!recipient) return;
    setEstimate(null);
    supabase
      .rpc('estimate_transit', { p_recipient: recipient.id, p_tier: tier })
      .then(({ data }) => setEstimate(data as Estimate));
  }, [recipient?.id, tier]);

  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const lengthStamps = words <= 500 ? 1 : words <= 1500 ? 2 : 3;
  const tierCost = TIERS.find((t) => t.key === tier)!.cost;
  const totalCost = tierCost + (lengthStamps - 1);

  const post = async () => {
    if (!recipient) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.rpc('post_letter', {
      p_recipient: recipient.id,
      p_body: body,
      p_tier: tier,
    });
    setBusy(false);
    setConfirming(false);
    if (err) setError(err.message);
    else setReceipt(data as any);
  };

  // ------- posted: the receipt -------
  if (receipt) {
    return (
      <View style={[styles.screen, styles.center]}>
        <View style={styles.receiptCard}>
          <Text style={styles.receiptStamp}>POSTED</Text>
          <Text style={styles.receiptLine}>To: {recipient?.display_name}</Text>
          <Text style={styles.receiptLine}>Distance: {Math.round(receipt.distance_km).toLocaleString()} km</Text>
          <Text style={styles.receiptLine}>Estimated: {fmtHours(receipt.estimated_hours)}</Text>
          <Text style={styles.receiptLine}>Postage paid: {receipt.cost}</Text>
          <Text style={styles.receiptFine}>
            It is out of your hands now. Literally. You will know when they know.
          </Text>
          <PostalButton title="BACK TO MAILBOX" onPress={() => router.replace('/')} />
        </View>
      </View>
    );
  }

  // ------- step 1: pick a correspondent -------
  if (!recipient) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={{ padding: spacing(3) }}>
        <Text style={styles.stepLabel}>ADDRESS YOUR LETTER</Text>
        {correspondents.length === 0 ? (
          <Text style={styles.emptyText}>
            You have no accepted correspondents yet. Invite someone from the Correspondents desk
            first.
          </Text>
        ) : (
          correspondents.map((c) => (
            <Pressable key={c.id} style={styles.pickRow} onPress={() => setRecipient(c)}>
              <Text style={styles.pickName}>{c.display_name}</Text>
              <Text style={styles.pickHandle}>@{c.handle}</Text>
            </Pressable>
          ))
        )}
      </ScrollView>
    );
  }

  // ------- step 2: write, choose service, post -------
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={styles.routeBar}>
        <Text style={styles.routeText}>
          To {recipient.display_name}
          {estimate ? ` — ${estimate.destination.label}` : ''}
        </Text>
        <Text style={styles.routeEta}>
          {estimate
            ? `${Math.round(estimate.distance_km).toLocaleString()} km · est. ${fmtHours(estimate.estimated_hours)}`
            : 'calculating route…'}
        </Text>
      </View>

      {estimate && (
        <Globe
          from={{ lat: Number(estimate.origin.lat), lng: Number(estimate.origin.lng), label: estimate.origin.label }}
          to={{ lat: Number(estimate.destination.lat), lng: Number(estimate.destination.lng), label: estimate.destination.label }}
          style={tier}
          height={240}
        />
      )}

      <View style={styles.paper}>
        <Text style={styles.dateline}>
          {new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}
        </Text>
        <TextInput
          style={styles.body}
          multiline
          placeholder={`Dear ${recipient.display_name}…`}
          placeholderTextColor={colors.muted}
          value={body}
          onChangeText={setBody}
          autoFocus
        />
      </View>

      <View style={styles.tierRow}>
        {TIERS.map((t) => (
          <Pressable
            key={t.key}
            style={[styles.tierCard, tier === t.key && styles.tierActive]}
            onPress={() => setTier(t.key)}
          >
            <Text style={[styles.tierName, tier === t.key && styles.tierNameActive]}>{t.name}</Text>
            <Text style={styles.tierCost}>{t.cost}🏷</Text>
            <Text style={styles.tierBlurb}>{t.blurb}</Text>
          </Pressable>
        ))}
      </View>

      <ErrorNote message={error} />
      <View style={styles.footer}>
        <Text style={styles.count}>
          {words} {words === 1 ? 'word' : 'words'} · total postage: {totalCost}
        </Text>
        <PostalButton
          title={`AFFIX ${totalCost} ${totalCost === 1 ? 'STAMP' : 'STAMPS'} & POST`}
          onPress={() => (body.trim() ? setConfirming(true) : setError('An empty envelope? Write something first.'))}
          busy={busy}
        />
      </View>

      <Modal visible={confirming} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>SEAL THIS LETTER?</Text>
            <Text style={styles.modalBody}>
              Once posted, this letter cannot be edited, recalled, or read again by you until it
              arrives. If it arrives.
            </Text>
            <PostalButton title="POST IT" onPress={post} busy={busy} />
            <Pressable onPress={() => setConfirming(false)} style={styles.modalCancel}>
              <Text style={styles.modalCancelText}>Keep writing</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paperDark },
  center: { alignItems: 'center', justifyContent: 'center' },
  stepLabel: {
    fontFamily: fonts.chrome, fontSize: 11, letterSpacing: 2,
    color: colors.inkFaded, marginBottom: spacing(2),
  },
  emptyText: { fontFamily: fonts.chrome, fontSize: 13, color: colors.muted },
  pickRow: {
    backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line,
    borderRadius: 3, padding: spacing(2), marginBottom: spacing(1),
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  pickName: { fontFamily: fonts.typewriter, fontSize: 16, color: colors.ink },
  pickHandle: { fontFamily: fonts.chrome, fontSize: 12, color: colors.muted },
  routeBar: {
    backgroundColor: colors.postalBlue, paddingHorizontal: spacing(2), paddingVertical: spacing(1.5),
  },
  routeText: { fontFamily: fonts.chrome, color: colors.paper, fontSize: 13, fontWeight: '600' },
  routeEta: { fontFamily: fonts.typewriter, color: '#C9D4E8', fontSize: 12, marginTop: 2 },
  paper: {
    minHeight: 280, margin: spacing(2), backgroundColor: colors.paper,
    borderWidth: 1, borderColor: colors.line, padding: spacing(3),
    shadowColor: colors.ink, shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 3 },
  },
  dateline: {
    fontFamily: fonts.typewriter, color: colors.inkFaded, fontSize: 13,
    textAlign: 'right', marginBottom: spacing(2),
  },
  body: {
    flex: 1, fontFamily: fonts.typewriter, fontSize: 16, lineHeight: 26,
    color: colors.ink, textAlignVertical: 'top', minHeight: 200, outlineWidth: 0,
  },
  tierRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(1), paddingHorizontal: spacing(2) },
  tierCard: {
    flexBasis: '48%', flexGrow: 1, backgroundColor: colors.paper,
    borderWidth: 1, borderColor: colors.line, borderRadius: 3, padding: spacing(1.5),
  },
  tierActive: { borderColor: colors.postalRed, borderWidth: 2 },
  tierName: { fontFamily: fonts.chrome, fontSize: 12, fontWeight: '700', color: colors.ink },
  tierNameActive: { color: colors.postalRed },
  tierCost: { fontFamily: fonts.typewriter, fontSize: 12, color: colors.stampGold, marginTop: 2 },
  tierBlurb: { fontFamily: fonts.chrome, fontSize: 10, color: colors.muted, marginTop: 2 },
  footer: { padding: spacing(2), gap: spacing(1) },
  count: { fontFamily: fonts.chrome, fontSize: 11, letterSpacing: 1, color: colors.muted, textAlign: 'center' },
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(43,38,32,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing(3),
  },
  modalCard: {
    width: '100%', maxWidth: 400, backgroundColor: colors.paper,
    borderWidth: 2, borderColor: colors.ink, borderRadius: 3, padding: spacing(3),
  },
  modalTitle: {
    fontFamily: fonts.typewriter, fontSize: 18, fontWeight: '700', color: colors.ink,
    textAlign: 'center', letterSpacing: 2, marginBottom: spacing(1.5),
  },
  modalBody: {
    fontFamily: fonts.chrome, fontSize: 14, lineHeight: 21, color: colors.inkFaded,
    textAlign: 'center', marginBottom: spacing(2),
  },
  modalCancel: { alignSelf: 'center', marginTop: spacing(1.5) },
  modalCancelText: { fontFamily: fonts.chrome, color: colors.postalBlue, fontSize: 13 },
  receiptCard: {
    width: '100%', maxWidth: 400, backgroundColor: colors.paper,
    borderWidth: 1, borderColor: colors.line, borderRadius: 3, padding: spacing(3), margin: spacing(3),
  },
  receiptStamp: {
    fontFamily: fonts.typewriter, fontSize: 26, fontWeight: '700', color: colors.postalRed,
    textAlign: 'center', letterSpacing: 6, marginBottom: spacing(2),
    borderWidth: 2, borderColor: colors.postalRed, alignSelf: 'center',
    paddingHorizontal: spacing(2), paddingVertical: spacing(0.5),
    transform: [{ rotate: '-4deg' }],
  },
  receiptLine: { fontFamily: fonts.typewriter, fontSize: 14, color: colors.ink, marginBottom: spacing(0.5) },
  receiptFine: {
    fontFamily: fonts.chrome, fontSize: 12, color: colors.muted,
    marginTop: spacing(1.5), marginBottom: spacing(2), fontStyle: 'italic',
  },
});
