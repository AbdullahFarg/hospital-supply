import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DemoPanel } from '../components/demo-panel';
import { SupplyIllustration } from '../components/illustrations';
import { AppHeader, SurfaceCard } from '../components/shell';
import { Button, ErrorText, Input } from '../components/ui';
import { PASSWORD } from '../demo/server';
import { DEMO } from '../lib/api';
import { useSession } from '../lib/session';
import { colors, fonts, spacing } from '../ui/theme';

function Field({ label, children }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

export default function Login() {
  const { t } = useTranslation();
  const { signIn } = useSession();
  const insets = useSafeAreaInsets();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (name = username, secret = password) => {
    if (busy) return;
    if (!name.trim() || !secret) {
      setError('required');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(name.trim(), secret);
    } catch (err) {
      setError(err.code ?? 'internal_error');
      setBusy(false);
    }
  };

  const change = (setter) => (value) => {
    setter(value);
    if (error) setError(null);
  };

  return (
    <View style={styles.page}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + spacing.xl }]}
          keyboardShouldPersistTaps="handled"
        >
          <AppHeader
            eyebrow={t('login.portal')}
            title={t('app')}
            subtitle={t('login.subtitle')}
            subtitleIcon="package-variant-closed"
            showLogout={false}
            style={styles.header}
          >
            <SupplyIllustration />
          </AppHeader>

          <View style={styles.formWrap}>
            <SurfaceCard style={styles.formCard}>
              <View style={styles.formHeading}>
                <Text style={styles.formTitle}>{t('login.title')}</Text>
                <Text style={styles.formHint}>{t('login.hint')}</Text>
              </View>

              <Field label={t('login.username')}>
                <Input
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="username"
                  editable={!busy}
                  returnKeyType="next"
                  value={username}
                  onChangeText={change(setUsername)}
                />
              </Field>

              <Field label={t('login.password')}>
                <Input
                  autoComplete="current-password"
                  editable={!busy}
                  returnKeyType="go"
                  secureTextEntry
                  value={password}
                  onChangeText={change(setPassword)}
                  onSubmitEditing={() => submit()}
                />
              </Field>

              <ErrorText code={error} />

              <Button
                title={t('login.submit')}
                loading={busy}
                onPress={() => submit()}
              />
            </SurfaceCard>
            {DEMO ? <DemoPanel disabled={busy} onPick={(name) => submit(name, PASSWORD)} /> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },
  header: { paddingBottom: spacing.xl * 2 },
  formWrap: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    marginTop: -spacing.xl,
  },
  formCard: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  formHeading: { gap: 4 },
  formTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 28,
  },
  formHint: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  field: { gap: 6 },
  label: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
});
