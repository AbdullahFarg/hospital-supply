import { useTranslation } from 'react-i18next';
import {
  Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toggleLanguage } from '../i18n';
import { useSession } from '../lib/session';

export const colors = {
  primary: '#0f6e8c', danger: '#b3261e', muted: '#667085',
  bg: '#f4f6f8', card: '#ffffff', border: '#d6dbe1',
};

export function Button({ title, onPress, kind = 'primary', disabled }) {
  const outline = kind === 'outline';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: outline ? 'transparent' : kind === 'danger' ? colors.danger : colors.primary },
        outline && styles.outline,
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text style={[styles.buttonText, outline && { color: colors.primary }]}>{title}</Text>
    </Pressable>
  );
}

export const Input = (props) => (
  <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.input, props.style]} />
);

export const Card = ({ children }) => <View style={styles.card}>{children}</View>;
export const Row = ({ children }) => <View style={styles.row}>{children}</View>;
export const Title = ({ children }) => <Text style={styles.title}>{children}</Text>;
export const Muted = ({ children }) => <Text style={styles.muted}>{children}</Text>;
export const Alert = ({ children }) => <Text style={styles.alert}>{children}</Text>;

export function ErrorText({ code }) {
  const { t } = useTranslation();
  if (!code) return null;
  return <Alert>{t(`error.${code}`, { defaultValue: t('error.internal_error') })}</Alert>;
}

export function Screen({ title, children, loading, onRefresh, footer }) {
  const { t } = useTranslation();
  const { user, signOut } = useSession();
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.heading}>{title}</Text>
        <Row>
          <Button kind="outline" title={t('otherLanguage')} onPress={toggleLanguage} />
          {user && <Button kind="outline" title={t('logout')} onPress={signOut} />}
        </Row>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh && <RefreshControl refreshing={Boolean(loading)} onRefresh={onRefresh} />
        }
      >
        {onRefresh && <Button kind="outline" title={t('refresh')} onPress={onRefresh} />}
        {children}
      </ScrollView>
      {footer && <View style={styles.footer}>{footer}</View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { padding: 12, gap: 8, backgroundColor: colors.card },
  heading: { fontSize: 22, fontWeight: '700' },
  content: { padding: 12, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { padding: 12, backgroundColor: colors.card },
  card: {
    backgroundColor: colors.card, borderRadius: 12, padding: 12, gap: 8,
    borderWidth: 1, borderColor: colors.border,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '600' },
  muted: { color: colors.muted },
  alert: { color: colors.danger, fontWeight: '600' },
  button: {
    minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  outline: { borderWidth: 1, borderColor: colors.primary },
  buttonText: { color: '#fff', fontWeight: '600' },
  input: {
    minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 10,
    paddingHorizontal: 12, backgroundColor: colors.card,
  },
});
