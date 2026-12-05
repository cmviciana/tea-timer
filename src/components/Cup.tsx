import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import type { Theme } from '../lib/theme';

interface Props {
  size: number;
  liquor: string;
  /** 0 to 1 through the current steep. */
  progress: number;
  started: boolean;
  clock: string;
  label: string;
  theme: Theme;
}

// Fixed leaf positions (angle, distance as a share of the liquor radius, size, rotation).
const LEAVES = [
  [0.3, 0.72, 0.13, 60],
  [1.2, 0.8, 0.11, 140],
  [2.1, 0.68, 0.15, 20],
  [3.0, 0.78, 0.12, 100],
  [3.9, 0.7, 0.14, 170],
  [4.8, 0.82, 0.11, 40],
  [5.6, 0.66, 0.13, 120],
];

/** A gaiwan seen from above: the rim ring is the progress, the liquor darkens as it steeps. */
export function Cup({ size, liquor, progress, started, clock, label, theme }: Props) {
  const c = size / 2;
  const R = c - 6;
  const ringR = R * 0.94;
  const ringW = R * 0.06;
  const r = R * 0.74;
  const ri = r * 0.88;
  const circ = 2 * Math.PI * ringR;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size }} accessibilityRole="timer" accessibilityLabel={`${label}, ${clock} left`}>
      <Svg width={size} height={size}>
        <Circle cx={c + R * 0.04} cy={c + R * 0.06} r={R} fill="#0b1a12" opacity={0.12} />
        <Circle cx={c} cy={c} r={R} fill={theme.porcelain} stroke={theme.porcelainEdge} strokeWidth={2} />
        <Circle cx={c} cy={c} r={ringR} fill="none" stroke={theme.tray} strokeWidth={ringW} />
        <Circle
          cx={c}
          cy={c}
          r={ringR}
          fill="none"
          stroke={theme.red}
          strokeWidth={ringW}
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={circ * (1 - p)}
          transform={`rotate(-90 ${c} ${c})`}
        />
        <Circle cx={c + r * 0.03} cy={c + r * 0.04} r={r} fill="#0b1a12" opacity={0.1} />
        <Circle cx={c} cy={c} r={r} fill={theme.porcelain} stroke={theme.porcelainEdge} strokeWidth={3} />
        <Circle cx={c} cy={c} r={ri} fill={liquor} opacity={0.15} />
        <Circle cx={c} cy={c} r={ri} fill={liquor} opacity={started ? 0.25 + 0.75 * p : 0.08} />
        <G opacity={0.7}>
          {LEAVES.map(([a, d, k, rot], i) => {
            const x = c + Math.cos(a) * d * ri;
            const y = c + Math.sin(a) * d * ri;
            const s = k * ri;
            return (
              <Path
                key={i}
                d={`M${-s},0 Q0,${-s * 0.55} ${s},0 Q0,${s * 0.55} ${-s},0Z M${-s},0 L${s},0`}
                transform={`translate(${x} ${y}) rotate(${rot})`}
                fill="#4a5d1c"
                stroke="#2a350f"
                strokeWidth={1}
              />
            );
          })}
        </G>
        <Circle cx={c} cy={c} r={ri * 0.56} fill={theme.porcelain} opacity={0.92} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        <Text style={[styles.clock, { color: '#1b211d', fontSize: Math.max(30, ri * 0.36) }]}>{clock}</Text>
        <Text style={[styles.label, { color: '#4d5751', fontSize: Math.max(13, ri * 0.1) }]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  clock: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { fontWeight: '600', marginTop: 2 },
});
