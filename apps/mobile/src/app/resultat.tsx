import { IconDiamondFilled, IconFlameFilled } from '@tabler/icons-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { BounceIn, Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GEM } from '@/components/game';
import { Body, Button, Display, Grain, Heading, Moliere, ProgressBar, Stage, Tile } from '@/components/ui';
import { playSound } from '@/lib/feedback';
import type { Outcome } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, fonts } from '@/theme/tokens';

const CONFETTI = [
  { x: 36, y: 70, w: 12, h: 22, color: '#FFFFFF', rot: '20deg' },
  { x: 320, y: 64, w: 12, h: 22, color: '#0A0A0A', rot: '-25deg' },
  { x: 96, y: 44, w: 14, h: 14, color: '#0A0A0A', rot: '0deg' },
  { x: 268, y: 150, w: 14, h: 14, color: '#FFFFFF', rot: '0deg' },
  { x: 22, y: 190, w: 12, h: 22, color: '#9DB0FF', rot: '50deg' },
  { x: 346, y: 200, w: 12, h: 22, color: '#FFFFFF', rot: '-40deg' },
  { x: 170, y: 40, w: 12, h: 12, color: '#9DB0FF', rot: '0deg' },
  { x: 232, y: 58, w: 12, h: 22, color: '#FFFFFF', rot: '60deg' },
];

export default function Resultat() {
  const params = useLocalSearchParams<{ data: string; lesson: string }>();
  const outcome = JSON.parse(params.data ?? '{}') as Outcome;
  const { t } = useTheme();
  const { me } = useGame();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const stage = Math.min(300, Math.round(height * 0.36));
  const failedChallenge = outcome.kind === 'challenge' && outcome.passed === false;

  const [shownXp, setShownXp] = useState(0);
  const [levelUp, setLevelUp] = useState(false);
  useEffect(() => {
    playSound(failedChallenge ? 'defiRate' : outcome.kind === 'challenge' ? 'defi' : 'fin');
    const levelTimer = outcome.newLevel
      ? setTimeout(() => {
          setLevelUp(true);
          playSound('niveau');
        }, 1100)
      : undefined;
    let i = 0;
    const counter = setInterval(() => {
      i += 1;
      setShownXp(Math.round((outcome.xp * i) / 20));
      if (i >= 20) clearInterval(counter);
    }, 35);
    return () => {
      clearInterval(counter);
      if (levelTimer) clearTimeout(levelTimer);
    };
  }, [outcome.xp, outcome.newLevel, failedChallenge]);

  const proceed = () => {
    if (outcome.streakExtended) router.replace('/serie');
    else if ((me?.pendingRewards.length ?? 0) > 0) router.replace('/coffre');
    else router.replace('/accueil');
  };

  const title =
    outcome.kind === 'challenge' ? (outcome.passed ? { lead: 'Défi', main: 'réussi !' } : { lead: 'Presque', main: 'au bout !' }) : outcome.kind === 'review' ? { lead: 'Révision', main: 'terminée !' } : { lead: 'Leçon', main: 'terminée !' };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stage height={stage + insets.top}>
        {failedChallenge ? null : (
          <View style={{ position: 'absolute', left: 0, right: 0, top: insets.top - 20, bottom: 0, alignItems: 'center' }}>
            <View style={{ width: 390, flex: 1 }}>
              {CONFETTI.map((c, i) => (
                <Confetto key={i} index={i} {...c} />
              ))}
              <View style={{ position: 'absolute', left: 22, top: 128, transform: [{ rotate: '-10deg' }], paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4, borderRadius: 18, backgroundColor: '#0A0A0A' }}>
                <Display size={34} color="#FFFFFF">
                  +{shownXp} XP
                </Display>
              </View>
              <View style={{ position: 'absolute', right: 24, top: 104, transform: [{ rotate: '9deg' }], paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4, borderRadius: 18, backgroundColor: '#FFFFFF' }}>
                <Display size={34} color="#0A0A0A">
                  {outcome.percent} %
                </Display>
              </View>
            </View>
          </View>
        )}
        <Animated.View entering={BounceIn.delay(120).duration(700)} style={{ position: 'absolute', left: 0, right: 0, bottom: 12, alignItems: 'center' }}>
          <Moliere halo size={Math.min(200, Math.round(stage * 0.66))} mood={failedChallenge ? 'kind' : outcome.percent === 100 ? 'cheer' : 'happy'} />
        </Animated.View>
      </Stage>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 2, paddingBottom: insets.bottom + 12, gap: 12 }}>
        <Heading lead={title.lead} main={title.main} size={46} center />
        {failedChallenge ? (
          <Body color={t.muted} style={{ textAlign: 'center' }}>
            {`${outcome.correct} bonnes réponses sur ${outcome.total}. Révisez un peu, puis retentez le défi.`}
          </Body>
        ) : null}
        {outcome.newLevel ? (
          <Animated.View entering={ZoomIn.delay(900).springify()} accessibilityLiveRegion="polite" style={{ paddingVertical: 12, paddingHorizontal: 16, borderRadius: 24, backgroundColor: BLUE, alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: '#FFFFFF' }}>Niveau supérieur</Text>
            <Display size={30} color="#FFFFFF">
              {`Niveau ${outcome.newLevel.level} · ${outcome.newLevel.title}`}
            </Display>
          </Animated.View>
        ) : null}
        <Animated.View entering={FadeInDown.delay(250).duration(380)} style={{ flexDirection: 'row', gap: 10 }}>
          <Tile big={`${outcome.percent} %`} small="bonnes réponses" />
          <Tile big={`+${outcome.xp}`} small="XP gagnés" />
          {outcome.gems > 0 ? (
            <Tile big={`+${outcome.gems}`} small="gemmes" icon={<IconDiamondFilled size={20} color={GEM} />} />
          ) : (
            <Tile big={String(outcome.streak)} small={outcome.streak > 1 ? 'jours de série' : 'jour de série'} icon={<IconFlameFilled size={22} color={t.blueText} />} />
          )}
        </Animated.View>
        {me ? (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Body size={14} weight="semibold">{`Niveau ${me.level.level} · ${me.level.title}`}</Body>
              {me.level.needed ? (
                <Body size={14} color={t.muted}>
                  {`${me.level.current} / ${me.level.needed} XP`}
                </Body>
              ) : null}
            </View>
            <ProgressBar value={me.level.current} max={me.level.needed ?? me.level.current} />
          </View>
        ) : null}
        <View style={{ flex: 1 }} />
        <Button label="Continuer" onPress={proceed} />
        {outcome.percent < 100 && params.lesson ? (
          <Button label="Refaire la leçon" kind="ghost" onPress={() => router.replace({ pathname: '/lecon/[id]', params: { id: params.lesson } })} />
        ) : null}
      </ScrollView>
      {levelUp && outcome.newLevel ? (
        <Animated.View
          entering={FadeIn.duration(260)}
          accessibilityViewIsModal
          accessibilityLiveRegion="assertive"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 10 }}>
          <Grain />
          {CONFETTI.map((c, i) => (
            <Confetto key={`n${i}`} index={i} {...c} />
          ))}
          <Animated.View entering={ZoomIn.delay(120).springify()}>
            <Moliere halo size={200} mood="cheer" />
          </Animated.View>
          <Text style={{ marginTop: 18, fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(255,255,255,0.85)' }}>Niveau supérieur</Text>
          <Animated.View entering={FadeInDown.delay(260).duration(380)} style={{ alignItems: 'center' }}>
            <Display size={72} color="#FFFFFF">{`Niveau ${outcome.newLevel.level}`}</Display>
            <Display size={34} color="#FFFFFF">
              {outcome.newLevel.title}
            </Display>
          </Animated.View>
          <View style={{ alignSelf: 'stretch', marginTop: 28 }}>
            <Button label="Continuer" kind="white" onPress={() => setLevelUp(false)} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Confetti qui tombe du haut de la scène jusqu'à sa place, en tournant. */
function Confetto({ index, x, y, w, h, color, rot }: { index: number; x: number; y: number; w: number; h: number; color: string; rot: string }) {
  const fall = useSharedValue(-y - 60);
  const spin = useSharedValue(-180);
  useEffect(() => {
    const delay = 80 + index * 70;
    fall.value = withDelay(delay, withTiming(0, { duration: 900, easing: Easing.out(Easing.cubic) }));
    spin.value = withDelay(delay, withTiming(0, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [index, fall, spin]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: fall.value }, { rotate: `${spin.value}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y }, style]}>
      <View style={{ width: w, height: h, borderRadius: w === h ? 7 : 4, backgroundColor: color, transform: [{ rotate: rot }] }} />
    </Animated.View>
  );
}
