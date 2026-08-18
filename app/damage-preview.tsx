// Dev-only visual harness for the six damage renderers (SPEC §5.5).
// Not linked from anywhere in the app; reachable at /damage-preview.
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { DamagedLetter, DamageType } from '../src/components/DamagedLetter';
import { colors, fonts, spacing } from '../src/theme';

const SAMPLE =
  'Dear Margaret,\n\n' +
  'The weather here has finally turned. I walked down to the harbour on Sunday and ' +
  'watched the ferries for the better part of an hour, which is the sort of thing ' +
  'I would once have called a waste of a morning and now consider the whole point of one.\n\n' +
  'I have been thinking about what you said in your last letter — that the trouble with ' +
  'living somewhere beautiful is that you stop looking at it. You are right, of course. ' +
  'You usually are, and it remains your least attractive quality.\n\n' +
  'Write back when the roses are in. I want to know whether the yellow one survived.\n\n' +
  'Yours, as ever,\nTom';

const TYPES: DamageType[] = ['water', 'torn', 'dog_chewed', 'stain', 'crushed', 'postmark'];

export default function DamagePreview() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: spacing(2) }}>
      <Text style={styles.h1}>DAMAGE RENDERING — PREVIEW</Text>
      <Text style={styles.sub}>seed 424242 · deterministic per letter</Text>

      <Text style={styles.label}>UNDAMAGED</Text>
      <DamagedLetter body={SAMPLE} mask={null} dateline="18 August 2026" />

      {TYPES.map((t) => (
        <View key={t}>
          <Text style={styles.label}>{t.replace('_', '-').toUpperCase()}</Text>
          <DamagedLetter body={SAMPLE} mask={{ type: t, seed: 424242 }} dateline="18 August 2026" />
        </View>
      ))}
      <View style={{ height: spacing(6) }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paperDark },
  h1: { fontFamily: fonts.chrome, fontSize: 14, letterSpacing: 2, color: colors.ink },
  sub: { fontFamily: fonts.chrome, fontSize: 11, color: colors.muted, marginBottom: spacing(2) },
  label: {
    fontFamily: fonts.chrome, fontSize: 10, letterSpacing: 2,
    color: colors.postalRed, marginBottom: spacing(0.75), marginTop: spacing(1),
  },
});
