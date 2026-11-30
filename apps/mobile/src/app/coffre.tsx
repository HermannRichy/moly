import { IconBoltFilled, IconDiamondFilled, IconGift } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GEM } from '@/components/game';
import { Body, Button, Display, Heading, Stage } from '@/components/ui';
import { buzz, playSound } from '@/lib/feedback';
import type { Reward } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE } from '@/theme/tokens';

/** Récompenses en attente, ouvertes une à une : le coffre tremble, on touche, il s'ouvre. */
export default function Coffre() {
  const { t } = useTheme();
  const { me, claim } = useGame();
  const insets = useSafeAreaInsets();
  const [opened, setOpened] = useState<{ label: string; reward: Reward } | null>(null);
  const [busy, setBusy] = useState(false);
  const shake = useSharedValue(0);

  const next = me?.pendingRewards[0] ?? null;

  useEffect(() => {
    shake.value = withRepeat(withSequence(withTiming(-6, { duration: 70 }), withTiming(6, { duration: 70 }), withTiming(0, { duration: 70, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 900 })), -1);
  }, [shake]);
  const chestStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake.value}deg` }] }));

  const open = async () => {
    if (!next || busy) return;
    setBusy(true);
    try {
      const reward = await claim(next.key);
      buzz('success');
      playSound('coffre');
      if (reward.gems > 0) setTimeout(() => playSound('gemmes'), 450);
      setOpened({ label: next.label, reward });
    } catch {
      buzz('error');
      setOpened(null);
    } finally {
      setBusy(false);
    }
  };

  const proceed = () => {
    if (me && me.pendingRewards.length > 0) setOpened(null);
    else router.replace('/accueil');
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stage height={400 + insets.top}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 70, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          {opened ? (
            <Animated.View entering={ZoomIn.springify()} style={{ alignItems: 'center', gap: 12 }}>
              {opened.reward.gems > 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <IconDiamondFilled size={56} color="#FFFFFF" />
                  <Display size={84} color="#FFFFFF">{`+${opened.reward.gems}`}</Display>
                </View>
              ) : null}
              {opened.reward.energy > 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <IconBoltFilled size={36} color="#FFFFFF" />
                  <Display size={48} color="#FFFFFF">{`+${opened.reward.energy}`}</Display>
                </View>
              ) : null}
            </Animated.View>
          ) : next ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Ouvrir : ${next.label}`} onPress={open}>
              <Animated.View style={[{ width: 170, height: 170, borderRadius: 44, backgroundColor: '#0A0A0A', alignItems: 'center', justifyContent: 'center' }, chestStyle]}>
                <IconGift size={96} color="#FFFFFF" />
              </Animated.View>
            </Pressable>
          ) : null}
        </View>
      </Stage>
      <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 12 }}>
        <Heading main={opened ? opened.label : next ? next.label : 'Tout est récupéré'} size={38} center />
        <Body color={t.muted} style={{ textAlign: 'center' }}>
          {opened
            ? me && me.pendingRewards.length > 0
              ? `Encore ${me.pendingRewards.length} récompense${me.pendingRewards.length > 1 ? 's' : ''} à ouvrir.`
              : 'Bien joué !'
            : next
              ? 'Touchez le coffre pour l’ouvrir.'
              : ''}
        </Body>
        {me ? (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <IconDiamondFilled size={18} color={GEM} />
              <Body weight="semibold">{String(me.gems)}</Body>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <IconBoltFilled size={18} color={BLUE} />
              <Body weight="semibold">{String(me.energy.value)}</Body>
            </View>
          </View>
        ) : null}
        <View style={{ flex: 1 }} />
        {opened || !next ? <Button label="Continuer" onPress={proceed} /> : <Button label={busy ? 'Ouverture…' : 'Ouvrir'} disabled={busy} onPress={open} />}
        {!opened && next ? <Button label="Plus tard" kind="ghost" onPress={() => router.replace('/accueil')} /> : null}
      </View>
    </View>
  );
}
