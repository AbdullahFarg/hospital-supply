import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { colors, fonts, radius, spacing } from '../ui/theme';
import { AppScreen, SurfaceCard } from './shell';

export { colors };

export function Button({
  title, onPress, kind = 'primary', disabled, loading, icon,
}) {
  const outline = kind === 'outline';
  const danger = kind === 'danger';
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        outline && styles.outline,
        danger && styles.danger,
        !outline && !danger && styles.primary,
        pressed && styles.pressed,
        inactive && styles.inactive,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={outline ? colors.primary : '#FFFFFF'} size="small" />
      ) : (
        <>
          {icon ? (
            <Icon
              name={icon}
              size={18}
              color={outline ? colors.primary : '#FFFFFF'}
            />
          ) : null}
          <Text style={[styles.buttonText, outline && styles.outlineText]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Input({
  style, onFocus, onBlur, ...props
}) {
  const { i18n } = useTranslation();
  const [focused, setFocused] = useState(false);
  // TextInput on web does not resolve `start` against the RTL document, so
  // align the value and placeholder to the active writing direction explicitly.
  const textAlign = i18n.dir() === 'rtl' ? 'right' : 'left';
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[styles.input, focused && styles.inputFocus, { textAlign }, style]}
    />
  );
}

export const Card = ({ children, style }) => <SurfaceCard style={style}>{children}</SurfaceCard>;
export const Row = ({ children }) => <View style={styles.row}>{children}</View>;
export const Title = ({ children }) => <Text style={styles.title}>{children}</Text>;
export const Muted = ({ children }) => <Text style={styles.muted}>{children}</Text>;
export const Alert = ({ children }) => <Text style={styles.alert}>{children}</Text>;

export function ErrorText({ code }) {
  const { t } = useTranslation();
  if (!code) return null;
  return (
    <View style={styles.errorBanner} accessibilityRole="alert">
      <Icon name="alert-circle-outline" size={18} color={colors.danger} />
      <Text style={styles.errorText}>
        {t(`error.${code}`, { defaultValue: t('error.internal_error') })}
      </Text>
    </View>
  );
}

export function Screen({
  title, subtitle, onBack, children, loading, onRefresh, footer,
}) {
  return (
    <AppScreen
      title={title}
      subtitle={subtitle}
      onBack={onBack}
      loading={loading}
      onRefresh={onRefresh}
      footer={footer}
    >
      {children}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    minWidth: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primary: { backgroundColor: colors.primary },
  danger: { backgroundColor: colors.danger },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  pressed: { opacity: 0.8 },
  inactive: { opacity: 0.45 },
  buttonText: {
    color: '#FFFFFF',
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  outlineText: { color: colors.primary },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  inputFocus: { borderColor: colors.primary },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 24,
  },
  muted: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  alert: {
    color: colors.danger,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSurface,
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
});
