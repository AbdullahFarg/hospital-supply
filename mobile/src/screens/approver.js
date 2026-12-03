import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RequestCard } from '../components/request-card';
import { Button, ErrorText, Input, Muted, Row, Screen } from '../components/ui';
import { api } from '../lib/api';
import { useLoad } from '../lib/use-load';

const load = () => api('/requests?status=pending_approval&limit=100');

function Decision({ request, onDone }) {
  const { t } = useTranslation();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async (action, body) => {
    setBusy(true);
    try {
      await api(`/requests/${request.id}/${action}`, { method: 'POST', body });
      onDone(null);
    } catch (err) {
      onDone(err.code);
    } finally {
      setBusy(false);
    }
  };

  if (rejecting) {
    return (
      <>
        <Input placeholder={t('request.reason')} value={reason} onChangeText={setReason} />
        <Row>
          <Button
            kind="danger"
            title={t('request.confirmReject')}
            disabled={busy || !reason.trim()}
            onPress={() => send('reject', { reason })}
          />
          <Button kind="outline" title={t('back')} onPress={() => setRejecting(false)} />
        </Row>
      </>
    );
  }
  return (
    <Row>
      <Button title={t('request.approve')} disabled={busy} onPress={() => send('approve')} />
      <Button kind="danger" title={t('request.reject')} onPress={() => setRejecting(true)} />
    </Row>
  );
}

export default function Approver() {
  const { t } = useTranslation();
  const { data, error, loading, reload } = useLoad(load);
  const [actionError, setActionError] = useState(null);

  const done = (code) => {
    setActionError(code);
    reload();
  };

  return (
    <Screen title={t('role.approver')} loading={loading} onRefresh={reload}>
      <ErrorText code={actionError ?? error} />
      {data?.requests.length === 0 && <Muted>{t('empty')}</Muted>}
      {data?.requests.map((request) => (
        <RequestCard key={request.id} request={request}>
          <Decision request={request} onDone={done} />
        </RequestCard>
      ))}
    </Screen>
  );
}
