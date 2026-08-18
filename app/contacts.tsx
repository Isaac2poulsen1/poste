import { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { supabase } from '../src/lib/supabase';
import { useAuth } from '../src/lib/auth';
import { Field, FieldLabel, PostalButton, ErrorNote } from '../src/ui';
import { colors, fonts, spacing } from '../src/theme';

type ContactRow = {
  id: string;
  profile_id: string;
  contact_profile_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  other: { handle: string; display_name: string } | null;
  direction: 'outgoing' | 'incoming';
};

export default function Contacts() {
  const { session } = useAuth();
  const me = session?.user.id;
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!me) return;
    const { data } = await supabase
      .from('contacts')
      .select(
        'id, profile_id, contact_profile_id, status, owner:profiles!contacts_profile_id_fkey(handle, display_name), target:profiles!contacts_contact_profile_id_fkey(handle, display_name)',
      )
      .or(`profile_id.eq.${me},contact_profile_id.eq.${me}`);
    const mapped: ContactRow[] = (data ?? []).map((r: any) => {
      const direction = r.profile_id === me ? 'outgoing' : 'incoming';
      return {
        id: r.id,
        profile_id: r.profile_id,
        contact_profile_id: r.contact_profile_id,
        status: r.status,
        direction,
        other: direction === 'outgoing' ? r.target : r.owner,
      };
    });
    // Reciprocal accepted rows would show twice; keep one per person.
    const seen = new Set<string>();
    setRows(
      mapped.filter((r) => {
        const key = r.direction === 'outgoing' ? r.contact_profile_id : r.profile_id;
        if (r.status === 'accepted' && seen.has(key)) return false;
        seen.add(key);
        return true;
      }),
    );
  }, [me]);

  useEffect(() => {
    load();
  }, [load]);

  const invite = async () => {
    if (!me) return;
    const cleaned = handle.trim().toLowerCase().replace(/^@/, '');
    setBusy(true);
    setError(null);
    setNotice(null);
    const { data: target } = await supabase
      .from('profiles')
      .select('id, display_name')
      .eq('handle', cleaned)
      .maybeSingle();
    if (!target) {
      setBusy(false);
      setError(`Nobody at the counter answers to "${cleaned}".`);
      return;
    }
    if (target.id === me) {
      setBusy(false);
      setError('Writing to yourself is coming later — future-self letters are on the roadmap.');
      return;
    }
    const { error: err } = await supabase
      .from('contacts')
      .insert({ profile_id: me, contact_profile_id: target.id });
    setBusy(false);
    if (err) {
      setError(err.code === '23505' ? 'You have already invited them.' : err.message);
    } else {
      setNotice(`Invitation posted to ${target.display_name}.`);
      setHandle('');
      load();
    }
  };

  const accept = async (row: ContactRow) => {
    if (!me) return;
    await supabase.from('contacts').update({ status: 'accepted' }).eq('id', row.id);
    // Reciprocal row so both parties see each other's location (RLS is directional).
    await supabase
      .from('contacts')
      .upsert(
        { profile_id: me, contact_profile_id: row.profile_id, status: 'accepted' },
        { onConflict: 'profile_id,contact_profile_id' },
      );
    load();
  };

  const accepted = rows.filter((r) => r.status === 'accepted');
  const incoming = rows.filter((r) => r.status === 'pending' && r.direction === 'incoming');
  const outgoing = rows.filter((r) => r.status === 'pending' && r.direction === 'outgoing');

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: spacing(3) }}>
      <FieldLabel>Invite by handle</FieldLabel>
      <View style={styles.inviteRow}>
        <Field
          value={handle}
          onChangeText={setHandle}
          autoCapitalize="none"
          placeholder="e.g. alice_writes"
          style={{ flex: 1, marginBottom: 0 }}
        />
        <PostalButton title="INVITE" onPress={invite} busy={busy} />
      </View>
      <ErrorNote message={error} />
      {notice && <Text style={styles.notice}>{notice}</Text>}

      {incoming.length > 0 && (
        <>
          <Text style={styles.section}>WAITING AT YOUR COUNTER</Text>
          {incoming.map((r) => (
            <View key={r.id} style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{r.other?.display_name}</Text>
                <Text style={styles.handle}>@{r.other?.handle} wants to correspond</Text>
              </View>
              <Pressable style={styles.acceptBtn} onPress={() => accept(r)}>
                <Text style={styles.acceptText}>ACCEPT</Text>
              </Pressable>
            </View>
          ))}
        </>
      )}

      <Text style={styles.section}>CORRESPONDENTS</Text>
      {accepted.length === 0 ? (
        <Text style={styles.emptyText}>
          No correspondents yet. Invite someone by their Poste handle above.
        </Text>
      ) : (
        accepted.map((r) => (
          <View key={r.id} style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{r.other?.display_name}</Text>
              <Text style={styles.handle}>@{r.other?.handle}</Text>
            </View>
          </View>
        ))
      )}

      {outgoing.length > 0 && (
        <>
          <Text style={styles.section}>INVITATIONS IN THE POST</Text>
          {outgoing.map((r) => (
            <View key={r.id} style={[styles.card, { opacity: 0.6 }]}>
              <Text style={styles.name}>{r.other?.display_name}</Text>
              <Text style={styles.handle}>awaiting reply…</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  inviteRow: { flexDirection: 'row', gap: spacing(1.5), alignItems: 'flex-start', marginBottom: spacing(2) },
  notice: { fontFamily: fonts.chrome, color: colors.postalBlue, fontSize: 13, marginBottom: spacing(2) },
  section: {
    fontFamily: fonts.chrome,
    fontSize: 11,
    letterSpacing: 2,
    color: colors.inkFaded,
    marginTop: spacing(3),
    marginBottom: spacing(1),
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.paperDark,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 3,
    padding: spacing(2),
    marginBottom: spacing(1),
  },
  name: { fontFamily: fonts.typewriter, fontSize: 15, color: colors.ink },
  handle: { fontFamily: fonts.chrome, fontSize: 12, color: colors.muted, marginTop: 2 },
  acceptBtn: {
    backgroundColor: colors.postalBlue,
    paddingHorizontal: spacing(2),
    paddingVertical: spacing(1),
    borderRadius: 2,
  },
  acceptText: { fontFamily: fonts.chrome, color: colors.paper, fontSize: 11, letterSpacing: 1.5, fontWeight: '700' },
  emptyText: { fontFamily: fonts.chrome, fontSize: 13, color: colors.muted },
});
