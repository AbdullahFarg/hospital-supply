import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../ui/theme';

function SupplyBox({
  width, height, band, lineWidth = '68%',
}) {
  return (
    <View style={[styles.boxShadow, { width, height }]}>
      <LinearGradient
        colors={['#FFFFFF', '#DCEBF8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.box}
      >
        <View style={[styles.boxBand, { backgroundColor: band }]} />
        <View style={styles.boxBody}>
          <View style={[styles.boxLine, { width: lineWidth }]} />
          <View style={[styles.boxLine, { width: '44%' }]} />
          <View style={[styles.boxChip, { backgroundColor: band }]} />
        </View>
      </LinearGradient>
    </View>
  );
}

function SupplyBottle() {
  return (
    <View style={styles.bottleWrap}>
      <View style={styles.bottleCap} />
      <LinearGradient
        colors={['#FFFFFF', '#E4F2F9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.bottleBody}
      >
        <View style={styles.bottleLabel} />
        <View style={styles.bottleLiquid} />
      </LinearGradient>
    </View>
  );
}

function SupplyClipboard() {
  return (
    <View style={styles.clipboard}>
      <View style={styles.clip} />
      <View style={[styles.clipLine, { width: '78%' }]} />
      <View style={[styles.clipLine, { width: '58%' }]} />
      <View style={[styles.clipLine, { width: '68%' }]} />
      <View style={styles.clipDot} />
    </View>
  );
}

export function SupplyIllustration() {
  return (
    <View style={styles.scene} accessible={false}>
      <View style={styles.sceneTop}>
        <View style={styles.crossBadge}>
          <Icon name="plus" size={16} color="#FFFFFF" />
        </View>
        <View style={styles.dots}>
          <View style={[styles.dot, { backgroundColor: colors.accent }]} />
          <View style={[styles.dot, { backgroundColor: colors.success }]} />
          <View style={[styles.dot, { backgroundColor: 'rgba(255,255,255,0.55)' }]} />
        </View>
      </View>

      <View style={styles.objects}>
        <SupplyBox width={72} height={94} band={colors.primary} />
        <SupplyBox width={54} height={68} band={colors.success} lineWidth="58%" />
        <SupplyBottle />
        <SupplyClipboard />
      </View>

      <View style={styles.shelf} />
    </View>
  );
}

export function EmptyArt({ icon = 'check-circle-outline' }) {
  return (
    <View style={styles.emptyArt} accessible={false}>
      <View style={[styles.emptyDot, { backgroundColor: colors.accent }]} />
      <View style={styles.emptyCircle}>
        <Icon name={icon} size={24} color={colors.primary} />
      </View>
      <View style={[styles.emptyDotSmall, { backgroundColor: colors.success }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    padding: spacing.md,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    gap: spacing.sm,
  },
  sceneTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  crossBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,167,160,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  objects: {
    height: 100,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  shelf: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.26)',
    shadowColor: '#061B3A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  boxShadow: {
    borderRadius: 10,
    shadowColor: '#061B3A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  box: {
    flex: 1,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(11,47,102,0.08)',
  },
  boxBand: {
    height: 9,
  },
  boxBody: {
    flex: 1,
    padding: 6,
    gap: 4,
  },
  boxLine: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(11,47,102,0.18)',
  },
  boxChip: {
    width: 10,
    height: 10,
    borderRadius: 3,
    marginTop: 'auto',
  },
  bottleWrap: {
    alignItems: 'center',
    shadowColor: '#061B3A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 7,
    elevation: 3,
  },
  bottleCap: {
    width: 14,
    height: 7,
    borderTopStartRadius: 3,
    borderTopEndRadius: 3,
    backgroundColor: colors.primary,
  },
  bottleBody: {
    width: 28,
    height: 72,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(11,47,102,0.08)',
    overflow: 'hidden',
    padding: 5,
  },
  bottleLabel: {
    height: 12,
    borderRadius: 3,
    backgroundColor: 'rgba(11,47,102,0.16)',
  },
  bottleLiquid: {
    marginTop: 'auto',
    height: 18,
    borderRadius: 4,
    backgroundColor: colors.success,
    opacity: 0.8,
  },
  clipboard: {
    width: 50,
    height: 74,
    borderRadius: 8,
    padding: 6,
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(11,47,102,0.08)',
    alignItems: 'center',
    shadowColor: '#061B3A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 7,
    elevation: 3,
  },
  clip: {
    width: 18,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginBottom: 2,
  },
  clipLine: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(11,47,102,0.16)',
    alignSelf: 'flex-start',
  },
  clipDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
    marginTop: 'auto',
  },
  emptyArt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.statusSurface,
    borderWidth: 4,
    borderColor: colors.background,
  },
  emptyDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  emptyDotSmall: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
});
