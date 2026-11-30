import { IconBoltFilled, IconDiamondFilled, IconSnowflake } from '@tabler/icons-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { GEM, ICE } from '@/components/game';
import { Option, Sheet } from '@/components/Sheet';
import { Body, Card, Display } from '@/components/ui';
import { buzz, playSound } from '@/lib/feedback';
import { ApiError } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE } from '@/theme/tokens';

export default function Boutique() {
  const { t } = useTheme();
  const { me, buy } = useGame();
  const [message, setMessage] = useState<string | null>(null);
  if (!me) return null;

  const purchase = async (item: 'energy_10' | 'energy_full' | 'freeze') => {
    setMessage(null);
    try {
      await buy(item);
      buzz('success');
      playSound('niveau');
      setMessage('Achat effectué.');
    } catch (e) {
      buzz('error');
      const code = e instanceof ApiError ? e.code : '';
      setMessage(
        code === 'gems'
          ? 'Pas assez de gemmes.'
          : code === 'freeze_max'
            ? `Vous avez déjà ${me.freezes.max} gels, le maximum.`
            : code === 'energy_full'
              ? 'Votre énergie est déjà au maximum.'
              : 'L’achat n’a pas abouti. Vérifiez votre connexion.',
      );
    }
  };

  return (
    <Sheet
      main="Boutique"
      right={
        <Card radius={22} style={{ height: 44, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <IconDiamondFilled size={20} color={GEM} />
          <Display size={24} accessibilityLabel={`${me.gems} gemmes`}>
            {String(me.gems)}
          </Display>
        </Card>
      }>
      <Body color={t.muted}>Les gemmes se gagnent en terminant des leçons, des quêtes, des défis et des coffres.</Body>
      {message ? (
        <Body size={15} weight="semibold" color={t.blueText} accessibilityLiveRegion="polite">
          {message}
        </Body>
      ) : null}
      <View style={{ gap: 10 }}>
        <Option icon={<IconSnowflake size={24} color={ICE} />} title="Gel de série" detail={`Protège un jour d’absence · ${me.freezes.count}/${me.freezes.max}`} price={me.shop.freeze} onPress={() => purchase('freeze')} />
        <Option icon={<IconBoltFilled size={24} color={BLUE} />} title="+10 points d’énergie" detail={`Énergie actuelle : ${me.energy.value}`} price={me.shop.energy_10} onPress={() => purchase('energy_10')} />
        <Option icon={<IconBoltFilled size={24} color={BLUE} />} title="Recharge complète" detail={`Jusqu’à ${me.energy.max} points`} price={me.shop.energy_full} onPress={() => purchase('energy_full')} />
      </View>
    </Sheet>
  );
}
