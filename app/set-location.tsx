import { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, FlatList } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { useAuth } from '../src/lib/auth';
import { searchCities, snapCoord, locTypeForPopulation, type CityRow } from '../src/lib/cities';
import { Field, FieldLabel, PostalButton, ErrorNote } from '../src/ui';
import { colors, fonts, spacing } from '../src/theme';

export default function SetLocation() {
  const { session } = useAuth();
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<CityRow | null>(null);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const results = useMemo(() => searchCities(query), [query]);

  const save = async () => {
    if (!session || !picked) return;
    setBusy(true);
    setError(null);
    const [name, country, lat, lng, pop] = picked;
    // Retire the old current location, then file the new one.
    const { error: clearErr } = await supabase
      .from('locations')
      .update({ is_current: false })
      .eq('profile_id', session.user.id)
      .eq('is_current', true);
    const { error: insErr } = clearErr
      ? { error: clearErr }
      : await supabase.from('locations').insert({
          profile_id: session.user.id,
          label: label.trim() || `${name}, ${country}`,
          lat: snapCoord(lat),
          lng: snapCoord(lng),
          country,
          loc_type: locTypeForPopulation(pop),
          is_current: true,
          source: 'manual',
        });
    setBusy(false);
    if (insErr) setError(insErr.message);
    else router.back();
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.blurb}>
        Where should the postal service find you? Your contacts see the place name only — never an
        exact position. Letters in transit keep travelling to wherever you were when they were
        posted.
      </Text>
      <ErrorNote message={error} />
      <FieldLabel>Search for your nearest town or city</FieldLabel>
      <Field
        value={query}
        onChangeText={(t) => {
          setQuery(t);
          setPicked(null);
        }}
        placeholder="e.g. Sydney"
        autoFocus
      />
      {!picked && (
        <FlatList
          data={results}
          keyExtractor={(item) => `${item[0]}|${item[1]}|${item[2]}|${item[3]}`}
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => {
                setPicked(item);
                setLabel(`${item[0]}, ${item[1]}`);
              }}
            >
              <Text style={styles.rowName}>{item[0]}</Text>
              <Text style={styles.rowCountry}>{item[1]}</Text>
            </Pressable>
          )}
        />
      )}
      {picked && (
        <View style={styles.confirm}>
          <FieldLabel>Shown to contacts as</FieldLabel>
          <Field value={label} onChangeText={setLabel} placeholder="e.g. Bondi, NSW" />
          <PostalButton title="FILE CHANGE OF ADDRESS" onPress={save} busy={busy} />
          <Text style={styles.fineprint}>
            Filed under: {picked[0]}, {picked[1]} · {locTypeForPopulation(picked[4])} delivery zone
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper, padding: spacing(3) },
  blurb: {
    fontFamily: fonts.chrome,
    fontSize: 13,
    lineHeight: 20,
    color: colors.inkFaded,
    marginBottom: spacing(3),
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing(1.5),
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowName: { fontFamily: fonts.typewriter, fontSize: 15, color: colors.ink },
  rowCountry: { fontFamily: fonts.chrome, fontSize: 12, color: colors.muted },
  confirm: { marginTop: spacing(2) },
  fineprint: {
    fontFamily: fonts.chrome,
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing(2),
  },
});
