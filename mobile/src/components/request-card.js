import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { localName } from '../i18n';
import { colors, fonts, spacing } from '../ui/theme';
import { StatusBadge, UrgentBadge } from './feedback';
import { Card, Muted, Title } from './ui';

export function RequestCard({ request, children, showLines = true }) {
  const { t, i18n } = useTranslation();
  return (
    <Card>
      <Title>{t('request.title', { id: request.id })}</Title>

      <View style={styles.badges}>
        <StatusBadge status={request.status} />
        {request.priority === 'urgent' ? <UrgentBadge /> : null}
      </View>

      <Muted>
        {localName(request, 'department_name')} · {request.requested_by_name} ·{' '}
        {new Date(request.created_at).toLocaleString(i18n.language)}
      </Muted>

      {showLines && (
        <View style={styles.lines}>
          {request.items.map((line) => (
            <View key={line.item_id} style={styles.line}>
              <View style={styles.lineTop}>
                <Text style={styles.lineName} numberOfLines={2}>{localName(line)}</Text>
                <Text style={styles.lineQty}>
                  {line.qty_requested} {t(`unit.${line.unit}`)}
                </Text>
              </View>
              {line.shortage ? (
                <Text style={styles.lineShortage}>
                  {t('request.partialLine', {
                    fulfilled: line.qty_fulfilled,
                    requested: line.qty_requested,
                  })}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      )}

      {request.rejection_reason ? (
        <View style={styles.rejection}>
          <Icon name="close-circle-outline" size={16} color={colors.danger} />
          <Text style={styles.rejectionText}>
            {t('request.rejectedBecause', { reason: request.rejection_reason })}
          </Text>
        </View>
      ) : null}

      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  lines: { gap: spacing.sm },
  line: { gap: 2 },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  lineName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  lineQty: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 21,
    fontVariant: ['tabular-nums'],
  },
  lineShortage: {
    color: colors.warning,
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 17,
  },
  rejection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.dangerSurface,
  },
  rejectionText: {
    flex: 1,
    color: colors.danger,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
});
