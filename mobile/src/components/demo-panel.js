// Shown on the sign-in screen of the offline demo build only.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';
import { resetDemo } from '../demo/server';
import { colors, fonts, spacing } from '../ui/theme';
import { SurfaceCard } from './shell';
import { Button, Muted } from './ui';

const accounts = [
  ['requester', 'nurse.er', 'account-heart-outline'],
  ['approver', 'head.er', 'check-decagram-outline'],
  ['storekeeper', 'store', 'package-variant-closed'],
  ['manager', 'manager', 'chart-box-outline'],
];

export function DemoPanel({ onPick, disabled }) {
  const { t } = useTranslation();
  const [step, setStep] = useState('idle');

  const reset = async () => {
    if (step !== 'confirm') return setStep('confirm');
    await resetDemo();
    setStep('done');
  };

  return (
    <SurfaceCard style={styles.card}>
      <Text style={styles.title}>{t('demo.title')}</Text>
      <Muted>{t('demo.hint')}</Muted>
      {accounts.map(([role, username, icon]) => (
        <Button
          key={role}
          kind="outline"
          icon={icon}
          title={t(`demo.${role}`)}
          disabled={disabled}
          onPress={() => onPick(username)}
        />
      ))}
      <Button
        kind={step === 'confirm' ? 'danger' : 'outline'}
        icon="restore"
        title={t(step === 'confirm' ? 'demo.confirm' : 'demo.reset')}
        disabled={disabled}
        onPress={reset}
      />
      {step === 'done' ? <Muted>{t('demo.done')}</Muted> : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.lg, gap: spacing.md },
  title: { color: colors.text, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
});
