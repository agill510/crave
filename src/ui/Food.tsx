import { Image, type ImageSource } from 'expo-image';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from './kit';
import { C } from './theme';

/** Bundled cut-out food stickers (sample data and the preview). Stored in state as "demo:<name>". */
const DEMO: Record<string, ImageSource> = {
  biryani: require('../../assets/food/biryani.png'),
  ramen: require('../../assets/food/ramen.png'),
  tacos: require('../../assets/food/tacos.png'),
  pizza: require('../../assets/food/pizza.png'),
  burger: require('../../assets/food/burger.png'),
  dumplings: require('../../assets/food/dumplings.png'),
  croissant: require('../../assets/food/croissant.png'),
  galbi: require('../../assets/food/galbi.png'),
};

export const isCutout = (p?: string | null) => !!p && p.startsWith('demo:');
const source = (p: string): ImageSource => (isCutout(p) ? DEMO[p.slice(5)] : { uri: p });

/** An icon for places and dishes without a photo, picked from the cuisine. */
export function cuisineIcon(c?: string): IconName {
  const s = (c ?? '').toLowerCase();
  if (/pizza|italian/.test(s)) return 'pizza-outline';
  if (/burger|american|diner/.test(s)) return 'fast-food-outline';
  if (/caf|coffee|tea|bakery|brunch/.test(s)) return 'cafe-outline';
  if (/dessert|ice|sweet/.test(s)) return 'ice-cream-outline';
  if (/sushi|seafood|fish|poke/.test(s)) return 'fish-outline';
  if (/bbq|steak|grill/.test(s)) return 'flame-outline';
  if (/vegan|vegetarian|salad/.test(s)) return 'leaf-outline';
  if (/bar|pub|beer/.test(s)) return 'beer-outline';
  if (/wine/.test(s)) return 'wine-outline';
  return 'restaurant-outline';
}

/**
 * The reference's white-outlined food "sticker".
 * - Bundled cut-outs already carry their outline, so they're drawn as they are.
 * - Your own photos become a rounded square with a thick white border and a slight tilt.
 * - No photo: a white-ringed disc with a cuisine icon.
 */
export function Food({ photo, size, tilt = -4, icon = 'restaurant-outline', tint = C.surface, style }: { photo?: string | null; size: number; tilt?: number; icon?: IconName; tint?: string; style?: StyleProp<ViewStyle> }) {
  if (photo && isCutout(photo)) return <Image source={source(photo)} style={[{ width: size, height: size }, style as object]} contentFit="contain" />;
  const shadow = { shadowColor: '#5A3A10', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 };
  if (photo) {
    const s = size * 0.86;
    return (
      <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
        <View style={[{ width: s, height: s, borderRadius: s * 0.16, backgroundColor: C.white, padding: Math.max(4, s * 0.035), transform: [{ rotate: `${tilt}deg` }] }, shadow]}>
          <Image source={source(photo)} style={{ flex: 1, borderRadius: s * 0.13 }} contentFit="cover" />
        </View>
      </View>
    );
  }
  const d = size * 0.72;
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <View style={[{ width: d, height: d, borderRadius: d / 2, backgroundColor: tint, borderWidth: Math.max(4, d * 0.05), borderColor: C.white, alignItems: 'center', justifyContent: 'center' }, shadow]}>
        <Icon name={icon} size={d * 0.42} color={C.text} />
      </View>
    </View>
  );
}

/** Small square thumbnail for rows. */
export function FoodThumb({ photo, size = 64, icon = 'restaurant-outline', tint = C.surface2 }: { photo?: string | null; size?: number; icon?: IconName; tint?: string }) {
  if (photo && isCutout(photo)) return <Image source={source(photo)} style={{ width: size, height: size }} contentFit="contain" />;
  if (photo) return <Image source={source(photo)} style={{ width: size, height: size, borderRadius: size * 0.28, borderWidth: 3, borderColor: C.white }} contentFit="cover" />;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size * 0.42} color={C.text} />
    </View>
  );
}
