import { IconFlameFilled } from '@tabler/icons-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { buzz, playSound } from '@/lib/feedback';

import { Display } from './ui';

const SPARKS = Array.from({ length: 10 }, (_, i) => ({ angle: (i / 10) * Math.PI * 2 + 0.3, distance: 92 + (i % 3) * 18, size: 6 + (i % 3) * 3 }));

/** Étincelle projetée hors de la flamme quand elle s'embrase. */
function Spark({ angle, distance, size, delay }: { angle: number; distance: number; size: number; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [p, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value < 0.15 ? p.value / 0.15 : 1 - (p.value - 0.15) / 0.85,
    transform: [{ translateX: Math.cos(angle) * distance * p.value }, { translateY: Math.sin(angle) * distance * p.value }, { scale: 1 - p.value * 0.5 }],
  }));
  return <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: '#FFFFFF' }, style]} />;
}

/**
 * La flamme de série qui passe de N à N + 1 : elle couve, s'embrase en projetant des étincelles,
 * l'ancien nombre s'envole et le nouveau monte à sa place, puis la flamme continue de vaciller.
 */
export function StreakFlame({ from, to }: { from: number; to: number }) {
  const reduced = useReducedMotion();
  const [rolled, setRolled] = useState(reduced);
  const grow = useSharedValue(reduced ? 1 : 0.55);
  const glow = useSharedValue(reduced ? 1 : 0.35);
  const flicker = useSharedValue(0);
  const roll = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (reduced) return;
    // 1. La flamme s'embrase.
    grow.value = withDelay(350, withSequence(withSpring(1.18, { damping: 6, stiffness: 140 }), withSpring(1, { damping: 8, stiffness: 120 })));
    glow.value = withDelay(350, withTiming(1, { duration: 420 }));
    // 2. Le nombre change.
    const t1 = setTimeout(() => {
      playSound('serie');
      buzz('success');
      setRolled(true);
      roll.value = withSpring(1, { damping: 11, stiffness: 140 });
    }, 720);
    // 3. Vacillement continu.
    flicker.value = withDelay(1200, withRepeat(withTiming(1, { duration: 520, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => clearTimeout(t1);
  }, [reduced, grow, glow, roll, flicker]);

  const outer = useAnimatedStyle(() => ({
    opacity: 0.12 + glow.value * 0.16,
    transform: [{ scale: grow.value * (1 + flicker.value * 0.04) }, { rotate: `${(flicker.value - 0.5) * 3}deg` }],
  }));
  const middle = useAnimatedStyle(() => ({
    opacity: glow.value * 0.32,
    transform: [{ translateY: 40 }, { scale: grow.value * (0.72 - flicker.value * 0.04) }, { rotate: `${(0.5 - flicker.value) * 5}deg` }],
  }));
  const core = useAnimatedStyle(() => ({
    opacity: glow.value * 0.55,
    transform: [{ translateY: 76 }, { scale: grow.value * (0.42 + flicker.value * 0.05) }],
  }));
  const oldNumber = useAnimatedStyle(() => ({ opacity: 1 - roll.value, transform: [{ translateY: -roll.value * 60 }, { scale: 1 - roll.value * 0.3 }] }));
  const newNumber = useAnimatedStyle(() => ({ opacity: roll.value, transform: [{ translateY: (1 - roll.value) * 70 }, { scale: 0.7 + roll.value * 0.3 }] }));

  return (
    <View accessible accessibilityLabel={`${to} jours de série`} style={{ width: 240, height: 250, alignItems: 'center', justifyContent: 'flex-start' }}>
      <Animated.View style={[{ position: 'absolute', top: 0 }, outer]}>
        <IconFlameFilled size={240} color="#FFFFFF" />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', top: 0 }, middle]}>
        <IconFlameFilled size={240} color="#FFFFFF" />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', top: 0 }, core]}>
        <IconFlameFilled size={240} color="#FFFFFF" />
      </Animated.View>
      {rolled && !reduced ? (
        <View style={{ position: 'absolute', top: 150, left: 120 }}>
          {SPARKS.map((s, i) => (
            <Spark key={i} {...s} delay={i * 18} />
          ))}
        </View>
      ) : null}
      <View style={{ position: 'absolute', top: 84, height: 140, alignItems: 'center', justifyContent: 'center' }}>
        {!reduced ? (
          <Animated.View style={[{ position: 'absolute' }, oldNumber]}>
            <Display size={124} color="#FFFFFF">
              {String(from)}
            </Display>
          </Animated.View>
        ) : null}
        <Animated.View style={newNumber}>
          <Display size={124} color="#FFFFFF">
            {String(to)}
          </Display>
        </Animated.View>
      </View>
    </View>
  );
}
