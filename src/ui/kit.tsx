import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { WEB_APP } from '../lib/env';
import { C, F, PAD, R, S, TAGS } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) => <Ionicons name={name} size={size} color={color} />;

type TProps = TextProps & { v?: 'hero' | 'h1' | 'h2' | 'h3' | 'title' | 'num' | 'body' | 'label' | 'small'; color?: string };
export function T({ v = 'body', color, style, ...rest }: TProps) {
  return <Text {...rest} style={[t[v], color ? { color } : null, style]} />;
}

const t = StyleSheet.create({
  hero: { fontFamily: F.heavy, fontSize: 46, lineHeight: 46, color: C.white, letterSpacing: -1.2, textTransform: 'uppercase' },
  h1: { fontFamily: F.display, fontSize: 31, lineHeight: 37, color: C.text, letterSpacing: -0.6 },
  h2: { fontFamily: F.display, fontSize: 24, lineHeight: 30, color: C.text, letterSpacing: -0.3 },
  h3: { fontFamily: F.bodyMed, fontSize: 18, lineHeight: 23, color: C.text },
  title: { fontFamily: F.display, fontSize: 20, lineHeight: 25, color: C.text, letterSpacing: -0.2 },
  num: { fontFamily: F.display, fontSize: 40, lineHeight: 46, color: C.text, letterSpacing: -1 },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.text },
  label: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.muted },
  small: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.muted },
});

export function Card({ children, style, onPress, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tint?: string }) {
  const body = <View style={[k.card, tint ? { backgroundColor: tint } : null, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.8, transform: [{ scale: 0.99 }] }}>
      {body}
    </Pressable>
  );
}

type BtnProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'outline' | 'danger' | 'quiet' | 'light';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  small?: boolean;
  caps?: boolean;
};
/** Pill button. Primary is black with cream text, like the reference's "Add to Cart". */
export function Btn({ label, onPress, kind = 'primary', icon, style, disabled, small, caps }: BtnProps) {
  const fg = kind === 'primary' ? C.inkText : kind === 'danger' ? C.danger : kind === 'quiet' ? C.muted : kind === 'light' ? C.white : C.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        k.btn,
        small && k.btnSmall,
        kind === 'primary' && { backgroundColor: C.ink },
        kind === 'ghost' && { backgroundColor: C.surface2 },
        kind === 'outline' && { borderWidth: 1.5, borderColor: C.text },
        kind === 'light' && { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.85)' },
        kind === 'danger' && { backgroundColor: '#F6D7CF' },
        (pressed || disabled) && { opacity: disabled ? 0.35 : 0.82 },
        style,
      ]}>
      {icon ? <Icon name={icon} size={small ? 17 : 19} color={fg} /> : null}
      <Text style={[k.btnText, small && { fontSize: 15 }, caps && k.caps, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Round icon button (settings, bag, back, more in the reference). */
export function IconBtn({ icon, onPress, label, size = 52, dot, dark, style }: { icon: IconName; onPress: () => void; label: string; size?: number; dot?: boolean; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: dark ? C.ink : C.surface2, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.75 }, style]}>
      <Icon name={icon} size={Math.round(size * 0.42)} color={dark ? C.inkText : C.text} />
      {dot ? <View style={k.dot} /> : null}
    </Pressable>
  );
}

export function Chip({ label, on, onPress, icon }: { label: string; on?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [k.chip, on && { backgroundColor: C.ink, borderColor: C.ink }, pressed && { opacity: 0.8 }]} accessibilityState={{ selected: !!on }}>
      {icon ? <Icon name={icon} size={15} color={on ? C.inkText : C.text} /> : null}
      <Text style={[k.chipText, on && { color: C.inkText }]}>{label}</Text>
    </Pressable>
  );
}

/** Small coloured tag, like "Italian Pastry" / "Pair With Coffee" in the reference. */
export function Tag({ label, i = 0 }: { label: string; i?: number }) {
  const c = TAGS[i % TAGS.length];
  return (
    <View style={[k.tag, { backgroundColor: c.bg }]}>
      <Text style={[k.tagText, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

/** Label on the left, value on the right, in a soft rounded row ("Delivery Time ... 82 Mins"). */
export function InfoRow({ label, value, onPress, icon }: { label: string; value: ReactNode; onPress?: () => void; icon?: IconName }) {
  const body = (
    <View style={k.info}>
      <T style={{ fontFamily: F.body, fontSize: 16, color: C.muted, flex: 1 }}>{label}</T>
      {typeof value === 'string' ? <T style={{ fontFamily: F.bodyMed, fontSize: 16, flexShrink: 1, maxWidth: '62%', textAlign: 'right' }} numberOfLines={1}>{value}</T> : value}
      {icon ? <Icon name={icon} size={17} color={C.text} /> : null}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }} accessibilityRole="button">
      {body}
    </Pressable>
  ) : (
    body
  );
}

/** Web: no browser focus ring on fields (the pill style already shows focus by the caret). */
export const NO_RING = (Platform.OS === 'web' ? { outlineWidth: 0, outlineStyle: 'none' } : null) as unknown as ViewStyle;

/** Text field in the same soft pill style. */
export function Field({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <View style={{ gap: S(2) }}>
      {label ? <T style={{ fontFamily: F.bodyMed, fontSize: 15, color: C.text }}>{label}</T> : null}
      {children}
    </View>
  );
}
export function Input(props: TextInputProps & { big?: boolean }) {
  const { style, big, multiline, ...rest } = props;
  return <TextInput placeholderTextColor={C.faint} multiline={multiline} {...rest} style={[k.input, NO_RING, big && { height: 58, fontSize: 18 }, multiline && { height: 96, paddingTop: 14, textAlignVertical: 'top' }, style]} />;
}

/** Warm cream page with the reference's soft vertical fade. */
/**
 * Bottom safe-area padding. On the web it's 0: iOS 26 home-screen web apps already stop above the home bar
 * (that strip isn't drawn), so adding the inset again would float bars too high.
 */
export const bottomInset = (i: { bottom: number }) => (Platform.OS === 'web' ? 0 : i.bottom);

export function Paper({ to = C.bg, children }: { to?: string; children?: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.bg} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#paper)" />
      </Svg>
      {children}
    </View>
  );
}

export function Screen({ children, scroll = true, bottomPad = 130 }: { children: ReactNode; scroll?: boolean; bottomPad?: number }) {
  const insets = useSafeAreaInsets();
  const top = insets.top + S(WEB_APP ? 5 : 3);
  if (!scroll) return <View style={{ flex: 1, paddingTop: top }}>{children}</View>;
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: top, paddingBottom: bottomPad + bottomInset(insets), paddingHorizontal: PAD, gap: S(5) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

/**
 * Full-screen page that slides up over the tabs: back button, centred title, optional right button,
 * scrolling body, and an optional bottom bar (big value on the left, black pill on the right).
 */
export function Page({ open, onClose, title, right, children, footer, fade }: { open: boolean; onClose: () => void; title: string; right?: ReactNode; children: ReactNode; footer?: ReactNode; fade?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <Paper to={fade ? C.bg2 : C.bg}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[k.pageHead, { paddingTop: insets.top + S(WEB_APP ? 4 : 2) }]}>
            <IconBtn icon="arrow-back" label="Back" onPress={onClose} size={48} style={{ backgroundColor: 'transparent' }} />
            <T style={k.pageTitle} numberOfLines={1}>{title}</T>
            <View style={{ width: 48, alignItems: 'flex-end' }}>{right}</View>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: S(8), gap: S(5) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {footer ? <View style={[k.footer, { paddingBottom: Math.max(bottomInset(insets), S(4)) }]}>{footer}</View> : null}
        </KeyboardAvoidingView>
      </Paper>
    </Modal>
  );
}

/** Bottom sheet (cream) for short choices. */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode; full?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={k.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[k.sheet, { paddingBottom: bottomInset(insets) + S(5) }]}>
        <View style={k.grab} />
        {children}
      </View>
    </Modal>
  );
}

/** In-app confirm, since alert() is unavailable in some hosts. */
export function Confirm({ open, title, body, yes, no = 'Cancel', onYes, onClose, danger, stack }: { open: boolean; title: string; body?: string; yes: string; no?: string; onYes: () => void; onClose: () => void; danger?: boolean; stack?: boolean }) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={k.center}>
        <View style={k.dialog}>
          <T v="h2">{title}</T>
          {body ? <T v="label" style={{ marginTop: S(2) }}>{body}</T> : null}
          <View style={{ flexDirection: stack ? 'column-reverse' : 'row', gap: S(2), marginTop: S(6) }}>
            <Btn label={no} kind="ghost" onPress={onClose} style={stack ? undefined : { flex: 1 }} small />
            <Btn label={yes} kind={danger ? 'danger' : 'primary'} onPress={() => { onClose(); onYes(); }} style={stack ? undefined : { flex: 1 }} small />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Big text tabs with a superscript count ("Pastry & Coffee ²⁰   Salt Bread ²⁰"). */
export function BigTabs<V extends string>({ value, options, onChange }: { value: V; options: { id: V; label: string; count?: number }[]; onChange: (v: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAD }} contentContainerStyle={{ paddingHorizontal: PAD, gap: S(6), alignItems: 'flex-start' }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flexDirection: 'row', alignItems: 'flex-start' }} hitSlop={6}>
            <Text style={[k.bigTab, !on && { color: C.faint }]}>{o.label}</Text>
            {o.count != null ? <Text style={[k.sup, !on && { color: C.faint }]}>{o.count}</Text> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Kept for small two-way choices inside forms. */
export function Segment<V extends string>({ value, options, onChange }: { value: V; options: { id: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <View style={seg.wrap}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} style={[seg.item, on && seg.on]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[seg.text, on && { color: C.inkText }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T v="num" style={{ fontSize: 34, lineHeight: 40 }}>{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

/** Centered empty state with one action. */
export function Empty({ icon, title, body, action, onAction }: { icon: IconName; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: S(12), paddingHorizontal: S(6), gap: S(2) }}>
      <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', marginBottom: S(2) }}>
        <Icon name={icon} size={32} color={C.text} />
      </View>
      <T v="h2" style={{ textAlign: 'center' }}>{title}</T>
      <T v="label" style={{ textAlign: 'center' }}>{body}</T>
      {action && onAction ? <Btn label={action} onPress={onAction} small style={{ marginTop: S(4), paddingHorizontal: S(6) }} /> : null}
    </View>
  );
}

export const k = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.lg, padding: S(5) },
  btn: { minHeight: 58, borderRadius: R.pill, paddingHorizontal: S(6), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S(2) },
  btnSmall: { minHeight: 46, paddingHorizontal: S(4) },
  btnText: { fontFamily: F.bodyMed, fontSize: 17 },
  caps: { textTransform: 'uppercase', fontSize: 15, letterSpacing: 0.4, fontFamily: F.bodyBold },
  dot: { position: 'absolute', top: 12, right: 13, width: 8, height: 8, borderRadius: 4, backgroundColor: C.volt },
  chip: { paddingHorizontal: S(4), height: 40, borderRadius: R.pill, borderWidth: 1, borderColor: 'rgba(26,23,20,0.14)', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'transparent' },
  chipText: { fontFamily: F.bodyMed, fontSize: 15, color: C.text },
  tag: { paddingHorizontal: S(2.5), height: 28, borderRadius: 9, justifyContent: 'center' },
  tagText: { fontFamily: F.body, fontSize: 14 },
  info: { flexDirection: 'row', alignItems: 'center', gap: S(2), minHeight: 52, borderRadius: R.md, paddingHorizontal: S(4), backgroundColor: 'rgba(255,248,238,0.6)', borderWidth: 1, borderColor: 'rgba(40,28,10,0.05)' },
  input: { height: 54, borderRadius: R.md, backgroundColor: 'rgba(255,248,238,0.85)', borderWidth: 1, borderColor: 'rgba(40,28,10,0.08)', paddingHorizontal: S(4), color: C.text, fontFamily: F.body, fontSize: 17 },
  pageHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(2.5), paddingBottom: S(2), gap: S(2) },
  pageTitle: { flex: 1, textAlign: 'center', fontFamily: F.body, fontSize: 21, color: C.text, letterSpacing: -0.2 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: S(4), paddingHorizontal: PAD, paddingTop: S(3) },
  bigTab: { fontFamily: F.display, fontSize: 30, lineHeight: 36, color: C.text, letterSpacing: -0.6 },
  sup: { fontFamily: F.body, fontSize: 13, lineHeight: 15, color: C.text, marginLeft: 3, marginTop: 1 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(26,23,20,0.35)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '92%', backgroundColor: C.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: PAD + 2, paddingTop: S(2) },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(26,23,20,0.15)', marginBottom: S(4) },
  center: { flex: 1, backgroundColor: 'rgba(26,23,20,0.4)', alignItems: 'center', justifyContent: 'center', padding: S(6) },
  dialog: { width: '100%', maxWidth: 380, backgroundColor: C.bg, borderRadius: 28, padding: S(6) },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { height: 1, backgroundColor: C.line },
});

const seg = StyleSheet.create({
  wrap: { flexDirection: 'row', alignSelf: 'stretch', backgroundColor: C.surface2, borderRadius: R.pill, padding: 4 },
  item: { flex: 1, height: 44, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: C.ink },
  text: { fontFamily: F.bodyMed, fontSize: 15, color: C.muted },
});
