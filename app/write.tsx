import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView } from 'react-native';
import { colors, fonts, spacing } from '../src/theme';

// Phase 1 stub: full-screen paper, typewriter font, word count. No toolbar — on purpose.
export default function Write() {
  const [body, setBody] = useState('');
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const stampsRequired = words <= 500 ? 1 : words <= 1500 ? 2 : 3;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={styles.paper}>
        <Text style={styles.dateline}>
          {new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}
        </Text>
        <TextInput
          style={styles.body}
          multiline
          placeholder="Dear…"
          placeholderTextColor={colors.muted}
          value={body}
          onChangeText={setBody}
          autoFocus
        />
      </View>
      <View style={styles.footer}>
        <Text style={styles.count}>
          {words} {words === 1 ? 'word' : 'words'} · postage required: {stampsRequired}{' '}
          {stampsRequired === 1 ? 'stamp' : 'stamps'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paperDark },
  paper: {
    flex: 1,
    margin: spacing(2),
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing(3),
    // subtle drop to lift the sheet off the desk
    shadowColor: colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  dateline: {
    fontFamily: fonts.typewriter,
    color: colors.inkFaded,
    fontSize: 13,
    textAlign: 'right',
    marginBottom: spacing(2),
  },
  body: {
    flex: 1,
    fontFamily: fonts.typewriter,
    fontSize: 16,
    lineHeight: 26,
    color: colors.ink,
    textAlignVertical: 'top',
    minHeight: 320,
  },
  footer: { padding: spacing(2), alignItems: 'center' },
  count: { fontFamily: fonts.chrome, fontSize: 11, letterSpacing: 1, color: colors.muted },
});
