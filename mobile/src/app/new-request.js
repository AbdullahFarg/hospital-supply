// Three taps: "New request" on the home screen, an item, "Send".
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorText, Row, Screen, Title } from '../components/ui';
import { localName } from '../i18n';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { useLoad } from '../lib/use-load';

const load = () => api('/items');

export default function NewRequest() {
  const { t } = useTranslation();
  const { user } = useSession();
  const { data, error } = useLoad(load);
  const [cart, setCart] = useState({});
  const [urgent, setUrgent] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user?.role !== 'requester') return <Redirect href="/" />;

  const chosen = Object.entries(cart).filter(([, qty]) => qty > 0);
  const change = (id, by) => setCart({ ...cart, [id]: Math.max(0, (cart[id] ?? 0) + by) });
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const send = async () => {
    setBusy(true);
    try {
      await api('/requests', {
        method: 'POST',
        body: {
          priority: urgent ? 'urgent' : 'normal',
          items: chosen.map(([item_id, qty]) => ({ item_id: Number(item_id), qty })),
        },
      });
      leave();
    } catch (err) {
      setSendError(err.code);
      setBusy(false);
    }
  };

  return (
    <Screen
      title={t('request.new')}
      footer={
        <Button
          title={t('request.send', { count: chosen.length })}
          disabled={busy || chosen.length === 0}
          onPress={send}
        />
      }
    >
      <Row>
        <Button kind="outline" title={t('back')} onPress={leave} />
        <Button
          kind={urgent ? 'danger' : 'outline'}
          title={`${urgent ? '✓ ' : ''}${t('request.urgent')}`}
          onPress={() => setUrgent(!urgent)}
        />
      </Row>
      <ErrorText code={sendError ?? error} />
      {data?.items.map((item) => (
        <Card key={item.id}>
          <Title>
            {localName(item)} ({t(`unit.${item.unit}`)})
          </Title>
          <Row>
            <Button title="+" onPress={() => change(item.id, 1)} />
            <Title>{cart[item.id] ?? 0}</Title>
            <Button kind="outline" title="−" disabled={!cart[item.id]} onPress={() => change(item.id, -1)} />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
