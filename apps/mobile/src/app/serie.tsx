import { IconFlameFilled, IconSnowflake } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ICE, WeekStrip } from '@/components/game';
import { Body, Button, Card, Moliere, Display, Heading, Stage } from '@/components/ui';
import { playSound } from '@/lib/feedback';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';

export default function Serie() {
  const { t } = useTheme();
  const { me } = useGame();
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(0.4);
  const flicker = useSharedValue(1);

  useEffect(() => {
    playSound('serie');
    scale.value = withSpring(1, { damping: 7, stiffness: 120 });
    flicker.value = withSequence(withTiming(1.12, { duration: 260, easing: Easing.out(Easing.quad) }), withTiming(1, { duration: 320 }));
  }, [scale, flicker]);
  const flameStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value * flicker.value }] }));

  if (!me) return null;
  const count = me.streak.count;
  const usedFreeze = me.streak.days.some((d) => d.kind === 'freeze');
  const proceed = () => router.replace(me.pendingRewards.length > 0 ? '/coffre' : '/accueil');

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stage height={380 + insets.top}>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: insets.top + 60, alignItems: 'center' }, flameStyle]}>
          <IconFlameFilled size={230} color="rgba(255,255,255,0.18)" />
          <Display size={130} color="#FFFFFF" style={{ position: 'absolute', top: 70 }} accessibilityLabel={`${count} jours de série`}>
            {String(count)}
          </Display>
        </Animated.View>
        <Moliere halo size={96} mood="proud" style={{ position: 'absolute', right: 22, bottom: 30 }} />
      </Stage>
      <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 14 }}>
        <Heading main={count > 1 ? `${count} jours de série !` : 'Série lancée !'} size={42} center />
        <Body color={t.muted} style={{ textAlign: 'center', marginTop: -6 }}>
          {`Revenez demain pour passer à ${count + 1}.`}
        </Body>
        <Card style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 14 }}>
          <WeekStrip days={me.streak.days} today={me.today} />
        </Card>
        <View style={{ paddingVertical: 14, paddingHorizontal: 16, borderRadius: 24, backgroundColor: t.invBg, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: ICE, alignItems: 'center', justifyContent: 'center' }}>
            <IconSnowflake size={24} color="#0A0A0A" />
          </View>
          <View style={{ flex: 1 }}>
            <Body size={15} weight="semibold" color={t.invFg}>
              {usedFreeze ? 'Un gel a protégé votre série cette semaine.' : 'Un gel protège votre série un jour d’absence.'}
            </Body>
            <Body size={14} color={t.invMuted}>
              {`${me.freezes.count} sur ${me.freezes.max} en réserve`}
            </Body>
          </View>
        </View>
        <View style={{ flex: 1 }} />
        <Button label="Continuer" onPress={proceed} />
      </View>
    </View>
  );
}
