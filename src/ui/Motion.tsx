import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

const native = Platform.OS !== 'web';

/**
 * Fades its children in while sliding them a little from the side (dir 1 = from the right, -1 = from the left, 0 = up).
 * Give it a new key to play again, e.g. key={tab}.
 */
export function Enter({ dir = 1, distance = 28, duration = 280, style, children }: { dir?: number; distance?: number; duration?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [v, duration]);
  const off = v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  const transform = dir === 0 ? [{ translateY: off }] : [{ translateX: Animated.multiply(off, dir) }];
  return <Animated.View style={[{ opacity: v, transform }, style]}>{children}</Animated.View>;
}
