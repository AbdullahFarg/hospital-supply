import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../components/feedback';
import { RequestCard } from '../components/request-card';
import {
  Button, ErrorText, Input, Row, Screen,
} from '../components/ui';
import { api } from '../lib/api';
import { useLoad } from '../lib/use-load';
import { colors, fonts, spacing } from '../ui/theme';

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
    const canReject = Boolean(reason.trim()) && !busy;
    return (
      <View style={styles.rejectBlock}>
        <View style={styles.reasonField}>
          <Text style={styles.reasonLabel}>{t('request.reason')}</Text>
          <Input
            accessibilityLabel={t('request.reason')}
            multiline
            numberOfLines={3}
            value={reason}
            onChangeText={setReason}
            style={styles.reasonInput}
          />
          <Text style={styles.required}>{t('request.reasonRequired')}</Text>
        </View>
        <Row>
          <Button
            kind="danger"
            icon="close"
            title={t('request.confirmReject')}
            disabled={!canReject}
            loading={busy}
            onPress={() => send('reject', { reason })}
          />
          <Button
            kind="outline"
            title={t('back')}
            disabled={busy}
            onPress={() => setRejecting(false)}
          />
        </Row>
      </View>
    );
  }

  return (
    <Row>
      <Button
        icon="check"
        title={t('request.approve')}
        disabled={busy}
        loading={busy}
        onPress={() => send('approve')}
      />
      <Button
        kind="danger"
        icon="close"
        title={t('request.reject')}
        disabled={busy}
        onPress={() => setRejecting(true)}
      />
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
      {data?.requests.length === 0 && <EmptyState icon="check-circle-outline" />}
      {data?.requests.map((request) => (
        <RequestCard key={request.id} request={request}>
          <Decision request={request} onDone={done} />
        </RequestCard>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rejectBlock: { gap: spacing.md },
  reasonField: { gap: 6 },
  reasonLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  reasonInput: {
    minHeight: 92,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  required: {
    color: colors.danger,
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 17,
  },
});
