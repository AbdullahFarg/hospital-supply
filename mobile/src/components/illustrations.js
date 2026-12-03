import { MaterialDesignIcons as Icon } from '@react-native-vector-icons/material-design-icons';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop,
} from 'react-native-svg';
import { colors, radius, spacing } from '../ui/theme';

const GLOVE_PATH = 'M 4 56 C 2 48 1 40 2 32 C 3 24 7 20 11 22 C 12 14 16 9 20 11 C 23 12 24 16 24 21 L 24 30 L 26 12 C 27 6 32 5 35 8 C 36 10 37 14 37 18 L 38 30 L 40 14 C 41 8 46 7 49 10 C 50 12 51 16 51 20 L 52 32 L 54 22 C 55 17 60 17 61 22 C 62 26 60 36 58 42 C 54 54 44 60 32 60 C 22 60 12 58 4 56 Z';

export function SupplyIllustration() {
  return (
    <View style={styles.scene} accessible={false}>
      <Svg width="100%" height={190} viewBox="0 0 320 190">
        <Defs>
          <LinearGradient id="boxGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#DCEBF8" />
          </LinearGradient>
          <LinearGradient id="bottleGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#E4F2F9" />
          </LinearGradient>
          <ClipPath id="boxOneClip">
            <Rect x="30" y="84" width="64" height="74" rx="8" />
          </ClipPath>
          <ClipPath id="boxTwoClip">
            <Rect x="104" y="106" width="46" height="52" rx="7" />
          </ClipPath>
          <ClipPath id="bottleClip">
            <Rect x="160" y="96" width="30" height="62" rx="8" />
          </ClipPath>
        </Defs>

        <Rect
          x="1"
          y="1"
          width="318"
          height="188"
          rx="24"
          fill="rgba(255,255,255,0.08)"
          stroke="rgba(255,255,255,0.16)"
        />

        <Rect x="16" y="14" width="30" height="30" rx="9" fill="#14A7A0" />
        <Rect x="29" y="20" width="4" height="18" rx="2" fill="#FFFFFF" />
        <Rect x="22" y="27" width="18" height="4" rx="2" fill="#FFFFFF" />

        <Circle cx="284" cy="29" r="3" fill="#C9A227" />
        <Circle cx="294" cy="29" r="3" fill="#14A7A0" />
        <Circle cx="304" cy="29" r="3" fill="rgba(255,255,255,0.55)" />

        <Ellipse cx="160" cy="158" rx="136" ry="6" fill="rgba(3,18,40,0.18)" />

        <G clipPath="url(#boxOneClip)">
          <Rect x="30" y="84" width="64" height="74" fill="url(#boxGrad)" />
          <Rect x="30" y="84" width="64" height="12" fill="#0B2F66" />
          <Circle cx="62" cy="126" r="14" fill="#FFFFFF" opacity="0.96" />
          <Rect x="59" y="119" width="6" height="14" rx="2" fill="#0B2F66" />
          <Rect x="55" y="123" width="14" height="6" rx="2" fill="#0B2F66" />
          <Rect x="42" y="147" width="40" height="3" rx="1.5" fill="rgba(11,47,102,0.20)" />
        </G>
        <Rect x="30" y="84" width="64" height="74" rx="8" fill="none" stroke="rgba(11,47,102,0.10)" />

        <G clipPath="url(#boxTwoClip)">
          <Rect x="104" y="106" width="46" height="52" fill="url(#boxGrad)" />
          <Rect x="104" y="106" width="46" height="9" fill="#14A7A0" />
          <Rect x="112" y="124" width="30" height="3" rx="1.5" fill="rgba(11,47,102,0.24)" />
          <Rect x="112" y="131" width="20" height="3" rx="1.5" fill="rgba(11,47,102,0.18)" />
          <Rect x="112" y="145" width="9" height="9" rx="2" fill="#14A7A0" />
        </G>
        <Rect x="104" y="106" width="46" height="52" rx="7" fill="none" stroke="rgba(11,47,102,0.10)" />

        <Rect x="168" y="84" width="14" height="9" rx="3" fill="#0B2F66" />
        <Rect x="170" y="92" width="10" height="6" fill="#E8F2FA" />
        <G clipPath="url(#bottleClip)">
          <Rect x="160" y="96" width="30" height="62" fill="url(#bottleGrad)" />
          <Rect x="162" y="132" width="26" height="24" fill="#14A7A0" opacity="0.75" />
          <Rect x="165" y="108" width="20" height="14" rx="3" fill="rgba(11,47,102,0.12)" />
          <Rect x="168" y="112" width="14" height="2.5" rx="1" fill="rgba(11,47,102,0.28)" />
          <Rect x="168" y="117" width="10" height="2.5" rx="1" fill="rgba(11,47,102,0.22)" />
        </G>
        <Rect x="160" y="96" width="30" height="62" rx="8" fill="none" stroke="rgba(11,47,102,0.10)" />

        <G transform="translate(196 68) rotate(12)">
          <Rect x="-17" y="-1" width="4" height="16" rx="1.5" fill="#0B2F66" />
          <Rect x="-14" y="3" width="14" height="8" rx="2" fill="#0B2F66" />
          <Rect x="0" y="0" width="56" height="14" rx="3" fill="#FFFFFF" stroke="#B9C9DA" />
          <Rect x="8" y="4" width="22" height="6" rx="2" fill="#14A7A0" opacity="0.65" />
          <Line x1="24" y1="2" x2="24" y2="6" stroke="rgba(11,47,102,0.28)" />
          <Line x1="31" y1="2" x2="31" y2="6" stroke="rgba(11,47,102,0.28)" />
          <Line x1="38" y1="2" x2="38" y2="6" stroke="rgba(11,47,102,0.28)" />
          <Rect x="56" y="6" width="24" height="2" fill="#8FA3BA" />
          <Line x1="80" y1="7" x2="84" y2="7" stroke="#8FA3BA" strokeLinecap="round" />
        </G>

        <G transform="translate(238 112) scale(0.55)">
          <Path d={GLOVE_PATH} fill="#6AD8D1" opacity="0.9" />
          <Rect x="8" y="54" width="44" height="8" rx="4" fill="#0E8A84" />
        </G>
        <G transform="translate(256 118) scale(0.55)">
          <Path d={GLOVE_PATH} fill="#2FBDB5" />
          <Rect x="8" y="54" width="44" height="8" rx="4" fill="#0E8A84" />
          <Path
            d="M 14 54 C 20 58 42 58 54 48"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="1.5"
            fill="none"
          />
        </G>

        <Rect x="16" y="160" width="288" height="8" rx="4" fill="rgba(255,255,255,0.26)" />

        <Circle cx="214" cy="46" r="1.6" fill="rgba(255,255,255,0.55)" />
        <Circle cx="228" cy="38" r="1.1" fill="rgba(255,255,255,0.38)" />
      </Svg>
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
