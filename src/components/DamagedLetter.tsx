// Poste — damage rendering (SPEC §3.5, §5.5, §5.7)
//
// The server seals a `damage_mask` of { type, seed } at post time. Everything
// visual here is derived deterministically from that seed, so a torn letter is
// torn in exactly the same place every time it is opened.
//
// Only RN core primitives are used (View / Text / StyleSheet) so this renders
// identically on web, iOS and Android. No filters, no SVG, no native modules.

import { useState } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent } from 'react-native';
import { colors, fonts, spacing } from '../theme';

export type DamageType = 'water' | 'torn' | 'dog_chewed' | 'stain' | 'crushed' | 'postmark';
export type DamageMask = { type: DamageType; seed: number } | null;

/* ------------------------------------------------------------------ */
/* deterministic PRNG — mulberry32                                     */
/* ------------------------------------------------------------------ */
function rng(seed: number) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SMUDGE = ['▒▒▒', '░▒░', '~~~', '▓▒', '≈≈', '▒░▒▒'];

/* ------------------------------------------------------------------ */
/* public component                                                    */
/* ------------------------------------------------------------------ */
export function DamagedLetter({
  body,
  mask,
  dateline,
}: {
  body: string;
  mask: DamageMask;
  dateline?: string;
}) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  if (!mask) {
    return (
      <View style={styles.paper}>
        {dateline ? <Text style={styles.dateline}>{dateline}</Text> : null}
        <Text style={styles.body}>{body}</Text>
      </View>
    );
  }

  const r = rng(mask.seed);

  switch (mask.type) {
    case 'water':
      return <WaterDamaged body={body} dateline={dateline} r={r} />;
    case 'stain':
      return <Stained body={body} dateline={dateline} r={r} />;
    case 'torn':
      return <Torn body={body} dateline={dateline} r={r} w={w} onLayout={onLayout} />;
    case 'dog_chewed':
      return <DogChewed body={body} dateline={dateline} r={r} />;
    case 'crushed':
      return <Crushed body={body} dateline={dateline} r={r} />;
    case 'postmark':
      return <Postmarked body={body} dateline={dateline} r={r} />;
    default:
      return (
        <View style={styles.paper}>
          <Text style={styles.body}>{body}</Text>
        </View>
      );
  }
}

/* ------------------------------------------------------------------ */
/* word-level helper                                                   */
/* ------------------------------------------------------------------ */
function Words({
  body,
  hitRate,
  r,
  smudgeStyle,
}: {
  body: string;
  hitRate: number;
  r: () => number;
  smudgeStyle: any;
}) {
  const tokens = body.split(/(\s+)/);
  return (
    <Text style={styles.body}>
      {tokens.map((t, i) => {
        if (/^\s+$/.test(t) || t.length === 0) return <Text key={i}>{t}</Text>;
        // short words survive more often — they carry less ink
        const chance = t.length <= 2 ? hitRate * 0.4 : hitRate;
        if (r() < chance) {
          const glyph = SMUDGE[Math.floor(r() * SMUDGE.length)];
          const repeats = Math.max(1, Math.round(t.length / 3));
          return (
            <Text key={i} style={smudgeStyle}>
              {glyph.repeat(repeats).slice(0, Math.max(2, t.length))}
            </Text>
          );
        }
        return <Text key={i}>{t}</Text>;
      })}
    </Text>
  );
}

/* ------------------------------------------------------------------ */
/* 1. water damage — ink bleed, ~20% of words gone                     */
/* ------------------------------------------------------------------ */
function WaterDamaged({ body, dateline, r }: { body: string; dateline?: string; r: () => number }) {
  const blooms = Array.from({ length: 3 }, () => ({
    top: `${Math.round(r() * 62)}%`,
    left: `${Math.round(r() * 58)}%`,
    size: 90 + Math.round(r() * 130),
    rot: `${Math.round(r() * 360)}deg`,
  }));

  return (
    <View style={[styles.paper, styles.paperDamp]}>
      {blooms.map((b, i) => (
        <View
          key={i}
          pointerEvents="none"
          style={[
            styles.bloom,
            {
              top: b.top as any,
              left: b.left as any,
              width: b.size,
              height: b.size * 0.8,
              borderRadius: b.size / 2,
              transform: [{ rotate: b.rot }],
            },
          ]}
        />
      ))}
      {dateline ? <Text style={[styles.dateline, styles.inkRun]}>{dateline}</Text> : null}
      <Words body={body} hitRate={0.2} r={r} smudgeStyle={styles.smudgeWater} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* 2. torn in half — only one half of every line survives              */
/* ------------------------------------------------------------------ */
function Torn({
  body,
  dateline,
  r,
  w,
  onLayout,
}: {
  body: string;
  dateline?: string;
  r: () => number;
  w: number;
  onLayout: (e: LayoutChangeEvent) => void;
}) {
  const keepLeft = r() < 0.5;
  const frac = 0.46 + r() * 0.1; // roughly half, never exactly
  const inner = w > 0 ? w : undefined;

  return (
    <View style={styles.tornRow}>
      {!keepLeft && <View style={styles.tornVoid} />}
      <View
        onLayout={onLayout}
        style={[styles.paper, styles.tornPaper, { flex: frac }]}
      >
        <View style={{ width: inner, overflow: 'hidden' }}>
          <View style={{ width: inner ? inner / frac : undefined, marginLeft: keepLeft ? 0 : -(inner ? inner / frac - inner : 0) }}>
            {dateline ? <Text style={styles.dateline}>{dateline}</Text> : null}
            <Text style={styles.body}>{body}</Text>
          </View>
        </View>
        <TornEdge side={keepLeft ? 'right' : 'left'} r={r} />
      </View>
      {keepLeft && <View style={styles.tornVoid} />}
    </View>
  );
}

function TornEdge({ side, r }: { side: 'left' | 'right'; r: () => number }) {
  const teeth = Array.from({ length: 34 }, () => 2 + Math.round(r() * 24));
  return (
    <View pointerEvents="none" style={[styles.tornEdge, side === 'right' ? { right: -1 } : { left: -1 }]}>
      {teeth.map((t, i) => (
        <View
          key={i}
          style={{
            height: 14,
            width: t,
            backgroundColor: colors.paperDark,
            alignSelf: side === 'right' ? 'flex-end' : 'flex-start',
            borderLeftWidth: side === 'right' ? 1 : 0,
            borderRightWidth: side === 'left' ? 1 : 0,
            borderColor: 'rgba(43,38,32,0.30)',
          }}
        />
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* 3. dog-chewed — a bite-shaped hole, tooth marks around the rim      */
/* ------------------------------------------------------------------ */
function DogChewed({ body, dateline, r }: { body: string; dateline?: string; r: () => number }) {
  const corner = Math.floor(r() * 4); // 0 tl, 1 tr, 2 bl, 3 br
  const top = corner < 2 ? `${8 + Math.round(r() * 16)}%` : `${48 + Math.round(r() * 24)}%`;
  const left = corner % 2 === 0 ? `${2 + Math.round(r() * 12)}%` : `${50 + Math.round(r() * 18)}%`;

  // overlapping circles make the ragged mouth-shaped hole
  const bites = Array.from({ length: 5 }, (_, i) => ({
    d: 54 + Math.round(r() * 46),
    dx: Math.round(r() * 58) - 12,
    dy: Math.round(r() * 46) - 10,
    key: i,
  }));
  const teeth = Array.from({ length: 7 }, () => ({
    d: 9 + Math.round(r() * 7),
    dx: Math.round(r() * 120) - 10,
    dy: Math.round(r() * 90) - 10,
  }));

  return (
    <View style={[styles.paper, { overflow: 'hidden' }]}>
      {dateline ? <Text style={styles.dateline}>{dateline}</Text> : null}
      <Text style={styles.body}>{body}</Text>

      <View pointerEvents="none" style={[styles.biteZone, { top: top as any, left: left as any }]}>
        {teeth.map((t, i) => (
          <View
            key={`t${i}`}
            style={{
              position: 'absolute',
              top: t.dy,
              left: t.dx,
              width: t.d,
              height: t.d,
              borderRadius: t.d / 2,
              borderWidth: 2,
              borderColor: 'rgba(43,38,32,0.45)',
              backgroundColor: 'rgba(43,38,32,0.10)',
            }}
          />
        ))}
        {bites.map((b) => (
          <View
            key={b.key}
            style={{
              position: 'absolute',
              top: b.dy,
              left: b.dx,
              width: b.d,
              height: b.d,
              borderRadius: b.d / 2,
              backgroundColor: '#E0D5BF',
              borderWidth: 2,
              borderColor: 'rgba(43,38,32,0.38)',
            }}
          />
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* 4. coffee / tea stain — brown ring, a few words obscured            */
/* ------------------------------------------------------------------ */
function Stained({ body, dateline, r }: { body: string; dateline?: string; r: () => number }) {
  const d = 130 + Math.round(r() * 90);
  const top = `${10 + Math.round(r() * 55)}%`;
  const left = `${4 + Math.round(r() * 48)}%`;
  const d2 = Math.round(d * 0.55);

  return (
    <View style={[styles.paper, { overflow: 'hidden' }]}>
      {dateline ? <Text style={styles.dateline}>{dateline}</Text> : null}
      <Words body={body} hitRate={0.05} r={r} smudgeStyle={styles.smudgeStain} />

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: top as any,
          left: left as any,
          width: d,
          height: d,
          borderRadius: d / 2,
          borderWidth: 7,
          borderColor: 'rgba(120,74,38,0.30)',
          backgroundColor: 'rgba(150,102,58,0.10)',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: top as any,
          left: left as any,
          marginTop: Math.round(d * 0.34),
          marginLeft: Math.round(d * 0.5),
          width: d2,
          height: d2,
          borderRadius: d2 / 2,
          borderWidth: 4,
          borderColor: 'rgba(120,74,38,0.22)',
        }}
      />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* 5. crushed by the sorting machine — creases, text intact            */
/* ------------------------------------------------------------------ */
function Crushed({ body, dateline, r }: { body: string; dateline?: string; r: () => number }) {
  const creases = Array.from({ length: 6 }, () => ({
    top: `${4 + Math.round(r() * 88)}%`,
    rot: `${Math.round(r() * 40) - 20}deg`,
    light: r() < 0.5,
  }));

  return (
    <View style={[styles.paper, styles.paperCrushed, { overflow: 'hidden' }]}>
      {creases.map((c, i) => (
        <View
          key={i}
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: c.top as any,
            left: '-14%',
            width: '128%',
            height: c.light ? 3 : 4,
            backgroundColor: c.light ? 'rgba(255,255,255,0.9)' : 'rgba(43,38,32,0.18)',
            transform: [{ rotate: c.rot }],
          }}
        />
      ))}
      {dateline ? <Text style={styles.dateline}>{dateline}</Text> : null}
      <Text style={[styles.body, styles.bodyCrushed]}>{body}</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* 6. postmark over the text — franking ink across a corner            */
/* ------------------------------------------------------------------ */
function Postmarked({ body, dateline, r }: { body: string; dateline?: string; r: () => number }) {
  const rot = Math.round(r() * 44) - 22;
  const top = `${14 + Math.round(r() * 42)}%`;
  const left = `${16 + Math.round(r() * 30)}%`;

  return (
    <View style={[styles.paper, { overflow: 'hidden' }]}>
      {dateline ? <Text style={styles.dateline}>{dateline}</Text> : null}
      <Text style={styles.body}>{body}</Text>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: top as any,
          left: left as any,
          transform: [{ rotate: `${rot}deg` }],
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View style={styles.frankRing}>
          <View style={styles.frankRingInner}>
            <Text style={styles.frankText}>POSTE</Text>
            <Text style={styles.frankTextSmall}>PAID</Text>
          </View>
        </View>
        <View style={{ marginLeft: 6 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.frankWave} />
          ))}
        </View>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
const styles = StyleSheet.create({
  paper: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing(3),
    marginBottom: spacing(2),
    shadowColor: colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  paperDamp: { backgroundColor: '#EDE6D6' },
  paperCrushed: { backgroundColor: '#F0E9DC' },
  dateline: {
    fontFamily: fonts.typewriter,
    color: colors.inkFaded,
    fontSize: 13,
    textAlign: 'right',
    marginBottom: spacing(2),
  },
  body: { fontFamily: fonts.typewriter, fontSize: 16, lineHeight: 26, color: colors.ink },
  bodyCrushed: { color: '#403A32', letterSpacing: 0.3, opacity: 0.9 },

  inkRun: { color: '#4C5A6B', textShadowColor: 'rgba(76,90,107,0.6)', textShadowRadius: 3 },
  smudgeWater: {
    color: '#5A6675',
    opacity: 0.7,
    textShadowColor: 'rgba(90,102,117,0.85)',
    textShadowRadius: 4,
  },
  smudgeStain: { color: 'rgba(120,74,38,0.75)', textShadowColor: 'rgba(120,74,38,0.5)', textShadowRadius: 3 },

  bloom: {
    position: 'absolute',
    backgroundColor: 'rgba(108,124,142,0.13)',
    borderWidth: 2,
    borderColor: 'rgba(94,110,128,0.32)',
  },

  tornRow: { flexDirection: 'row', marginBottom: spacing(2) },
  tornPaper: { marginBottom: 0 },
  tornVoid: { flex: 0.5 },
  tornEdge: { position: 'absolute', top: 0, bottom: 0, width: 28 },

  biteZone: { position: 'absolute', width: 150, height: 120 },

  frankRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 3,
    borderColor: 'rgba(43,38,32,0.80)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frankRingInner: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: 'rgba(43,38,32,0.70)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frankText: { fontFamily: fonts.chrome, fontSize: 15, letterSpacing: 2, color: 'rgba(43,38,32,0.85)', fontWeight: '700' },
  frankTextSmall: { fontFamily: fonts.chrome, fontSize: 10, letterSpacing: 3, color: 'rgba(43,38,32,0.75)' },
  frankWave: {
    width: 140,
    height: 5,
    marginVertical: 4,
    borderRadius: 3,
    backgroundColor: 'rgba(43,38,32,0.70)',
  },
});
