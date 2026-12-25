import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { C } from './theme';

/**
 * Crave mark: one solid round plate with a bite taken out of its top-right edge, in a single colour
 * (ink on a warm cream tile, like the app icon). The bite is three scallops cut in the tile colour. No letters.
 */
export const TILE = '#FFE9C7';
export const PLATE = { cx: 150, cy: 154, r: 96 };
export const BITES = [
  [174, 65],
  [209, 84],
  [233, 115],
] as const;
export const BITE_R = 30;

export function Logo({ size = 108, bare }: { size?: number; bare?: boolean }) {
  const id = `crave${useId().replace(/:/g, '')}`;
  const cut = bare ? C.bg : TILE;
  // Ink plate on warm cream with the icon's faint fade; the plate sits 6 units higher than the old drawing, like the icon.
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" accessibilityLabel="Crave logo">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFEACA" />
          <Stop offset="0.5" stopColor={TILE} />
          <Stop offset="1" stopColor="#EEDABA" />
        </LinearGradient>
      </Defs>
      {bare ? null : <Rect width={300} height={300} rx={90} fill={`url(#${id})`} />}
      <Circle cx={PLATE.cx} cy={PLATE.cy} r={PLATE.r} fill={C.ink} />
      {BITES.map(([x, y]) => (
        <Circle key={x} cx={x} cy={y} r={BITE_R} fill={cut} />
      ))}
    </Svg>
  );
}

/** Line-drawn mascot for the landing screen (like the reference's croissant doodle): a ramen bowl with chopsticks, steam and a smile. */
export function Doodle({ size = 96, color = '#FFFFFF' }: { size?: number; color?: string }) {
  const p = { stroke: color, strokeWidth: 5, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size * 0.8} viewBox="0 0 150 120" accessibilityLabel="Crave doodle">
      <Path d="M22 62 H128 C126 92 104 110 75 110 C46 110 24 92 22 62 Z" {...p} />
      <Path d="M58 118 H92" {...p} />
      <Path d="M92 52 L136 14 M100 54 L142 22" {...p} />
      <Path d="M52 48 C44 40 56 34 48 24 M72 46 C64 36 78 30 70 18" {...p} />
      <Circle cx={60} cy={80} r={3.5} fill={color} />
      <Circle cx={90} cy={80} r={3.5} fill={color} />
      <Path d="M66 90 C71 96 79 96 84 90" {...p} />
      <Path d="M10 30 L16 36 M6 46 L14 46 M18 18 L20 26" {...p} strokeWidth={4} />
    </Svg>
  );
}
