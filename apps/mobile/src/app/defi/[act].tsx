import { IconClock, IconDiamondFilled, IconGift, IconTarget } from '@tabler/icons-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Cost, GEM } from '@/components/game';
import { SessionRunner } from '@/components/SessionRunner';
import { Body, Button, Moliere, Display, Heading, Stage } from '@/components/ui';
import { playSound } from '@/lib/feedback';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** Rideau de théâtre : chaque pan s'écarte à l'ouverture de l'écran. */
function Curtain({ side, width, height }: { side: 'left' | 'right'; width: number; height: number }) {
  const shift = useSharedValue(0);
  useEffect(() => {
    if (side === 'left') playSound('rideau');
    shift.value = withDelay(250, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [shift, side]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (side === 'left' ? -1 : 1) * shift.value * width * 0.22 }] }));
  const w = width * 0.36;
  const d = side === 'left' ? `M0 0H${w}C${w - 8} ${height * 0.3} ${w - 30} ${height * 0.6} ${w - 6} ${height}H0Z` : `M${w} 0H0C8 ${height * 0.3} 30 ${height * 0.6} 6 ${height}H${w}Z`;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, [side]: 0 }, style]}>
      <Svg width={w} height={height}>
        <Path d={d} fill="#0A0A0A" />
        <Path d={side === 'left' ? `M${w * 0.3} 30V${height}M${w * 0.6} 30V${height}` : `M${w * 0.4} 30V${height}M${w * 0.7} 30V${height}`} stroke="#2A2A2F" strokeWidth={3} />
      </Svg>
    </Animated.View>
  );
}

export default function ChallengeScreen() {
  const { act: raw } = useLocalSearchParams<{ act: string }>();
  const act = Number(raw);
  const { t } = useTheme();
  const { acts } = useGame();
  const insets = useSafeAreaInsets();
  const [started, setStarted] = useState(false);
  const target = acts.find((a) => a.number === act);

  if (started) return <SessionRunner kind="challenge" act={act} />;
  const height = 420 + insets.top;
  const next = acts.find((a) => a.number === act + 1);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stage height={height}>
        <Curtain side="left" width={390} height={height} />
        <Curtain side="right" width={390} height={height} />
        <Animated.View entering={FadeIn.delay(500)} style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 110, alignItems: 'center', gap: 4 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 1.5, textTransform: 'uppercase', color: 'rgba(255,255,255,0.85)' }}>
            Fin de l’acte {ROMAN[act - 1] ?? act}
          </Text>
          <Display size={64} color="#FFFFFF" style={{ textAlign: 'center', paddingHorizontal: 90 }} adjustsFontSizeToFit numberOfLines={2}>
            {target?.name ?? ''}
          </Display>
        </Animated.View>
        <Moliere halo size={104} style={{ position: 'absolute', left: 0, right: 0, bottom: 26, alignItems: 'center' }} />
      </Stage>
      <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 14 }}>
        <Heading lead="Défi" main="de fin d’acte" size={40} center />
        <Body color={t.muted} style={{ textAlign: 'center' }}>
          {target ? `${target.challenge.questions} questions sur tout l’acte. Réussissez-en ${target.challenge.passMark} pour ${next ? `lever le rideau sur l’acte ${ROMAN[act] ?? act + 1}` : 'terminer le parcours'}.` : ''}
        </Body>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: t.soft }}>
            <IconTarget size={18} color={t.ink} />
            <Body size={14} weight="semibold">{`${target?.challenge.questions ?? 10} questions`}</Body>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: t.soft }}>
            <IconClock size={18} color={t.ink} />
            <Body size={14} weight="semibold">4 min</Body>
          </View>
          {target ? <Cost value={target.challenge.energyCost} /> : null}
        </View>
        <View style={{ paddingVertical: 12, paddingHorizontal: 16, borderRadius: 22, backgroundColor: t.invBg, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: t.invMuted }}>À gagner</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <IconDiamondFilled size={20} color={GEM} />
            <Display size={24} color={t.invFg}>
              +50
            </Display>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <IconGift size={20} color={t.invBlue} />
            <Body size={15} weight="semibold" color={t.invFg}>
              Coffre de l’acte
            </Body>
          </View>
        </View>
        <View style={{ flex: 1 }} />
        <Button label="Relever le défi" disabled={target?.challenge.state === 'locked'} onPress={() => setStarted(true)} />
        <Button label="Réviser d’abord" kind="ghost" onPress={() => router.replace('/revision')} />
      </View>
    </View>
  );
}
