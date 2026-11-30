import { createElement, type ReactNode, useEffect, useId, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { FRAMES, type SvgNode } from './frames';

/** Humeurs du petit Molière, chacune dessinée dans frames.ts. */
export type Mood = 'happy' | 'proud' | 'kind' | 'surprised' | 'sleepy' | 'cheer';

const ELEMENTS: Record<string, unknown> = {
  g: G,
  path: Path,
  circle: Circle,
  ellipse: Ellipse,
  rect: Rect,
  defs: Defs,
  clipPath: ClipPath,
  radialGradient: RadialGradient,
  stop: Stop,
  text: SvgText,
};

/** Rend un nœud du dessin ; « UID » est remplacé pour que dégradés et masques restent propres à chaque Molière affiché. */
function draw(node: SvgNode, uid: string, key: number): ReactNode {
  const component = ELEMENTS[node.t];
  if (!component) return null;
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(node.p)) props[k] = v.includes('UID') ? v.replaceAll('UID', uid) : v;
  const children = node.x ?? node.c?.map((child, i) => draw(child, uid, i));
  return createElement(component as never, props, children);
}

/** Durée d'un clignement et intervalle aléatoire entre deux clignements. */
const BLINK_MS = 130;
const nextBlink = () => 2600 + Math.random() * 2800;

type Props = {
  mood?: Mood;
  /** Largeur en points ; la hauteur vaut 1,25 fois la largeur. */
  size: number;
  /** Respiration, clignement et petit saut au changement d'humeur. */
  animated?: boolean;
  /** Halo clair derrière le personnage, pour qu'il se détache sur un fond bleu. */
  halo?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Le petit Molière, mascotte de MOLY. */
export function Moliere({ mood = 'happy', size, animated = true, halo = false, style }: Props) {
  const reduced = useReducedMotion();
  const live = animated && !reduced;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [blink, setBlink] = useState(false);

  const breathe = useSharedValue(0);
  const hop = useSharedValue(0);
  const squash = useSharedValue(1);

  // Respiration lente et continue.
  useEffect(() => {
    if (!live) return;
    breathe.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [live, breathe]);

  // Petit saut (et léger écrasement à l'atterrissage) à chaque changement d'humeur.
  useEffect(() => {
    if (!live) return;
    const height = mood === 'cheer' || mood === 'proud' ? -14 : mood === 'surprised' ? -9 : mood === 'sleepy' ? 0 : -5;
    hop.value = withSequence(withTiming(height, { duration: 160, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 9, stiffness: 180 }));
    squash.value = withSequence(withTiming(1, { duration: 160 }), withTiming(0.94, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 220 }));
  }, [mood, live, hop, squash]);

  // Clignement des yeux à intervalle irrégulier, seulement quand les yeux sont ouverts.
  useEffect(() => {
    if (!live || !FRAMES[`${mood}Blink`]) return;
    let close: ReturnType<typeof setTimeout>;
    let open: ReturnType<typeof setTimeout>;
    const loop = () => {
      close = setTimeout(() => {
        setBlink(true);
        open = setTimeout(() => {
          setBlink(false);
          loop();
        }, BLINK_MS);
      }, nextBlink());
    };
    loop();
    return () => {
      clearTimeout(close);
      clearTimeout(open);
      setBlink(false);
    };
  }, [mood, live]);

  const motion = useAnimatedStyle(() => ({
    transform: [
      { translateY: hop.value - breathe.value * size * 0.012 },
      { scaleY: squash.value * (1 + breathe.value * 0.012) },
      { scaleX: 2 - squash.value },
    ],
  }));

  const frame = FRAMES[blink ? `${mood}Blink` : mood] ?? FRAMES.happy;
  const height = Math.round(size * 1.25);
  return (
    <View pointerEvents="none" style={style}>
      {halo ? (
        <View
          style={{
            position: 'absolute',
            alignSelf: 'center',
            bottom: -size * 0.12,
            width: size * 1.25,
            height: size * 1.25,
            borderRadius: size,
            backgroundColor: 'rgba(255,255,255,0.16)',
          }}
        />
      ) : null}
      <Animated.View style={[{ width: size, height, transformOrigin: 'bottom' }, motion]}>
        <Svg width={size} height={height} viewBox="0 0 200 250">
          {frame.map((node, i) => draw(node, uid, i))}
        </Svg>
      </Animated.View>
    </View>
  );
}
