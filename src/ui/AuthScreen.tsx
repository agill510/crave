import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CAN_SKIP } from '../lib/cloud';
import { SignInForm } from './Account';
import { Paper, T, bottomInset } from './kit';
import { Logo } from './Logo';
import { C, F, PAD, S } from './theme';

/** First screen, laid out like Rep and Stub: the logo and a line about the app, then "Create your account" with a small Sign in link. */
export function AuthScreen({ onSkip }: { onSkip?: () => void }) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  // Set when sign-up finds the email already has an account: Sign in opens on the code step for it.
  const [handoff, setHandoff] = useState<string | null>(null);
  const up = mode === 'signup';
  return (
    <Paper to={C.bg2}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: PAD + S(1), paddingTop: insets.top + S(12), paddingBottom: bottomInset(insets) + S(6), gap: S(10) }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: S(6) }}>
            <Logo size={88} />
            <T v="h1" style={{ fontSize: 40, lineHeight: 46, letterSpacing: -0.8 }}>Every great bite, remembered.</T>
            <T v="label" style={{ fontSize: 17, lineHeight: 24 }}>Save the places you love, rate every dish, keep a list of spots to try, and see your year in food.</T>
          </View>
          <View style={{ gap: S(3) }}>
            <T v="h2">{up ? 'Create your account' : 'Welcome back'}</T>
            <SignInForm key={mode} mode={mode} email0={up ? null : handoff} onTaken={(e) => { setHandoff(e); setMode('signin'); }} />
            <Pressable onPress={() => { setHandoff(null); setMode(up ? 'signin' : 'signup'); }} style={{ alignSelf: 'center', padding: S(2) }} accessibilityRole="button">
              <T v="small" style={{ fontSize: 14 }}>
                {up ? 'Already have an account? ' : 'New here? '}
                <T v="small" style={{ fontSize: 14, color: C.text, fontFamily: F.bodyBold, textDecorationLine: 'underline' }}>{up ? 'Sign in' : 'Create one'}</T>
              </T>
            </Pressable>
            {CAN_SKIP && onSkip && up ? (
              <Pressable onPress={onSkip} style={{ alignSelf: 'center', padding: S(2) }} accessibilityRole="button">
                <T v="small">Skip for now</T>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Paper>
  );
}
