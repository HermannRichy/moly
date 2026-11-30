import { IconCheck, IconClockHour4, IconLockFilled, IconRoute, IconStarFilled, IconTrophyFilled } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { type ComponentRef, useEffect, useMemo, useRef } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { TabBar } from '@/components/TabBar';
import { Body, Moliere, Display, Heading } from '@/components/ui';
import { Cost } from '@/components/game';
import { buzz } from '@/lib/feedback';
import type { Act as ApiAct, Scene as ApiScene, SceneState } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, BLUE_DARK, fonts } from '@/theme/tokens';

const ACT_HEIGHT = 72;
const FIRST_OFFSET = 86;
const SPACING = 112;
const ACT_BOTTOM = 96;
const X_PATTERN = [0.64, 0.36, 0.62, 0.34, 0.62, 0.36];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

type Scene = { scene: ApiScene; index: number; cx: number; cy: number; state: SceneState };
type Act = { act: ApiAct; top: number; scenes: Scene[]; done: number; locked: boolean; challenge: { cx: number; cy: number } };

function curve(x1: number, y1: number, x2: number, y2: number): string {
  const my = (y1 + y2) / 2;
  return `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`;
}

export default function Carte() {
  const { t } = useTheme();
  const { acts: catalog } = useGame();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const { acts, height, currentY, doneCount, total } = useMemo(() => {
    const out: Act[] = [];
    let y = 0;
    let focus = 0;
    let index = 0;
    for (const act of catalog) {
      const top = y;
      const scenes = act.scenes.map((scene, i): Scene => {
        const cy = top + ACT_HEIGHT + FIRST_OFFSET + i * SPACING;
        if (scene.state === 'current') focus = cy;
        return { scene, index: index++, cx: Math.round(X_PATTERN[i % X_PATTERN.length] * width), cy, state: scene.state };
      });
      const challenge = { cx: Math.round(width / 2), cy: top + ACT_HEIGHT + FIRST_OFFSET + act.scenes.length * SPACING };
      if (act.challenge.state === 'ready' && focus === 0) focus = challenge.cy;
      out.push({
        act,
        top,
        scenes,
        done: scenes.filter((s) => s.state === 'done' || s.state === 'perfect').length,
        locked: !act.unlocked,
        challenge,
      });
      y = challenge.cy + ACT_BOTTOM;
    }
    const all = out.flatMap((a) => a.scenes);
    return { acts: out, height: y, currentY: focus, doneCount: all.filter((s) => s.state === 'done' || s.state === 'perfect').length, total: all.length };
  }, [catalog, width]);

  // Au premier affichage, on amène la scène à jouer au milieu de l'écran.
  useEffect(() => {
    const timer = setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, currentY - 220), animated: true }), 250);
    return () => clearTimeout(timer);
  }, [currentY]);

  const open = (scene: Scene) => {
    if (scene.state === 'locked' || scene.state === 'soon') {
      buzz('error');
      return;
    }
    buzz('light');
    router.push({ pathname: '/lecon/[id]', params: { id: scene.scene.id } });
  };
  const openChallenge = (act: Act) => {
    if (act.act.challenge.state === 'locked') {
      buzz('error');
      return;
    }
    buzz('light');
    router.push({ pathname: '/defi/[act]', params: { act: String(act.act.number) } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView ref={scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 130 }}>
        <Animated.View entering={FadeIn.duration(320)}>
        <View style={{ paddingHorizontal: 24, marginBottom: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Heading lead="Votre" main="parcours" size={38} />
          <View
            accessibilityLabel={`${doneCount} scènes terminées sur ${total}`}
            style={{ height: 44, paddingLeft: 12, paddingRight: 16, borderRadius: 22, backgroundColor: t.invBg, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <IconRoute size={22} color={t.invBlue} />
            <Display size={24} color={t.invFg}>
              {doneCount} / {total}
            </Display>
          </View>
        </View>

        <View style={{ height }}>
          <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
            {acts.flatMap((act) =>
              [...act.scenes, { scene: { id: `defi-${act.act.number}` }, cx: act.challenge.cx, cy: act.challenge.cy, state: act.act.challenge.state === 'locked' ? 'locked' : 'done' } as Scene].map((scene, i, list) => {
                const prev = list[i - 1];
                const reached = scene.state !== 'locked' && scene.state !== 'soon';
                const d = prev ? curve(prev.cx, prev.cy, scene.cx, scene.cy) : curve(scene.cx, act.top + ACT_HEIGHT, scene.cx, scene.cy);
                return (
                  <Path
                    key={scene.scene.id}
                    d={d}
                    fill="none"
                    stroke={reached ? BLUE : t.dim}
                    strokeOpacity={reached ? 1 : 0.55}
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeDasharray="2 14"
                  />
                );
              }),
            )}
          </Svg>

          {acts.map((act) => {
            const title = { numeral: ROMAN[act.act.number - 1] ?? String(act.act.number), name: act.act.name };
            return (
              <View key={`acte-${act.act.number}`}>
                <View
                  accessibilityRole="header"
                  accessibilityLabel={`Acte ${title.numeral}, ${title.name}${act.locked ? ', verrouillé' : `, ${act.done} scènes sur ${act.scenes.length}`}`}
                  style={{
                    position: 'absolute',
                    left: 24,
                    right: 24,
                    top: act.top,
                    height: ACT_HEIGHT,
                    overflow: 'hidden',
                    paddingHorizontal: 20,
                    borderRadius: 24,
                    backgroundColor: t.invBg,
                    opacity: act.locked ? 0.55 : 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                  <Display size={100} color={t.invFg} style={{ position: 'absolute', right: 96, top: -16, opacity: 0.1 }}>
                    {title.numeral}
                  </Display>
                  <View style={{ flexShrink: 1 }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: t.invMuted }}>Acte {title.numeral}</Text>
                    <Display size={26} color={t.invFg} numberOfLines={1} adjustsFontSizeToFit>
                      {title.name}
                    </Display>
                  </View>
                  {act.locked ? (
                    <IconLockFilled size={24} color={t.invMuted} />
                  ) : (
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: t.invFg }}>
                        {act.done} sur {act.scenes.length}
                      </Text>
                      <View style={{ width: 84, height: 8, borderRadius: 4, backgroundColor: 'rgba(128,128,128,0.35)', overflow: 'hidden' }}>
                        <View style={{ width: `${(act.done / act.scenes.length) * 100}%`, height: 8, borderRadius: 4, backgroundColor: t.invBlue }} />
                      </View>
                    </View>
                  )}
                </View>
                {act.scenes.map((scene) => (
                  <SceneNode key={scene.scene.id} scene={scene} width={width} onPress={() => open(scene)} />
                ))}
                <ChallengeNode act={act} onPress={() => openChallenge(act)} />
              </View>
            );
          })}
        </View>
              </Animated.View>
      </ScrollView>
      <TabBar active="carte" />
    </View>
  );
}

function SceneNode({ scene, width, onPress }: { scene: Scene; width: number; onPress: () => void }) {
  const { t } = useTheme();
  const { scene: lesson, index, cx, cy, state } = scene;
  const current = state === 'current';
  const soon = state === 'soon';
  const locked = state === 'locked' || soon;
  const size = current ? 96 : 72;
  const finished = state === 'done' || state === 'perfect';
  const face = finished ? BLUE : current ? t.card : t.soft;
  const edge = locked ? t.edge : BLUE_DARK;
  const title = `${lesson.title.lead} ${lesson.title.main}`;
  const onRight = cx < width / 2;
  const labelWidth = Math.min(160, (onRight ? width - cx : cx) - size / 2 - 30);

  const pulse = useSharedValue(1);
  const hop = useSharedValue(0);
  useEffect(() => {
    if (!current) return;
    pulse.value = withRepeat(withTiming(1.18, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true);
    hop.value = withRepeat(
      withSequence(withTiming(-8, { duration: 380, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 380, easing: Easing.in(Easing.quad) }), withTiming(0, { duration: 1400 })),
      -1,
    );
  }, [current, pulse, hop]);
  const haloStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const coqStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));

  return (
    <>
      {current ? (
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', left: cx - 66, top: cy - 66, width: 132, height: 132, borderRadius: 66, backgroundColor: BLUE, opacity: 0.2 }, haloStyle]}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Scène ${index + 1}, ${title}, ${soon ? 'bientôt disponible' : locked ? 'verrouillée' : current ? 'à jouer' : state === 'perfect' ? 'terminée sans faute' : 'terminée'}`}
        accessibilityState={{ disabled: locked }}
        onPress={onPress}
        style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size + 7 }}>
        {({ pressed }) => (
          <View style={{ flex: 1, borderRadius: size / 2, backgroundColor: edge, paddingBottom: pressed && !locked ? 2 : 7, marginTop: pressed && !locked ? 5 : 0 }}>
            <View
              style={{
                flex: 1,
                borderRadius: size / 2,
                backgroundColor: face,
                borderWidth: current ? 5 : soon ? 2 : 0,
                borderStyle: soon ? 'dashed' : 'solid',
                borderColor: soon ? t.dim : BLUE,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {state === 'perfect' ? <IconStarFilled size={32} color="#FFFFFF" /> : null}
              {state === 'done' ? <IconCheck size={32} color="#FFFFFF" strokeWidth={3} /> : null}
              {current ? (
                <Display size={38} color={t.blueText}>
                  {String(index + 1)}
                </Display>
              ) : null}
              {state === 'locked' ? <IconLockFilled size={26} color={t.muted} /> : null}
              {soon ? <IconClockHour4 size={26} color={t.muted} /> : null}
            </View>
          </View>
        )}
      </Pressable>
      {current ? (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - 44, top: cy - size / 2 - 72 }, coqStyle]}>
          <Moliere size={88} />
        </Animated.View>
      ) : null}
      <View
        pointerEvents="none"
        style={[
          { position: 'absolute', top: cy - (current ? 34 : 22), width: labelWidth },
          onRight ? { left: cx + size / 2 + 14 } : { left: cx - size / 2 - 14 - labelWidth },
          current
            ? { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 18, backgroundColor: t.invBg }
            : { alignItems: onRight ? 'flex-start' : 'flex-end' },
        ]}>
        <Body size={13} weight="semibold" color={current ? t.invMuted : t.muted}>
          {soon ? 'Bientôt' : `Scène ${index + 1}`}
          {current && lesson.minutes ? ` · ${lesson.minutes} min` : ''}
        </Body>
        <Body
          size={15}
          weight="semibold"
          color={current ? t.invFg : locked ? t.muted : t.ink}
          numberOfLines={3}
          style={{ lineHeight: 19, textAlign: current || onRight ? 'left' : 'right' }}>
          {title}
        </Body>
      </View>
    </>
  );
}

function ChallengeNode({ act, onPress }: { act: Act; onPress: () => void }) {
  const { t } = useTheme();
  const { cx, cy } = act.challenge;
  const state = act.act.challenge.state;
  const size = 84;
  const face = state === 'passed' ? BLUE : state === 'ready' ? t.invBg : t.soft;
  const fg = state === 'passed' ? '#FFFFFF' : state === 'ready' ? t.invBlue : t.muted;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Défi de fin d’acte ${ROMAN[act.act.number - 1] ?? act.act.number}, ${state === 'passed' ? 'réussi' : state === 'ready' ? 'disponible' : 'verrouillé'}`}
        accessibilityState={{ disabled: state === 'locked' }}
        onPress={onPress}
        style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size + 7, transform: [{ rotate: '45deg' }] }}>
        {({ pressed }) => (
          <View style={{ flex: 1, borderRadius: 24, backgroundColor: state === 'locked' ? t.edge : BLUE_DARK, paddingBottom: pressed && state !== 'locked' ? 2 : 7, marginTop: pressed && state !== 'locked' ? 5 : 0 }}>
            <View style={{ flex: 1, borderRadius: 24, backgroundColor: face, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ transform: [{ rotate: '-45deg' }] }}>
                {state === 'locked' ? <IconLockFilled size={28} color={fg} /> : <IconTrophyFilled size={32} color={fg} />}
              </View>
            </View>
          </View>
        )}
      </Pressable>
      <View pointerEvents="none" style={{ position: 'absolute', left: cx + size / 2 + 18, top: cy - 24, width: 140 }}>
        <Body size={13} weight="semibold" color={t.muted}>
          Défi de l’acte
        </Body>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Body size={15} weight="semibold" color={state === 'locked' ? t.muted : t.ink}>
            {state === 'passed' ? 'Réussi' : `${act.act.challenge.questions} questions`}
          </Body>
          {state === 'ready' ? <Cost value={act.act.challenge.energyCost} /> : null}
        </View>
      </View>
    </>
  );
}
