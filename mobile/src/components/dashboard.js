import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cardShadow, colors, fonts, radius, spacing, tones } from '../ui/theme';

export function DashboardHeader({
  period, refreshing, onRefresh, onLanguage, onLogout,
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={[colors.primary, colors.primaryEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + spacing.lg }]}
    >
      <View style={styles.headerTop}>
        <Text style={styles.eyebrow} numberOfLines={1}>{t('app')}</Text>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('refresh')}
            onPress={onRefresh}
            style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
          >
            {refreshing
              ? <ActivityIndicator color="#FFFFFF" size="small" />
              : <Icon name="refresh" size={18} color="#FFFFFF" />}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('otherLanguage')}
            onPress={onLanguage}
            style={({ pressed }) => [styles.languageButton, pressed && styles.pressed]}
          >
            <Icon name="translate" size={16} color="#FFFFFF" />
            <Text style={styles.languageText} numberOfLines={1}>{t('otherLanguage')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('logout')}
            onPress={onLogout}
            style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
          >
            <Icon name="logout" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <Text style={styles.headerTitle}>{t('role.manager')}</Text>

      <View style={styles.headerMeta}>
        <Icon name="calendar-clock" size={16} color="rgba(255,255,255,0.88)" />
        <Text style={styles.headerMetaText}>
          {t('dashboard.period', { count: period })}
        </Text>
      </View>

      <View style={styles.goldRule} />
    </LinearGradient>
  );
}

export function KpiCard({ icon, label, value, note, tone = 'primary' }) {
  const palette = tones[tone];
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.iconTile, { backgroundColor: palette.surface }]}>
        <Icon name={icon} size={18} color={palette.color} />
      </View>
      <Text style={styles.kpiLabel} numberOfLines={2}>{label}</Text>
      <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {note ? <Text style={styles.kpiNote} numberOfLines={2}>{note}</Text> : null}
    </View>
  );
}

export function SectionCard({
  icon, title, hint, tone = 'primary', children,
}) {
  const palette = tones[tone];
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIcon, { backgroundColor: palette.surface }]}>
          <Icon name={icon} size={20} color={palette.color} />
        </View>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

export function EmptyState() {
  const { t } = useTranslation();
  return (
    <View style={styles.empty}>
      <Icon name="package-variant-closed" size={22} color={colors.muted} />
      <Text style={styles.emptyText}>{t('empty')}</Text>
    </View>
  );
}

export function ErrorBanner({ message }) {
  return (
    <View style={styles.errorBanner}>
      <Icon name="alert-circle-outline" size={18} color={colors.danger} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function BarRow({
  label, value, ratio, tone = 'primary',
}) {
  const palette = tones[tone];
  const width = `${Math.max(0, Math.min(1, ratio || 0)) * 100}%`;
  return (
    <View style={styles.barRow}>
      <View style={styles.barRowTop}>
        <Text style={styles.barRowLabel} numberOfLines={1}>{label}</Text>
        <Text style={styles.barRowValue} numberOfLines={1}>{value}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width, backgroundColor: palette.color }]} />
      </View>
    </View>
  );
}

function dayLabel(day, isToday, t) {
  if (isToday) return t('dashboard.todayShort');
  const date = new Date(`${day}T00:00:00`);
  return Number.isNaN(date.getTime()) ? day.slice(5) : String(date.getDate());
}

export function DailyChart({ daily }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...daily.map((day) => day.requests));

  return (
    <View style={styles.chart}>
      {daily.map((day, index) => {
        const isToday = index === daily.length - 1;
        const height = day.requests === 0
          ? 3
          : Math.max(6, Math.round((day.requests / max) * 92));
        const showLabel = index % 3 === 0 || isToday;
        return (
          <View key={day.day} style={styles.chartColumn}>
            <Text style={[styles.chartValue, isToday && styles.chartValueToday]}>
              {day.requests}
            </Text>
            <View
              style={[
                styles.chartBar,
                {
                  height,
                  backgroundColor: isToday ? colors.primaryEnd : colors.primary,
                  opacity: isToday ? 1 : 0.78,
                },
              ]}
            />
            <Text style={styles.chartLabel} numberOfLines={1}>
              {showLabel ? dayLabel(day.day, isToday, t) : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function AlertRow({
  icon, label, meta, badge, tone = 'warning', badgeIcon,
}) {
  const palette = tones[tone];
  const statusIcon = badgeIcon ?? (tone === 'danger' ? 'alert-circle-outline' : 'clock-outline');
  return (
    <View style={styles.alertRow}>
      <View style={[styles.alertIcon, { backgroundColor: palette.surface }]}>
        <Icon name={icon} size={18} color={palette.color} />
      </View>
      <View style={styles.alertBody}>
        <Text style={styles.alertLabel} numberOfLines={1}>{label}</Text>
        <Text style={styles.alertMeta} numberOfLines={1}>{meta}</Text>
      </View>
      <View style={[styles.alertBadge, { backgroundColor: palette.surface }]}>
        <Icon name={statusIcon} size={12} color={palette.color} />
        <Text style={[styles.alertBadgeText, { color: palette.color }]} numberOfLines={1}>
          {badge}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomStartRadius: 26,
    borderBottomEndRadius: 26,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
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
    gap: 6,
  },
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  languageButton: {
    height: 38,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  languageText: {
    color: '#FFFFFF',
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  pressed: { opacity: 0.72 },
  headerTitle: {
    marginTop: spacing.lg,
    color: '#FFFFFF',
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 40,
  },
  headerMeta: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerMetaText: {
    color: 'rgba(255,255,255,0.88)',
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  goldRule: {
    marginTop: spacing.lg,
    width: 42,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  kpiCard: {
    flexBasis: 150,
    flexGrow: 1,
    minWidth: 150,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    gap: 6,
    ...cardShadow,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    marginTop: 2,
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  kpiValue: {
    alignSelf: 'flex-start',
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
    fontVariant: ['tabular-nums'],
  },
  kpiNote: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 17,
  },
  sectionCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    gap: spacing.md,
    ...cardShadow,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeading: { flex: 1, gap: 2 },
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 17,
    lineHeight: 25,
  },
  sectionHint: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  empty: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
  },
  emptyText: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  barRow: { gap: 6 },
  barRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  barRowLabel: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
  },
  barRowValue: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    overflow: 'hidden',
    alignItems: 'flex-start',
  },
  fill: { height: '100%', borderRadius: radius.pill },
  chart: {
    minHeight: 140,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  chartValue: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  chartValueToday: { color: colors.primaryEnd },
  chartBar: {
    width: '72%',
    minWidth: 5,
    borderTopStartRadius: 4,
    borderTopEndRadius: 4,
  },
  chartLabel: {
    height: 14,
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 9,
    textAlign: 'center',
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  alertIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBody: { flex: 1, gap: 2 },
  alertLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
  },
  alertMeta: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 17,
  },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  alertBadgeText: {
    fontFamily: fonts.medium,
    fontSize: 10,
  },
});
