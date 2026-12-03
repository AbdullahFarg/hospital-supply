import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator, Animated, Easing, Platform, Pressable, StyleSheet, Text, View,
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
            style={({ pressed }) => [styles.headerHit, pressed && styles.pressed]}
          >
            <View style={styles.headerButtonVisual}>
              {refreshing
                ? <ActivityIndicator color="#FFFFFF" size="small" />
                : <Icon name="refresh" size={17} color="#FFFFFF" />}
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('otherLanguage')}
            onPress={onLanguage}
            style={({ pressed }) => [styles.languageHit, pressed && styles.pressed]}
          >
            <View style={styles.languageVisual}>
              <Icon name="translate" size={15} color="#FFFFFF" />
              <Text style={styles.languageText} numberOfLines={1}>{t('otherLanguage')}</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('logout')}
            onPress={onLogout}
            style={({ pressed }) => [styles.headerHit, pressed && styles.pressed]}
          >
            <View style={styles.headerButtonVisual}>
              <Icon name="logout" size={17} color="#FFFFFF" />
            </View>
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

export function TimeSummary({ approval, fulfillment }) {
  const { t } = useTranslation();
  return (
    <View style={styles.timeCard}>
      <View style={styles.timeHeader}>
        <View style={styles.timeHeaderIcon}>
          <Icon name="clock-fast" size={17} color={colors.primary} />
        </View>
        <Text style={styles.timeTitle}>{t('dashboard.timeSummary')}</Text>
      </View>
      <View style={styles.timeRow}>
        <View style={styles.timeBlock}>
          <Text style={styles.timeLabel}>{t('dashboard.approvalTime')}</Text>
          <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit>
            {approval.median}
          </Text>
          <Text style={styles.timeNote} numberOfLines={1}>
            {t('dashboard.average', { value: approval.average })}
          </Text>
        </View>
        <View style={styles.timeDivider} />
        <View style={styles.timeBlock}>
          <Text style={styles.timeLabel}>{t('dashboard.fulfillmentTime')}</Text>
          <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit>
            {fulfillment.median}
          </Text>
          <Text style={styles.timeNote} numberOfLines={1}>
            {t('dashboard.average', { value: fulfillment.average })}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function Reveal({ children, delay = 0, style }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 360,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [delay, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [10, 0],
            }),
          }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function KpiCard({ icon, label, value, tone = 'primary' }) {
  const palette = tones[tone];
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.kpiIcon, { backgroundColor: palette.surface }]}>
        <Icon name={icon} size={17} color={palette.color} />
      </View>
      <View style={styles.kpiBody}>
        <Text style={styles.kpiLabel} numberOfLines={2}>{label}</Text>
        <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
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

export function EmptyState({ icon = 'check-circle-outline' }) {
  const { t } = useTranslation();
  return (
    <View style={styles.empty}>
      <View style={styles.emptyArt}>
        <View style={[styles.emptyDot, { backgroundColor: colors.accent }]} />
        <View style={styles.emptyCircle}>
          <Icon name={icon} size={24} color={colors.primary} />
        </View>
        <View style={[styles.emptyDotSmall, { backgroundColor: colors.success }]} />
      </View>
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

function dayParts(day) {
  const date = new Date(`${day}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return {
    day: String(date.getDate()),
    month: String(date.getMonth() + 1),
  };
}

function AnimatedBar({
  height, color, opacity, delay,
}) {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(value, {
      toValue: height,
      duration: 480,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [delay, height, value]);

  return (
    <Animated.View
      style={[styles.chartBar, { height: value, backgroundColor: color, opacity }]}
    />
  );
}

export function DailyChart({ daily, rangeFrom, rangeTo }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...daily.map((day) => day.requests));

  return (
    <View>
      <View style={styles.chart}>
        {daily.map((day, index) => {
          const isToday = index === daily.length - 1;
          const height = day.requests === 0
            ? 3
            : Math.max(6, Math.round((day.requests / max) * 92));
          const showLabel = index % 3 === 0 || isToday;
          const parts = showLabel && !isToday ? dayParts(day.day) : null;
          return (
            <View key={day.day} style={styles.chartColumn}>
              <Text style={[styles.chartValue, isToday && styles.chartValueToday]}>
                {day.requests}
              </Text>
              <AnimatedBar
                height={height}
                color={isToday ? colors.primaryEnd : colors.primary}
                opacity={isToday ? 1 : 0.78}
                delay={index * 35}
              />
              <View style={styles.chartLabelBox}>
                {isToday && showLabel && (
                  <Text style={styles.chartToday} numberOfLines={1}>
                    {t('dashboard.todayShort')}
                  </Text>
                )}
                {parts && (
                  <>
                    <Text style={styles.chartDay}>{parts.day}</Text>
                    <Text style={styles.chartMonth}>{parts.month}</Text>
                  </>
                )}
              </View>
            </View>
          );
        })}
      </View>
      {rangeFrom && rangeTo ? (
        <View style={styles.chartRangeRow}>
          <Text style={styles.chartRange}>{rangeFrom}</Text>
          <Text style={styles.chartRange}>–</Text>
          <Text style={styles.chartRange}>{rangeTo}</Text>
        </View>
      ) : null}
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
  timeCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    gap: spacing.md,
    ...cardShadow,
  },
  timeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  timeHeaderIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.statusSurface,
  },
  timeTitle: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  timeBlock: { flex: 1, gap: 1 },
  timeDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  timeLabel: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 17,
  },
  timeValue: {
    alignSelf: 'flex-start',
    color: colors.primary,
    fontFamily: fonts.bold,
    fontSize: 38,
    lineHeight: 48,
    fontVariant: ['tabular-nums'],
  },
  timeNote: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 16,
  },
  kpiCard: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    ...cardShadow,
  },
  kpiIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiBody: { flex: 1, gap: 1 },
  kpiLabel: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 16,
  },
  kpiValue: {
    alignSelf: 'flex-start',
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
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
    minHeight: 104,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  emptyArt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.statusSurface,
    borderWidth: 4,
    borderColor: colors.background,
  },
  emptyDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  emptyDotSmall: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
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
  chartLabelBox: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  chartDay: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 9,
    lineHeight: 11,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  chartMonth: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 8,
    lineHeight: 10,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  chartToday: {
    color: colors.primaryEnd,
    fontFamily: fonts.medium,
    fontSize: 8,
    lineHeight: 24,
    textAlign: 'center',
  },
  chartRangeRow: {
    marginTop: 4,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  chartRange: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 11,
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
