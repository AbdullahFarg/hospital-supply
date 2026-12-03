import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { Card, colors, ErrorText, Muted, Row, Screen, Title } from '../components/ui';
import { localName } from '../i18n';
import { api } from '../lib/api';
import { useLoad } from '../lib/use-load';

const load = () => api('/dashboard?days=14');

function Stat({ label, value, note }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: 150 }}>
      <Card>
        <Muted>{label}</Muted>
        <Text style={{ fontSize: 26, fontWeight: '700' }}>{value}</Text>
        {note && <Muted>{note}</Muted>}
      </Card>
    </View>
  );
}

// A list with an optional bar showing each row relative to the largest.
function Section({ title, rows }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...rows.map((r) => r.bar ?? 0));
  return (
    <Card>
      <Title>{title}</Title>
      {rows.length === 0 && <Muted>{t('empty')}</Muted>}
      {rows.map((row) => (
        <View key={row.key} style={{ gap: 2 }}>
          <Text>{row.label}</Text>
          <Muted>{row.value}</Muted>
          {row.bar !== undefined && (
            <View
              style={{
                height: 6, borderRadius: 3, backgroundColor: colors.primary,
                width: `${(row.bar / max) * 100}%`,
              }}
            />
          )}
        </View>
      ))}
    </Card>
  );
}

export default function Manager() {
  const { t } = useTranslation();
  const { data, error, loading, reload } = useLoad(load);
  const s = data?.summary;

  const duration = (min) => {
    if (min === null) return '—';
    return min < 90
      ? t('dashboard.minutes', { count: min })
      : t('dashboard.hours', { value: (min / 60).toFixed(1) });
  };

  return (
    <Screen title={t('role.manager')} loading={loading} onRefresh={reload}>
      <ErrorText code={error} />
      {data && (
        <>
          <Muted>{t('dashboard.period', { count: data.days })}</Muted>
          <Row>
            <Stat
              label={t('dashboard.approvalTime')}
              value={duration(s.approval_min_median)}
              note={t('dashboard.average', { value: duration(s.approval_min_avg) })}
            />
            <Stat
              label={t('dashboard.fulfillmentTime')}
              value={duration(s.fulfillment_min_median)}
              note={t('dashboard.average', { value: duration(s.fulfillment_min_avg) })}
            />
            <Stat label={t('dashboard.requests')} value={s.requests} />
            <Stat label={t('dashboard.shortages')} value={s.shortage_lines} />
            <Stat label={t('dashboard.urgent')} value={s.urgent} />
            <Stat label={t('dashboard.rejected')} value={s.rejected} />
            <Stat label={t('dashboard.pending')} value={s.pending_approval} />
            <Stat label={t('dashboard.awaiting')} value={s.awaiting_store} />
          </Row>
          <Section
            title={t('dashboard.lowStock')}
            rows={data.low_stock.map((i) => ({
              key: i.item_id,
              label: localName(i),
              value: `${t('store.inStock', { count: i.stock_qty })} · ${t('store.min', { count: i.min_qty })}`,
            }))}
          />
          <Section
            title={t('dashboard.expiring')}
            rows={data.expiring.map((i) => ({
              key: i.item_id,
              label: localName(i),
              value: `${i.expiry_date} · ${
                i.days_left < 0 ? t('dashboard.expiredAgo') : t('dashboard.daysLeft', { count: i.days_left })
              }`,
            }))}
          />
          <Section
            title={t('dashboard.departments')}
            rows={data.departments.map((d) => ({
              key: d.department_id, label: localName(d), value: String(d.requests), bar: d.requests,
            }))}
          />
          <Section
            title={t('dashboard.shortageItems')}
            rows={data.shortages.map((i) => ({
              key: i.item_id,
              label: localName(i),
              value: t('dashboard.shortageRow', { times: i.times, qty: i.missing_qty }),
              bar: i.times,
            }))}
          />
          <Section
            title={t('dashboard.daily')}
            rows={data.daily.map((d) => ({
              key: d.day,
              label: d.day,
              value: t('dashboard.dailyRow', { requests: d.requests, units: d.units_issued }),
              bar: d.units_issued,
            }))}
          />
        </>
      )}
    </Screen>
  );
}
