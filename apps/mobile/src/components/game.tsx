import { IconBoltFilled, IconDiamondFilled, IconFlameFilled, IconSnowflake } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Pressable, type StyleProp, Text, type TextStyle, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';

import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, fonts } from '@/theme/tokens';

import { Card, Display } from './ui';

export const GEM = '#6F86FF';
export const ICE = '#9FC2FF';

/** Batterie horizontale, remplie selon la part d'énergie restante. */
export function Battery({ value, max, width = 30, height = 16 }: { value: number; max: number; width?: number; height?: number }) {
  const { t } = useTheme();
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const inner = width - 8;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width, height, borderRadius: 5, borderWidth: 2.5, borderColor: t.ink, padding: 1.5, justifyContent: 'center' }}>
        <View style={{ width: Math.round(inner * ratio), height: height - 9, borderRadius: 2.5, backgroundColor: ratio > 0.2 ? BLUE : t.muted }} />
      </View>
      <View style={{ width: 3, height: 7, marginLeft: 1, borderRadius: 1.5, backgroundColor: t.ink }} />
    </View>
  );
}

/** Les trois compteurs du haut de l'accueil : série, gemmes, énergie. */
/**
 * Nombre qui défile jusqu'à sa nouvelle valeur et rebondit quand il change
 * (gemmes gagnées, énergie dépensée, série prolongée).
 */
export function AnimatedCount({ value, size = 26, color }: { value: number; size?: number; color?: string }) {
  const [shown, setShown] = useState(value);
  const previous = useRef(value);
  const pop = useSharedValue(1);
  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === value) return;
    pop.value = withSequence(withTiming(1.28, { duration: 140 }), withSpring(1, { damping: 6, stiffness: 200 }));
    const steps = Math.min(16, Math.abs(value - from));
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setShown(Math.round(from + ((value - from) * i) / steps));
      if (i >= steps) clearInterval(timer);
    }, 45);
    return () => clearInterval(timer);
  }, [value, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Animated.View style={style}>
      <Display size={size} color={color}>
        {String(shown)}
      </Display>
    </Animated.View>
  );
}

export function Counters() {
  const { t } = useTheme();
  const { me } = useGame();
  if (!me) return null;
  const chip = { height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 } as const;
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Série de ${me.streak.count} jours`}
        onPress={() => router.push('/serie')}
        style={[chip, { flex: 1, backgroundColor: t.invBg }]}>
        <IconFlameFilled size={22} color={t.invBlue} />
        <AnimatedCount value={me.streak.count} color={t.invFg} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${me.gems} gemmes, ouvrir la boutique`} onPress={() => router.push('/boutique')} style={{ flex: 1 }}>
        <Card radius={24} style={chip}>
          <IconDiamondFilled size={22} color={GEM} />
          <AnimatedCount value={me.gems} />
        </Card>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={me.energy.premium ? 'Énergie illimitée' : `Énergie : ${me.energy.value} sur ${me.energy.max}`}
        onPress={() => router.push('/energie')}
        style={{ flex: 1.4 }}>
        <Card radius={24} style={chip}>
          <IconBoltFilled size={22} color={BLUE} />
          {me.energy.premium ? <Display size={26}>∞</Display> : <AnimatedCount value={me.energy.value} />}
          <Battery value={me.energy.value} max={me.energy.max} />
        </Card>
      </Pressable>
    </View>
  );
}

export function EnergyChip({ value }: { value: number }) {
  const { t } = useTheme();
  return (
    <Card radius={18} style={{ height: 36, paddingLeft: 8, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <IconBoltFilled size={18} color={BLUE} />
      <Display size={22} color={t.ink} accessibilityLabel={`Énergie : ${value}`}>
        {String(value)}
      </Display>
    </Card>
  );
}

export function Cost({ value, inverted }: { value: number; inverted?: boolean }) {
  const { t } = useTheme();
  return (
    <View
      accessibilityLabel={`${value} points d’énergie`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 4, paddingRight: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: inverted ? 'rgba(255,255,255,0.22)' : t.soft }}>
      <IconBoltFilled size={14} color={inverted ? '#FFFFFF' : BLUE} />
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: inverted ? '#FFFFFF' : t.ink }}>{value}</Text>
    </View>
  );
}

/** Semaine de série : flamme pour un jour validé, flocon pour un jour sauvé par un gel. */
export function WeekStrip({ days, today, celebrateToday = false }: { days: { day: string; kind: 'lesson' | 'freeze' | null }[]; today: string; celebrateToday?: boolean }) {
  const { t } = useTheme();
  const letters = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  return (
    <View style={{ flexDirection: 'row' }}>
      {days.map((d) => {
        const isToday = d.day === today;
        const [y, m, dd] = d.day.split('-').map(Number);
        const letter = letters[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()];
        const size = isToday ? 38 : 32;
        return (
          <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: isToday ? t.ink : t.muted }}>{letter}</Text>
            {d.kind === 'lesson' ? (
              <Animated.View
                entering={isToday && celebrateToday ? ZoomIn.delay(900).springify().damping(8) : undefined}
                style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }}>
                <IconFlameFilled size={18} color="#FFFFFF" />
              </Animated.View>
            ) : d.kind === 'freeze' ? (
              <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: ICE, alignItems: 'center', justifyContent: 'center' }}>
                <IconSnowflake size={18} color="#0A0A0A" />
              </View>
            ) : (
              <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: isToday ? 2 : 0, borderStyle: 'dashed', borderColor: BLUE, backgroundColor: isToday ? 'transparent' : t.soft }} />
            )}
          </View>
        );
      })}
    </View>
  );
}

/** Texte avec une mise en forme minimale : **gras** et *italique*. */
export function Rich({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  const parts = children.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return (
    <Text style={style}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part.startsWith('**') ? (
            <Text style={{ fontFamily: fonts.bold }}>{part.slice(2, -2)}</Text>
          ) : part.startsWith('*') ? (
            <Text style={{ fontStyle: 'italic' }}>{part.slice(1, -1)}</Text>
          ) : (
            part
          )}
        </Fragment>
      ))}
    </Text>
  );
}
