import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toggleLanguage } from '../i18n';
import { useSession } from '../lib/session';
import { cardShadow, colors, fonts, radius, spacing } from '../ui/theme';

export function AppHeader({
  eyebrow, title, subtitle, subtitleIcon = 'calendar-clock',
  onBack, onRefresh, refreshing, onLanguage, onLogout,
  showLogout = true, compact = false, children, style,
}) {
  const { t, i18n } = useTranslation();
  const { signOut } = useSession();
  const insets = useSafeAreaInsets();
  const languageHandler = onLanguage ?? toggleLanguage;
  const logoutHandler = onLogout ?? signOut;

  return (
    <LinearGradient
      colors={[colors.primary, colors.primaryEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.header,
        compact && styles.headerCompact,
        {
          paddingTop: insets.top + (compact ? spacing.sm : spacing.lg),
          paddingBottom: compact ? spacing.md : spacing.xl,
        },
        style,
      ]}
    >
      <View style={styles.headerTop}>
        <View style={styles.headerStart}>
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('back')}
              onPress={onBack}
              style={({ pressed }) => [styles.backHit, pressed && styles.pressed]}
            >
              <View style={styles.backVisual}>
                <Icon
                  name={i18n.dir() === 'rtl' ? 'arrow-right' : 'arrow-left'}
                  size={18}
                  color="#FFFFFF"
                />
              </View>
            </Pressable>
          ) : null}
          <Text style={styles.eyebrow} numberOfLines={1}>{eyebrow ?? t('app')}</Text>
        </View>
        <View style={styles.headerActions}>
          {onRefresh ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('refresh')}
              onPress={onRefresh}
              style={({ pressed }) => [styles.headerHit, pressed && styles.pressed]}
            >
              <View style={styles.headerButtonVisual}>
                {refreshing
                  ? <ActivityIndicator color="#FFFFFF" size="small" />
                  : <Icon name="refresh" size={17} color="#FFFFFF" />}
              </View>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('otherLanguage')}
            onPress={languageHandler}
            style={({ pressed }) => [styles.languageHit, pressed && styles.pressed]}
          >
            <View style={styles.languageVisual}>
              <Icon name="translate" size={15} color="#FFFFFF" />
              <Text style={styles.languageText} numberOfLines={1}>{t('otherLanguage')}</Text>
            </View>
          </Pressable>
          {showLogout ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('logout')}
              onPress={logoutHandler}
              style={({ pressed }) => [styles.headerHit, pressed && styles.pressed]}
            >
              <View style={styles.headerButtonVisual}>
                <Icon name="logout" size={17} color="#FFFFFF" />
              </View>
            </Pressable>
          ) : null}
        </View>
      </View>

      <Text
        style={[styles.headerTitle, compact && styles.headerTitleCompact]}
        numberOfLines={2}
      >
        {title}
      </Text>

      {subtitle ? (
        <View style={[styles.headerMeta, compact && styles.headerMetaCompact]}>
          <Icon name={subtitleIcon} size={compact ? 14 : 16} color="rgba(255,255,255,0.88)" />
          <Text style={[styles.headerMetaText, compact && styles.headerMetaTextCompact]}>
            {subtitle}
          </Text>
        </View>
      ) : null}

      <View style={[styles.goldRule, compact && styles.goldRuleCompact]} />

      {children ? (
        <View style={[styles.headerExtra, compact && styles.headerExtraCompact]}>
          {children}
        </View>
      ) : null}
    </LinearGradient>
  );
}

export function SurfaceCard({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function AppScreen({
  title, subtitle, subtitleIcon, onBack, children, loading, onRefresh, footer,
  showLogout = true,
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader
        title={title}
        subtitle={subtitle}
        subtitleIcon={subtitleIcon}
        onBack={onBack}
        compact
        refreshing={loading}
        onRefresh={onRefresh}
        showLogout={showLogout}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? (
          <RefreshControl
            refreshing={Boolean(loading)}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined}
      >
        {children}
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          {footer}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  header: {
    paddingHorizontal: spacing.lg,
    borderBottomStartRadius: 26,
    borderBottomEndRadius: 26,
  },
  headerCompact: {
    borderBottomStartRadius: 20,
    borderBottomEndRadius: 20,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerStart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  backHit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backVisual: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  eyebrow: {
    flexShrink: 1,
    color: 'rgba(255,255,255,0.88)',
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerHit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonVisual: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  languageHit: {
    height: 44,
    justifyContent: 'center',
  },
  languageVisual: {
    height: 32,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  languageText: {
    color: '#FFFFFF',
    fontFamily: fonts.medium,
    fontSize: 11,
  },
  pressed: { opacity: 0.72 },
  headerTitle: {
    marginTop: spacing.lg,
    color: '#FFFFFF',
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 40,
  },
  headerTitleCompact: {
    marginTop: spacing.xs,
    fontSize: 20,
    lineHeight: 26,
  },
  headerMeta: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerMetaCompact: {
    marginTop: 2,
  },
  headerMetaText: {
    color: 'rgba(255,255,255,0.88)',
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  headerMetaTextCompact: {
    fontSize: 12,
  },
  goldRule: {
    marginTop: spacing.lg,
    width: 42,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  goldRuleCompact: {
    marginTop: spacing.xs + 2,
    width: 28,
    height: 2,
  },
  headerExtra: {
    marginTop: spacing.lg,
  },
  headerExtraCompact: {
    marginTop: spacing.sm,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    ...cardShadow,
  },
});
