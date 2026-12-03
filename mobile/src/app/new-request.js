import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View,
} from 'react-native';
import {
  Button, Card, ErrorText, Muted, Row, Screen,
} from '../components/ui';
import { localName } from '../i18n';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { useLoad } from '../lib/use-load';
import { colors, fonts, radius, spacing } from '../ui/theme';

const load = () => api('/items');

function StepButton({
  icon, label, onPress, disabled, primary,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stepButton,
        primary ? styles.stepPrimary : styles.stepOutline,
        disabled && styles.stepDisabled,
        pressed && styles.pressed,
      ]}
    >
      <Icon
        name={icon}
        size={22}
        color={primary ? '#FFFFFF' : colors.primary}
      />
    </Pressable>
  );
}

function ItemRow({
  item, quantity, onChange,
}) {
  const { t } = useTranslation();
  const selected = quantity > 0;
  const name = localName(item);

  return (
    <Card style={[styles.itemCard, selected && styles.itemCardSelected]}>
      <View style={styles.itemTop}>
        <View style={[styles.itemIcon, selected && styles.itemIconSelected]}>
          <Icon
            name="package-variant-closed"
            size={20}
            color={selected ? '#FFFFFF' : colors.primary}
          />
        </View>
        <View style={styles.itemText}>
          <Text style={styles.itemName} numberOfLines={2}>{name}</Text>
          <Text style={styles.itemUnit}>{t(`unit.${item.unit}`)}</Text>
        </View>
        {selected ? (
          <View style={styles.selectedBadge} accessibilityLabel={t('request.selected')}>
            <Icon name="check" size={14} color="#FFFFFF" />
          </View>
        ) : null}
      </View>

      <View style={styles.itemControls}>
        <Text style={styles.quantityLabel}>{t('request.quantity')}</Text>
        <View style={styles.stepper}>
          <StepButton
            icon="minus"
            label={t('request.removeItem', { name })}
            disabled={quantity === 0}
            onPress={() => onChange(item.id, -1)}
          />
          <Text style={styles.quantity} numberOfLines={1}>{quantity}</Text>
          <StepButton
            icon="plus"
            label={t('request.addItem', { name })}
            primary
            onPress={() => onChange(item.id, 1)}
          />
        </View>
      </View>
    </Card>
  );
}

export default function NewRequest() {
  const { t } = useTranslation();
  const { user } = useSession();
  const { data, error, loading } = useLoad(load);
  const [cart, setCart] = useState({});
  const [urgent, setUrgent] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user?.role !== 'requester') return <Redirect href="/" />;

  const items = data?.items ?? [];
  const chosen = Object.entries(cart).filter(([, quantity]) => quantity > 0);
  const change = (id, by) => setCart({
    ...cart,
    [id]: Math.max(0, (cart[id] ?? 0) + by),
  });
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
      footer={(
        <Button
          title={t('request.send', { count: chosen.length })}
          disabled={busy || chosen.length === 0}
          loading={busy}
          onPress={send}
        />
      )}
    >
      <Row>
        <Button kind="outline" title={t('back')} onPress={leave} />
      </Row>

      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={t('request.urgent')}
        accessibilityState={{ checked: urgent }}
        onPress={() => setUrgent(!urgent)}
        style={({ pressed }) => [
          styles.urgentCard,
          urgent && styles.urgentCardOn,
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.urgentIcon, urgent && styles.urgentIconOn]}>
          <Icon
            name="fire"
            size={20}
            color={urgent ? colors.warning : colors.muted}
          />
        </View>
        <Text style={[styles.urgentText, urgent && styles.urgentTextOn]}>
          {t('request.urgent')}
        </Text>
        <View style={[styles.urgentCheck, urgent && styles.urgentCheckOn]}>
          {urgent ? <Icon name="check" size={16} color="#FFFFFF" /> : null}
        </View>
      </Pressable>

      <ErrorText code={sendError ?? error} />

      {!data && loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : null}

      {data && items.length === 0 ? <Muted>{t('empty')}</Muted> : null}

      <View style={styles.list}>
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            quantity={cart[item.id] ?? 0}
            onChange={change}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  loading: { paddingVertical: spacing.xl, alignItems: 'center' },
  itemCard: {
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemCardSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.statusSurface,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  itemIconSelected: { backgroundColor: colors.primary },
  itemText: { flex: 1, gap: 2 },
  itemName: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
  },
  itemUnit: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  selectedBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  itemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quantityLabel: {
    color: colors.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPrimary: { backgroundColor: colors.primary },
  stepOutline: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  stepDisabled: { opacity: 0.35 },
  pressed: { opacity: 0.78 },
  quantity: {
    minWidth: 34,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  urgentCard: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  urgentCardOn: {
    backgroundColor: colors.warningSurface,
    borderColor: colors.warning,
  },
  urgentIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  urgentIconOn: { backgroundColor: '#FFFFFF' },
  urgentText: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  urgentTextOn: { color: colors.warning },
  urgentCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentCheckOn: {
    borderColor: colors.warning,
    backgroundColor: colors.warning,
  },
});
