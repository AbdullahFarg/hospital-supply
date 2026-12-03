import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { localName } from '../i18n';
import { colors, fonts, spacing } from '../ui/theme';
import { StatusBadge, UrgentBadge } from './feedback';
import { Card, Title } from './ui';

const pad = (value) => String(value).padStart(2, '0');

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return `${day} · ${time}`;
}

export function RequestCard({ request, children, showLines = true }) {
  const { t, i18n } = useTranslation();
  return (
    <Card>
      <Title>{t('request.title', { id: request.id })}</Title>

      <View style={styles.badges}>
        <StatusBadge status={request.status} />
        {request.priority === 'urgent' ? <UrgentBadge /> : null}
      </View>

      <View style={styles.meta}>
        <Text style={styles.metaText}>{localName(request, 'department_name')}</Text>
        {/* The leading mark keeps a Latin name on the screen's side (web uses the first letter). */}
        <Text style={styles.metaText}>
          {(i18n.dir() === 'rtl' ? '‏' : '‎') + request.requested_by_name}
        </Text>
        <View style={styles.metaDateRow}>
          <Icon name="calendar-clock" size={13} color={colors.muted} />
          <Text style={styles.metaDate}>{formatDateTime(request.created_at)}</Text>
        </View>
      </View>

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
  meta: { gap: 2 },
  metaText: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  metaDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaDate: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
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
