import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { RequestCard } from '../components/request-card';
import {
  Alert, Button, Card, ErrorText, Input, Muted, Row, Screen, Title,
} from '../components/ui';
import { localName } from '../i18n';
import { api } from '../lib/api';
import { useLoad } from '../lib/use-load';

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
  const stock = new Map(items.map((i) => [i.id, i]));
  const [typed, setTyped] = useState({});
  const [busy, setBusy] = useState(false);

  // default: everything requested, limited to what is on the shelf
  const value = (line) =>
    typed[line.item_id] ??
    String(Math.min(line.qty_requested, stock.get(line.item_id)?.stock_qty ?? 0));
  const valid = request.items.every((line) => {
    const n = toInt(value(line));
    return n >= 0 && n <= line.qty_requested;
  });

  const send = async () => {
    setBusy(true);
    try {
      await api(`/requests/${request.id}/fulfill`, {
        method: 'POST',
        body: {
          items: request.items.map((l) => ({ item_id: l.item_id, qty_fulfilled: toInt(value(l)) })),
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
    <>
      {request.items.map((line) => {
        const item = stock.get(line.item_id);
        return (
          <Row key={line.item_id}>
            <Text>{localName(line)}</Text>
            <Input
              inputMode="numeric"
              value={value(line)}
              onChangeText={(text) => setTyped({ ...typed, [line.item_id]: text })}
              style={{ width: 80 }}
              accessibilityLabel={localName(line)}
            />
            <Muted>
              {t('request.given', { count: line.qty_requested })} ·{' '}
              {t('store.inStock', { count: item?.stock_qty ?? 0 })}
            </Muted>
            {item?.expired && <Alert>{t('store.expired')}</Alert>}
          </Row>
        );
      })}
      <Button title={t('request.fulfill')} disabled={busy || !valid} onPress={send} />
    </>
  );
}

function StockItem({ item, onDone }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState('');
  const [expiry, setExpiry] = useState('');
  const [busy, setBusy] = useState(false);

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
      <Title>{localName(item)}</Title>
      <Muted>
        {t('store.inStock', { count: item.stock_qty })} {t(`unit.${item.unit}`)} ·{' '}
        {t('store.min', { count: item.min_qty })}
      </Muted>
      {item.expiry_date && <Muted>{t('store.expiry', { date: item.expiry_date })}</Muted>}
      {item.expired && <Alert>{t('store.expired')}</Alert>}
      {open ? (
        <>
          <Input inputMode="numeric" placeholder={t('store.qty')} value={qty} onChangeText={setQty} />
          <Input placeholder={t('store.expiryInput')} value={expiry} onChangeText={setExpiry} />
          <Row>
            <Button title={t('store.receive')} disabled={busy || !(toInt(qty) > 0)} onPress={receive} />
            <Button kind="outline" title={t('back')} onPress={() => setOpen(false)} />
          </Row>
        </>
      ) : (
        <Button kind="outline" title={t('store.receive')} onPress={() => setOpen(true)} />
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
        {['queue', 'stock'].map((name) => (
          <Button
            key={name}
            kind={tab === name ? 'primary' : 'outline'}
            title={t(`store.${name}`)}
            onPress={() => setTab(name)}
          />
        ))}
      </Row>
      <ErrorText code={actionError ?? error} />
      {tab === 'queue' && data?.requests.length === 0 && <Muted>{t('empty')}</Muted>}
      {tab === 'queue' &&
        data?.requests.map((request) => (
          <RequestCard key={request.id} request={request} showLines={false}>
            <Fulfil request={request} items={data.items} onDone={done} />
          </RequestCard>
        ))}
      {tab === 'stock' &&
        data?.items.map((item) => <StockItem key={item.id} item={item} onDone={done} />)}
    </Screen>
  );
}
