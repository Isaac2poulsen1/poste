// Dev-only visual harness for the globe (SPEC §4). Not linked from the app.
import { ScrollView, Text, StyleSheet, View } from 'react-native';
import { Globe } from '../src/components/globe/Globe';
import { colors, fonts, spacing } from '../src/theme';

const SYDNEY = { lat: -33.85, lng: 151.2, label: 'Sydney' };
const LONDON = { lat: 51.5, lng: -0.1, label: 'London' };
const LIMA = { lat: -12.05, lng: -77.05, label: 'Lima' };
const MELBOURNE = { lat: -37.8, lng: 144.95, label: 'Melbourne' };

export default function GlobePreview() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: spacing(2) }}>
      <Text style={styles.h1}>GLOBE — PREVIEW</Text>

      <Text style={styles.label}>SYDNEY → LONDON · REGULAR (dashed)</Text>
      <Globe from={SYDNEY} to={LONDON} style="regular" height={300} />

      <Text style={styles.label}>SYDNEY → LIMA · EXPRESS (gold), letter 40% of the way</Text>
      <Globe from={SYDNEY} to={LIMA} style="express" progress={0.4} height={300} />

      <Text style={styles.label}>SYDNEY → MELBOURNE · REGISTERED (red), short hop</Text>
      <Globe from={SYDNEY} to={MELBOURNE} style="registered" height={300} />

      <View style={{ height: spacing(4) }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paperDark },
  h1: { fontFamily: fonts.chrome, fontSize: 14, letterSpacing: 2, color: colors.ink, marginBottom: spacing(2) },
  label: {
    fontFamily: fonts.chrome, fontSize: 10, letterSpacing: 2,
    color: colors.postalRed, marginBottom: spacing(0.75), marginTop: spacing(1),
  },
});
