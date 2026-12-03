import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { localName } from '../i18n';
import { Alert, Card, Muted, Title } from './ui';

export function RequestCard({ request, children, showLines = true }) {
  const { t, i18n } = useTranslation();
  return (
    <Card>
      <Title>
        {t('request.title', { id: request.id })} · {t(`status.${request.status}`)}
      </Title>
      {request.priority === 'urgent' && <Alert>{t('request.urgent')}</Alert>}
      <Muted>
        {localName(request, 'department_name')} · {request.requested_by_name} ·{' '}
        {new Date(request.created_at).toLocaleString(i18n.language)}
      </Muted>
      {showLines &&
        request.items.map((line) => (
          <Text key={line.item_id}>
            {localName(line)}: {line.qty_requested} {t(`unit.${line.unit}`)}
            {line.shortage ? ` (${line.qty_fulfilled}/${line.qty_requested})` : ''}
          </Text>
        ))}
      {request.rejection_reason && (
        <Muted>{t('request.rejectedBecause', { reason: request.rejection_reason })}</Muted>
      )}
      {children}
    </Card>
  );
}
