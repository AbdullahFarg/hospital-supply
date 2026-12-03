import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing } from '../ui/theme';
import { EmptyArt } from './illustrations';

const statusTone = {
  pending_approval: {
    color: colors.primary,
    surface: colors.statusSurface,
    icon: 'clock-outline',
  },
  approved: {
    color: colors.primary,
    surface: colors.statusSurface,
    icon: 'check-circle-outline',
  },
  fulfilled: {
    color: colors.primary,
    surface: colors.statusSurface,
    icon: 'check-all',
  },
  partially_fulfilled: {
    color: colors.warning,
    surface: colors.warningSurface,
    icon: 'package-variant-closed',
  },
  rejected: {
    color: colors.danger,
    surface: colors.dangerSurface,
    icon: 'close-circle-outline',
  },
  cancelled: {
    color: colors.muted,
    surface: colors.background,
    icon: 'cancel',
  },
};

export function StatusBadge({ status }) {
  const { t } = useTranslation();
  const tone = statusTone[status] ?? statusTone.pending_approval;
  return (
    <View style={[styles.badge, { backgroundColor: tone.surface }]}>
      <Icon name={tone.icon} size={13} color={tone.color} />
      <Text style={[styles.badgeText, { color: tone.color }]}>
        {t(`status.${status}`)}
      </Text>
    </View>
  );
}

export function UrgentBadge() {
  const { t } = useTranslation();
  return (
    <View style={[styles.badge, styles.urgentBadge]}>
      <Icon name="fire" size={13} color={colors.warning} />
      <Text style={[styles.badgeText, styles.urgentText]}>{t('request.urgent')}</Text>
    </View>
  );
}

export function EmptyState({ icon = 'check-circle-outline' }) {
  const { t } = useTranslation();
  return (
    <View style={styles.empty}>
      <EmptyArt icon={icon} />
      <Text style={styles.emptyText}>{t('empty')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: 24,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badgeText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 16,
  },
  urgentBadge: { backgroundColor: colors.warningSurface },
  urgentText: { color: colors.warning },
  empty: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  emptyText: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
});
