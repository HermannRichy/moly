import { IconBoltFilled, IconCrown, IconDiamondFilled, IconPlayerPlayFilled } from '@tabler/icons-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Battery, GEM } from '@/components/game';
import { Option, Sheet } from '@/components/Sheet';
import { Body, Card, Moliere, Display } from '@/components/ui';
import { buzz, playSound } from '@/lib/feedback';
import { ApiError, formatDuration, type Me } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE } from '@/theme/tokens';

export default function Energie() {
  const { t } = useTheme();
  const { needed } = useLocalSearchParams<{ needed?: string }>();
  const { me, buy, api, setMe } = useGame();
  const [message, setMessage] = useState<string | null>(null);
  const [left, setLeft] = useState(me?.energy.refillInSeconds ?? 0);

  useEffect(() => {
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 60)), 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!me) return null;
  const { value, max } = me.energy;
  const lacking = Number(needed ?? 0);

  const purchase = async (item: 'energy_10' | 'energy_full') => {
    setMessage(null);
    try {
      await buy(item);
      buzz('success');
      playSound('achat');
      if (lacking > 0 && router.canGoBack()) router.back();
    } catch (e) {
      buzz('error');
      if (e instanceof ApiError && e.code === 'gems') setMessage('Pas assez de gemmes. Terminez des leçons et des quêtes pour en gagner.');
      else if (e instanceof ApiError && e.code === 'energy_full') setMessage('Votre énergie est déjà au maximum.');
      else setMessage('L’achat n’a pas abouti. Vérifiez votre connexion.');
    }
  };

  const watchAd = async () => {
    try {
      setMe(await api<Me>('/v2/energy/ad', { method: 'POST' }));
    } catch {
      setMessage('Les vidéos arrivent bientôt.');
    }
  };

  return (
    <Sheet lead="Votre" main="énergie">
      <Card style={{ padding: 22, alignItems: 'center', gap: 10 }}>
        <Moliere size={90} mood={value === 0 ? 'sleepy' : 'happy'} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconBoltFilled size={34} color={BLUE} />
          <Display size={56} accessibilityLabel={`${value} points d’énergie sur ${max}`}>
            {me.energy.premium ? '∞' : `${value}`}
          </Display>
          <Battery value={value} max={max} width={52} height={26} />
        </View>
        <Body color={t.muted} style={{ textAlign: 'center' }}>
          {lacking > 0 ? `Il vous faut ${lacking} points pour continuer.` : `Sur ${max}. Chaque étape d’une leçon coûte ${me.energy.stepCost.lesson} points.`}
        </Body>
        <View style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: t.soft }}>
          <Body size={14} weight="semibold">{`Recharge complète à minuit, dans ${formatDuration(left)}`}</Body>
        </View>
        <Body size={14} color={t.muted} style={{ textAlign: 'center' }}>
          {`${me.energy.comboEvery} bonnes réponses d’affilée rendent 5 points.`}
        </Body>
      </Card>

      {message ? (
        <Body size={15} weight="semibold" color={t.blueText} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
          {message}
        </Body>
      ) : null}

      <Option icon={<IconDiamondFilled size={24} color={GEM} />} title="+10 points" detail="Avec vos gemmes" price={me.shop.energy_10} onPress={() => purchase('energy_10')} />
      <Option icon={<IconBoltFilled size={24} color={BLUE} />} title="Recharge complète" detail={`Jusqu’à ${max} points`} price={me.shop.energy_full} onPress={() => purchase('energy_full')} />
      <Option icon={<IconPlayerPlayFilled size={24} color={t.ink} />} title="Regarder une vidéo" detail="+10 points" soon={!me.shop.adsEnabled} onPress={watchAd} />
      <Option icon={<IconCrown size={24} color={t.ink} />} title="MOLY Premium" detail="Énergie illimitée" soon />
      <Body size={14} color={t.muted} style={{ textAlign: 'center' }}>
        {`Vous avez ${me.gems} gemmes.`}
      </Body>
    </Sheet>
  );
}
