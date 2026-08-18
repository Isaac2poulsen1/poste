// Poste — the globe (SPEC §4)
//
// A deliberately un-photoreal Earth: aged-map blue-grey sea, engraved
// parchment coastlines, faint graticule, and a great-circle arc lifted off
// the surface for the letter in flight. One react-three-fiber component for
// web, iOS and Android — the Canvas import is swapped per platform by
// ./canvas(.native).ts.

import { useMemo, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { Canvas, useFrame } from './canvas';
import { colors, fonts, spacing } from '../../theme';
import COASTLINES from '../../../assets/coastlines.json';

const SEA = '#7C8D99';
const LAND_LINE = '#EFE6D2';
const GRATICULE = '#9DAEB8';

export type Endpoint = { lat: number; lng: number; label: string };
export type ArcStyle = 'regular' | 'priority' | 'express' | 'registered' | 'lost';

const ARC_COLOR: Record<ArcStyle, string> = {
  regular: '#EFE6D2',
  priority: '#EFE6D2',
  express: '#C9A227', // solid gold
  registered: '#B23A2E', // red
  lost: '#8A8175',
};

/* ---------------- geometry helpers ---------------- */

function toVec3(lat: number, lng: number, r = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

function coastlineGeometry() {
  const pts: number[] = [];
  for (const ring of COASTLINES as [number, number][][]) {
    for (let i = 0; i < ring.length - 1; i++) {
      const a = toVec3(ring[i][1], ring[i][0], 1.003);
      const b = toVec3(ring[i + 1][1], ring[i + 1][0], 1.003);
      // skip the seam where a ring wraps the antimeridian
      if (Math.abs(ring[i][0] - ring[i + 1][0]) > 180) continue;
      pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

function graticuleGeometry() {
  const pts: number[] = [];
  const seg = (a: THREE.Vector3, b: THREE.Vector3) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let lng = -180; lng < 180; lng += 5) {
      seg(toVec3(lat, lng, 1.001), toVec3(lat, lng + 5, 1.001));
    }
  }
  for (let lng = -180; lng < 180; lng += 30) {
    for (let lat = -85; lat < 85; lat += 5) {
      seg(toVec3(lat, lng, 1.001), toVec3(lat + 5, lng, 1.001));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

/** Great-circle points, lifted off the surface — higher for longer hops. */
function arcPoints(from: Endpoint, to: Endpoint, steps = 96) {
  const a = toVec3(from.lat, from.lng);
  const b = toVec3(to.lat, to.lng);
  let omega = a.angleTo(b);
  const lift = 0.05 + (omega / Math.PI) * 0.22;
  const out: THREE.Vector3[] = [];

  // Near-antipodal routes (Sydney↔London is ~170°) have no well-defined
  // shortest path; lerp-and-normalise collapses there and the arc leaps
  // across the sphere. Proper slerp is stable, and for the truly antipodal
  // case we pick an arbitrary but consistent great circle through a pole.
  let axisB = b;
  if (omega > Math.PI - 1e-4) {
    const ref = Math.abs(a.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    axisB = new THREE.Vector3().crossVectors(a, ref).normalize().cross(a).negate().normalize();
    omega = Math.PI - 1e-4;
  }
  const sinO = Math.sin(omega);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p =
      sinO < 1e-6
        ? a.clone()
        : a
            .clone()
            .multiplyScalar(Math.sin((1 - t) * omega) / sinO)
            .addScaledVector(axisB, Math.sin(t * omega) / sinO);
    p.normalize().multiplyScalar(1 + Math.sin(t * Math.PI) * lift);
    out.push(p);
  }
  return out;
}

/* ---------------- scene ---------------- */

function Scene({
  from,
  to,
  style,
  progress,
}: {
  from: Endpoint;
  to: Endpoint;
  style: ArcStyle;
  progress?: number;
}) {
  const spin = useRef<THREE.Group>(null);

  const { sea, coast, grat, arc, pins, marker, tiltX, spinY } = useMemo(() => {
    const sea = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 64),
      new THREE.MeshLambertMaterial({ color: SEA }),
    );

    const coast = new THREE.LineSegments(
      coastlineGeometry(),
      new THREE.LineBasicMaterial({ color: LAND_LINE, transparent: true, opacity: 0.95 }),
    );
    const grat = new THREE.LineSegments(
      graticuleGeometry(),
      new THREE.LineBasicMaterial({ color: GRATICULE, transparent: true, opacity: 0.35 }),
    );

    const pts = arcPoints(from, to);
    const arcGeom = new THREE.BufferGeometry().setFromPoints(pts);
    const dashed = style === 'regular' || style === 'priority' || style === 'lost';
    const arcMat = dashed
      ? new THREE.LineDashedMaterial({
          color: ARC_COLOR[style],
          dashSize: 0.035,
          gapSize: 0.025,
          transparent: true,
          opacity: style === 'lost' ? 0.5 : 0.95,
        })
      : new THREE.LineBasicMaterial({ color: ARC_COLOR[style] });
    const arc = new THREE.Line(arcGeom, arcMat);
    if (dashed) arc.computeLineDistances();

    const pinMat = new THREE.MeshBasicMaterial({ color: '#B23A2E' });
    const pins = new THREE.Group();
    for (const e of [from, to]) {
      const p = toVec3(e.lat, e.lng, 1.0);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 16), pinMat);
      head.position.copy(p).multiplyScalar(1.045);
      const stalk = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          p.clone(),
          p.clone().multiplyScalar(1.045),
        ]),
        new THREE.LineBasicMaterial({ color: '#B23A2E' }),
      );
      pins.add(head, stalk);
    }

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#C9A227' }),
    );
    marker.visible = false;

    // face the middle of the route
    // Rotate so the middle of the route faces the camera (+Z).
    // A point at longitude L sits at XZ-angle -L; a Y-rotation of θ moves an
    // XZ-angle α to α - θ, so θ = -L - π/2 brings it to +Z. The X tilt is
    // then simply the mid-latitude.
    const mid = pts[Math.floor(pts.length / 2)].clone().normalize();
    const midLat = Math.asin(mid.y);
    const midLng = Math.atan2(-mid.z, mid.x);

    return {
      sea, coast, grat, arc, pins, marker,
      tiltX: midLat,
      spinY: -midLng - Math.PI / 2,
    };
  }, [from.lat, from.lng, to.lat, to.lng, style]);

  const points = useMemo(() => arcPoints(from, to), [from.lat, from.lng, to.lat, to.lng]);

  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.055;
    if (progress != null && progress >= 0 && progress <= 1) {
      const i = Math.min(points.length - 1, Math.round(progress * (points.length - 1)));
      marker.position.copy(points[i]);
      marker.visible = true;
    } else {
      marker.visible = false;
    }
  });

  return (
    <>
      <ambientLight intensity={1.7} />
      <directionalLight position={[3, 2, 4]} intensity={0.8} />
      <group rotation={[tiltX, 0, 0]}>
        <group ref={spin} rotation={[0, spinY, 0]}>
          <primitive object={sea} />
          <primitive object={grat} />
          <primitive object={coast} />
          <primitive object={arc} />
          <primitive object={pins} />
          <primitive object={marker} />
        </group>
      </group>
    </>
  );
}

/* ---------------- public component ---------------- */

export function Globe({
  from,
  to,
  style = 'regular',
  progress,
  height = 260,
}: {
  from: Endpoint;
  to: Endpoint;
  style?: ArcStyle;
  progress?: number;
  height?: number;
}) {
  return (
    <View style={[styles.wrap, { height }]}>
      <Canvas camera={{ position: [0, 0, 2.9], fov: 45 }} gl={{ antialias: true }}>
        <color attach="background" args={['#2A3038']} />
        <Scene from={from} to={to} style={style} progress={progress} />
      </Canvas>
      <View style={styles.legend} pointerEvents="none">
        <Text style={styles.legendText}>{from.label.toUpperCase()}</Text>
        <Text style={styles.legendArrow}>→</Text>
        <Text style={styles.legendText}>{to.label.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: '#2A3038',
    marginBottom: spacing(1.5),
    overflow: 'hidden',
  },
  legend: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing(1),
    paddingVertical: spacing(0.75),
    backgroundColor: 'rgba(20,24,29,0.55)',
  },
  legendText: { fontFamily: fonts.chrome, fontSize: 10, letterSpacing: 2, color: '#EFE6D2' },
  legendArrow: { fontFamily: fonts.chrome, fontSize: 11, color: colors.stampGold },
});
