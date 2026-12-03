import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertRow, BarRow, DailyChart, EmptyState, ErrorBanner, KpiCard, Reveal, SectionCard, TimeSummary,
} from '../components/dashboard';
import { AppHeader } from '../components/shell';
import { localName, toggleLanguage } from '../i18n';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { useLoad } from '../lib/use-load';
import { colors, fonts, radius, spacing } from '../ui/theme';

const load = () => api('/dashboard?days=14');

const numberFormat = new Intl.NumberFormat('en-US');

function formatNumber(value) {
  if (value === null || value === undefined) return '—';
  try {
    return numberFormat.format(value);
  } catch {
    return String(value);
  }
}

function formatDate(value, language) {
  if (!value) return '—';
  try {
    const locale = language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
      .format(new Date(`${value}T00:00:00`));
  } catch {
    return value;
  }
}

export default function Manager() {
  const { t, i18n } = useTranslation();
  const { signOut } = useSession();
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload } = useLoad(load);
  const period = data?.days ?? 14;

  const duration = (min) => {
    if (min === null || min === undefined) return '—';
    return min < 90
      ? t('dashboard.minutes', { count: min })
      : t('dashboard.hours', { value: (min / 60).toFixed(1) });
  };

  const unitLabel = (unit) => t(`unit.${unit}`);
  const errorMessage = error
    ? t(`error.${error}`, { defaultValue: t('error.internal_error') })
    : null;

  const header = (
    <AppHeader
      title={t('role.manager')}
      subtitle={t('dashboard.period', { count: period })}
      subtitleIcon="calendar-clock"
      compact
      refreshing={loading}
      onRefresh={reload}
      onLanguage={toggleLanguage}
      onLogout={signOut}
    />
  );

  if (!data && loading) {
    return (
      <View style={styles.screen}>
        <StatusBar style="light" />
        {header}
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.screen}>
        <StatusBar style="light" />
        {header}
        <View style={styles.content}>
          <ErrorBanner message={errorMessage ?? t('error.internal_error')} />
          <Pressable
            accessibilityRole="button"
            onPress={reload}
            style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
          >
            <Text style={styles.retryText}>{t('refresh')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const s = data.summary;
  const maxDepartment = Math.max(1, ...data.departments.map((d) => d.requests));
  const maxShortage = Math.max(1, ...data.shortages.map((i) => i.times));
  const firstDay = data.daily[0]?.day;
  const lastDay = data.daily[data.daily.length - 1]?.day;
  const rangeFrom = firstDay ? formatDate(firstDay, i18n.language) : '';
  const rangeTo = lastDay ? formatDate(lastDay, i18n.language) : '';

  const kpis = [
    {
      key: 'requests',
      icon: 'clipboard-text-outline',
      label: t('dashboard.requests'),
      value: formatNumber(s.requests),
    },
    {
      key: 'pending',
      icon: 'clock-outline',
      label: t('dashboard.pending'),
      value: formatNumber(s.pending_approval),
    },
    {
      key: 'awaiting',
      icon: 'store-clock-outline',
      label: t('dashboard.awaiting'),
      value: formatNumber(s.awaiting_store),
    },
    {
      key: 'urgent',
      icon: 'fire',
      label: t('dashboard.urgent'),
      value: formatNumber(s.urgent),
    },
    {
      key: 'rejected',
      icon: 'close-circle-outline',
      label: t('dashboard.rejected'),
      value: formatNumber(s.rejected),
      tone: 'danger',
    },
    {
      key: 'shortages',
      icon: 'alert-outline',
      label: t('dashboard.shortages'),
      value: formatNumber(s.shortage_lines),
      tone: 'danger',
    },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      {header}

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        refreshControl={(
          <RefreshControl
            refreshing={loading}
            onRefresh={reload}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        )}
      >
        {errorMessage ? <ErrorBanner message={errorMessage} /> : null}

        <Reveal>
          <TimeSummary
            approval={{
              median: duration(s.approval_min_median),
              average: duration(s.approval_min_avg),
            }}
            fulfillment={{
              median: duration(s.fulfillment_min_median),
              average: duration(s.fulfillment_min_avg),
            }}
          />
        </Reveal>

        <View style={styles.kpiGrid}>
          {kpis.map((kpi, index) => (
            <Reveal key={kpi.key} delay={80 + index * 35} style={styles.kpiReveal}>
              <KpiCard
                icon={kpi.icon}
                label={kpi.label}
                value={kpi.value}
                tone={kpi.tone}
              />
            </Reveal>
          ))}
        </View>

        <Reveal delay={300}>
          <SectionCard
            icon="chart-box-outline"
            title={t('dashboard.daily')}
            hint={t('dashboard.dailyHint')}
          >
            {data.daily.length === 0
              ? <EmptyState icon="chart-box-outline" />
              : <DailyChart daily={data.daily} rangeFrom={rangeFrom} rangeTo={rangeTo} />}
          </SectionCard>
        </Reveal>

        <Reveal delay={340}>
          <SectionCard
            icon="office-building-outline"
            title={t('dashboard.departments')}
            hint={t('dashboard.departmentsHint')}
          >
            {data.departments.length === 0 && <EmptyState icon="office-building-outline" />}
            {data.departments.map((department) => (
              <BarRow
                key={department.department_id}
                label={localName(department)}
                value={t('dashboard.requestsCount', { count: department.requests })}
                ratio={department.requests / maxDepartment}
              />
            ))}
          </SectionCard>
        </Reveal>

        <Reveal delay={380}>
          <SectionCard
            icon="alert-outline"
            title={t('dashboard.shortageItems')}
            hint={t('dashboard.shortageHint')}
            tone="danger"
          >
            {data.shortages.length === 0 && <EmptyState />}
            {data.shortages.map((item) => (
              <BarRow
                key={item.item_id}
                label={localName(item)}
                value={t('dashboard.shortageRow', {
                  times: item.times,
                  qty: item.missing_qty,
                  unit: unitLabel(item.unit),
                })}
                ratio={item.times / maxShortage}
                tone="danger"
              />
            ))}
          </SectionCard>
        </Reveal>

        <Reveal delay={420}>
          <SectionCard
            icon="package-variant-closed"
            title={t('dashboard.lowStock')}
            hint={t('dashboard.lowStockHint')}
            tone="warning"
          >
            {data.low_stock.length === 0 && <EmptyState />}
            {data.low_stock.map((item) => {
              const outOfStock = item.stock_qty === 0;
              return (
                <AlertRow
                  key={item.item_id}
                  icon="alert-outline"
                  label={localName(item)}
                  meta={t('dashboard.stockLine', {
                    stock: item.stock_qty,
                    min: item.min_qty,
                    unit: unitLabel(item.unit),
                  })}
                  badge={outOfStock ? t('dashboard.outOfStock') : t('dashboard.belowMin')}
                  tone={outOfStock ? 'danger' : 'warning'}
                  badgeIcon={outOfStock ? 'alert-circle-outline' : 'alert-outline'}
                />
              );
            })}
          </SectionCard>
        </Reveal>

        <Reveal delay={460}>
          <SectionCard
            icon="calendar-clock"
            title={t('dashboard.expiring')}
            hint={t('dashboard.expiringHint')}
            tone="warning"
          >
            {data.expiring.length === 0 && <EmptyState icon="calendar-check-outline" />}
            {data.expiring.map((item) => {
              const expired = item.days_left < 0;
              const badge = expired
                ? t('dashboard.expired')
                : item.days_left === 0
                  ? t('dashboard.today')
                  : t('dashboard.daysLeft', { count: item.days_left });
              return (
                <AlertRow
                  key={item.item_id}
                  icon="calendar-clock"
                  label={localName(item)}
                  meta={t('dashboard.expiryLine', {
                    date: formatDate(item.expiry_date, i18n.language),
                    stock: item.stock_qty,
                    unit: unitLabel(item.unit),
                  })}
                  badge={badge}
                  tone={expired ? 'danger' : 'warning'}
                />
              );
            })}
          </SectionCard>
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  kpiReveal: {
    flexBasis: 150,
    flexGrow: 1,
    minWidth: 150,
  },
  retry: {
    minHeight: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  retryText: {
    color: '#FFFFFF',
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  pressed: { opacity: 0.78 },
});
