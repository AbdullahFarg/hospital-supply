import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator, StyleSheet, Text, View,
} from 'react-native';
import { EmptyState } from '../components/feedback';
import { RequestCard } from '../components/request-card';
import {
  Button, Card, ErrorText, Input, Row, Screen,
} from '../components/ui';
import { localName } from '../i18n';
import { api } from '../lib/api';
import { useLoad } from '../lib/use-load';
import { colors, fonts, radius, spacing } from '../ui/theme';

const load = async () => {
  const [{ requests }, { items }] = await Promise.all([
    api('/requests?status=approved&limit=100'),
    api('/items'),
  ]);
  return { requests, items };
};

// Accepts Arabic-Indic digits as typed on Arabic keyboards.
const toInt = (text) => {
  const latin = text.trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  return /^\d+$/.test(latin) ? Number(latin) : NaN;
};

function Fulfil({ request, items, onDone }) {
  const { t } = useTranslation();
  const stock = new Map(items.map((item) => [item.id, item]));
  const [typed, setTyped] = useState({});
  const [busy, setBusy] = useState(false);

  const value = (line) => typed[line.item_id]
    ?? String(Math.min(line.qty_requested, stock.get(line.item_id)?.stock_qty ?? 0));
  const issued = (line) => toInt(value(line));
  const valid = request.items.every((line) => {
    const count = issued(line);
    return count >= 0 && count <= line.qty_requested;
  });
  const hasAny = request.items.some((line) => issued(line) > 0);
  const anyShort = request.items.some((line) => issued(line) < line.qty_requested);

  const send = async () => {
    setBusy(true);
    try {
      await api(`/requests/${request.id}/fulfill`, {
        method: 'POST',
        body: {
          items: request.items.map((line) => ({
            item_id: line.item_id,
            qty_fulfilled: issued(line),
          })),
        },
      });
      onDone(null);
    } catch (err) {
      onDone(err.code);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.fulfilBlock}>
      <View style={styles.fulfilList}>
        {request.items.map((line) => {
          const unit = t(`unit.${line.unit}`);
          const available = stock.get(line.item_id)?.stock_qty ?? 0;
          const count = issued(line);
          const short = Number.isFinite(count) && count < line.qty_requested;
          return (
            <View key={line.item_id} style={styles.fulfilLine}>
              <View style={styles.lineTop}>
                <Text style={styles.lineName} numberOfLines={2}>{localName(line)}</Text>
                <Text style={styles.lineMeta}>
                  {t('store.requested')} {line.qty_requested} {unit}
                </Text>
              </View>

              <View style={styles.lineControls}>
                <View style={styles.available}>
                  <Text style={styles.smallLabel}>{t('store.available')}</Text>
                  <Text style={styles.availableValue}>{available} {unit}</Text>
                </View>
                <View style={styles.issueField}>
                  <Text style={styles.smallLabel}>{t('store.issueQty')}</Text>
                  <Input
                    accessibilityLabel={t('store.issueQty')}
                    inputMode="numeric"
                    value={value(line)}
                    onChangeText={(text) => setTyped({ ...typed, [line.item_id]: text })}
                    style={styles.issueInput}
                  />
                </View>
              </View>

              {short ? (
                <Text style={styles.shortHint}>
                  {t('store.shortageHint', {
                    count: line.qty_requested - (Number.isFinite(count) ? count : 0),
                  })}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      <Button
        icon="package-variant-closed"
        title={anyShort ? t('store.fulfilPartial') : t('store.fulfilAll')}
        disabled={busy || !valid || !hasAny}
        loading={busy}
        onPress={send}
      />
    </View>
  );
}

function StockItem({ item, onDone }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState('');
  const [expiry, setExpiry] = useState('');
  const [busy, setBusy] = useState(false);
  const unit = t(`unit.${item.unit}`);
  const stockQty = Number(item.stock_qty);
  const minQty = Number(item.min_qty);
  const outOfStock = stockQty === 0;
  const belowMin = stockQty > 0 && stockQty < minQty;

  const receive = async () => {
    setBusy(true);
    try {
      await api(`/items/${item.id}/receive`, {
        method: 'POST',
        body: { qty: toInt(qty), expiry_date: expiry.trim() || undefined },
      });
      setOpen(false);
      setQty('');
      setExpiry('');
      onDone(null);
    } catch (err) {
      onDone(err.code);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <View style={styles.stockTop}>
        <View style={styles.stockIcon}>
          <Icon name="package-variant" size={20} color={colors.primary} />
        </View>
        <View style={styles.stockText}>
          <Text style={styles.stockName}>{localName(item)}</Text>
          <Text style={styles.stockMeta}>
            {t('store.inStock', { count: item.stock_qty })} {unit} ·{' '}
            {t('store.min', { count: item.min_qty })}
          </Text>
        </View>
      </View>

      {(outOfStock || belowMin || item.expired) ? (
        <View style={styles.badges}>
          {outOfStock ? (
            <View style={[styles.itemBadge, styles.itemBadgeDanger]}>
              <Icon name="alert-circle-outline" size={13} color={colors.danger} />
              <Text style={[styles.itemBadgeText, { color: colors.danger }]}>
                {t('store.outOfStock')}
              </Text>
            </View>
          ) : null}
          {belowMin ? (
            <View style={[styles.itemBadge, styles.itemBadgeWarning]}>
              <Icon name="alert-outline" size={13} color={colors.warning} />
              <Text style={[styles.itemBadgeText, { color: colors.warning }]}>
                {t('store.belowMin')}
              </Text>
            </View>
          ) : null}
          {item.expired ? (
            <View style={[styles.itemBadge, styles.itemBadgeDanger]}>
              <Icon name="alert-circle-outline" size={13} color={colors.danger} />
              <Text style={[styles.itemBadgeText, { color: colors.danger }]}>
                {t('store.expired')}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {item.expiry_date ? (
        <Text style={styles.expiry}>{t('store.expiry', { date: item.expiry_date })}</Text>
      ) : null}

      {open ? (
        <View style={styles.receiveForm}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t('store.qty')}</Text>
            <Input
              accessibilityLabel={t('store.qty')}
              inputMode="numeric"
              value={qty}
              onChangeText={setQty}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t('store.expiryInput')}</Text>
            <Input
              accessibilityLabel={t('store.expiryInput')}
              value={expiry}
              onChangeText={setExpiry}
            />
          </View>
          <Row>
            <Button
              icon="tray-arrow-down"
              title={t('store.receive')}
              disabled={busy || !(toInt(qty) > 0)}
              loading={busy}
              onPress={receive}
            />
            <Button
              kind="outline"
              title={t('back')}
              disabled={busy}
              onPress={() => setOpen(false)}
            />
          </Row>
        </View>
      ) : (
        <Button
          kind="outline"
          icon="tray-arrow-down"
          title={t('store.receive')}
          onPress={() => setOpen(true)}
        />
      )}
    </Card>
  );
}

export default function Storekeeper() {
  const { t } = useTranslation();
  const { data, error, loading, reload } = useLoad(load);
  const [tab, setTab] = useState('queue');
  const [actionError, setActionError] = useState(null);

  const done = (code) => {
    setActionError(code);
    reload();
  };

  return (
    <Screen title={t('role.storekeeper')} loading={loading} onRefresh={reload}>
      <Row>
        <Button
          kind={tab === 'queue' ? 'primary' : 'outline'}
          icon="clipboard-check-outline"
          title={t('store.queue')}
          onPress={() => setTab('queue')}
        />
        <Button
          kind={tab === 'stock' ? 'primary' : 'outline'}
          icon="package-variant"
          title={t('store.stock')}
          onPress={() => setTab('stock')}
        />
      </Row>

      <ErrorText code={actionError ?? error} />

      {!data && loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : null}

      {tab === 'queue' && data?.requests.length === 0 && (
        <EmptyState icon="check-circle-outline" />
      )}
      {tab === 'queue' && data?.requests.map((request) => (
        <RequestCard key={request.id} request={request} showLines={false}>
          <Fulfil request={request} items={data.items} onDone={done} />
        </RequestCard>
      ))}

      {tab === 'stock' && data?.items.length === 0 && (
        <EmptyState icon="package-variant-closed" />
      )}
      {tab === 'stock' && data?.items.map((item) => (
        <StockItem key={item.id} item={item} onDone={done} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: spacing.xl, alignItems: 'center' },
  fulfilBlock: { gap: spacing.md },
  fulfilList: { gap: spacing.md },
  fulfilLine: {
    gap: 8,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  lineName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 21,
  },
  lineMeta: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 21,
  },
  lineControls: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  available: { gap: 2 },
  smallLabel: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 10,
    lineHeight: 15,
  },
  availableValue: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  issueField: { gap: 2, width: 96 },
  issueInput: { minHeight: 44, paddingHorizontal: 10 },
  shortHint: {
    color: colors.warning,
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 17,
  },
  stockTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stockIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.statusSurface,
  },
  stockText: { flex: 1, gap: 2 },
  stockName: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
  },
  stockMeta: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  itemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  itemBadgeDanger: { backgroundColor: colors.dangerSurface },
  itemBadgeWarning: { backgroundColor: colors.warningSurface },
  itemBadgeText: {
    fontFamily: fonts.medium,
    fontSize: 10,
  },
  expiry: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 17,
  },
  receiveForm: { gap: spacing.md },
  field: { gap: 6 },
  fieldLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
});
