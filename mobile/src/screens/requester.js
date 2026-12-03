import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RequestCard } from '../components/request-card';
import { EmptyState } from '../components/feedback';
import {
  Alert, Button, ErrorText, Row, Screen,
} from '../components/ui';
import { api } from '../lib/api';
import { useLoad } from '../lib/use-load';

const load = () => api('/requests');

export default function Requester() {
  const { t } = useTranslation();
  const { data, error, loading, reload } = useLoad(load);
  const [actionError, setActionError] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [confirming, setConfirming] = useState(null);

  const cancel = async (id) => {
    setCancelling(id);
    try {
      await api(`/requests/${id}/cancel`, { method: 'POST' });
      setActionError(null);
    } catch (err) {
      setActionError(err.code);
    } finally {
      setCancelling(null);
      setConfirming(null);
      reload();
    }
  };

  return (
    <Screen
      title={t('role.requester')}
      loading={loading}
      onRefresh={reload}
      footer={(
        <Button
          icon="plus"
          title={t('request.new')}
          onPress={() => router.push('/new-request')}
        />
      )}
    >
      <ErrorText code={actionError ?? error} />

      {data?.requests.length === 0 && <EmptyState icon="clipboard-text-outline" />}

      {data?.requests.map((request) => (
        <RequestCard key={request.id} request={request}>
          {request.status === 'pending_approval' && confirming !== request.id ? (
            <Button
              kind="outline"
              icon="cancel"
              title={t('request.cancel')}
              disabled={Boolean(cancelling)}
              onPress={() => setConfirming(request.id)}
            />
          ) : null}
          {request.status === 'pending_approval' && confirming === request.id ? (
            <>
              <Alert>{t('request.cancelQuestion')}</Alert>
              <Row>
                <Button
                  kind="danger"
                  icon="cancel"
                  title={t('request.confirmCancel')}
                  loading={cancelling === request.id}
                  disabled={Boolean(cancelling)}
                  onPress={() => cancel(request.id)}
                />
                <Button
                  kind="outline"
                  title={t('request.keep')}
                  disabled={Boolean(cancelling)}
                  onPress={() => setConfirming(null)}
                />
              </Row>
            </>
          ) : null}
        </RequestCard>
      ))}
    </Screen>
  );
}
