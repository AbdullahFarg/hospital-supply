import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated, Easing, Platform, StyleSheet, Text, View,
} from 'react-native';
import { colors, fonts, radius, spacing, tones } from '../ui/theme';
import { EmptyArt } from './illustrations';
import { SurfaceCard } from './shell';

export function TimeSummary({ approval, fulfillment }) {
  const { t } = useTranslation();
  return (
    <SurfaceCard style={styles.timeCard}>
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
    </SurfaceCard>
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
    <SurfaceCard style={styles.kpiCard}>
      <View style={[styles.kpiIcon, { backgroundColor: palette.surface }]}>
        <Icon name={icon} size={17} color={palette.color} />
      </View>
      <View style={styles.kpiBody}>
        <Text style={styles.kpiLabel} numberOfLines={2}>{label}</Text>
        <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
    </SurfaceCard>
  );
}

export function SectionCard({
  icon, title, hint, tone = 'primary', children,
}) {
  const palette = tones[tone];
  return (
    <SurfaceCard style={styles.sectionCard}>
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
    </SurfaceCard>
  );
}

export function EmptyState({ icon = 'check-circle-outline' }) {
  const { t } = useTranslation();
  return (
    <View style={styles.empty}>
      <EmptyArt icon={icon} />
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

function dayNumber(day) {
  const date = new Date(`${day}T00:00:00`);
  return Number.isNaN(date.getTime()) ? day.slice(5) : String(date.getDate());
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
                {showLabel && (
                  <Text style={isToday ? styles.chartToday : styles.chartDay} numberOfLines={1}>
                    {isToday ? t('dashboard.todayShort') : dayNumber(day.day)}
                  </Text>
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
  timeCard: {
    gap: spacing.md,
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
    gap: spacing.md,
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
    height: 14,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  chartDay: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 9,
    lineHeight: 14,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  chartToday: {
    color: colors.primaryEnd,
    fontFamily: fonts.medium,
    fontSize: 9,
    lineHeight: 14,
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
