import { IconArrowBigDownLinesFilled, IconArrowBigUpLinesFilled, IconTrophyFilled } from '@tabler/icons-react-native';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabBar } from '@/components/TabBar';
import { Body, Button, Card, Display, Heading, Stagger } from '@/components/ui';
import type { League } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, fonts } from '@/theme/tokens';

export default function Ligue() {
  const { t } = useTheme();
  const { api } = useGame();
  const insets = useSafeAreaInsets();
  const [league, setLeague] = useState<League | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api<League>('/v2/league')
      .then(setLeague)
      .catch(() => setFailed(true));
  }, [api]);
  useFocusEffect(load);

  const size = league?.entries.length ?? 0;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 24, paddingBottom: insets.bottom + 130, gap: 14 }}>
        <Stagger>
        <Heading lead="Ligue" main={league ? league.tierName : 'de la semaine'} size={40} />
        {failed ? (
          <View style={{ gap: 12 }}>
            <Body color={t.muted}>Le classement n’a pas pu être chargé.</Body>
            <Button label="Réessayer" kind="second" onPress={load} />
          </View>
        ) : !league ? (
          <ActivityIndicator color={BLUE} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {league.tiers.map((name, i) => (
                <View
                  key={name}
                  accessibilityLabel={`${name}${i === league.tier ? ', votre ligue' : ''}`}
                  style={{ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: i === league.tier ? BLUE : i < league.tier ? t.invBg : t.soft }}>
                  <IconTrophyFilled size={20} color={i === league.tier ? '#FFFFFF' : i < league.tier ? t.invFg : t.dim} />
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 10, color: i === league.tier ? '#FFFFFF' : i < league.tier ? t.invFg : t.dim }} numberOfLines={1}>
                    {name}
                  </Text>
                </View>
              ))}
            </View>
            <Body color={t.muted}>
              {`Fin de la semaine dans ${league.daysLeft} jour${league.daysLeft > 1 ? 's' : ''}. Les ${league.promote} premiers montent, les ${league.relegate} derniers descendent.`}
            </Body>
            <Card style={{ paddingVertical: 6 }}>
              {league.entries.map((e) => {
                const up = e.rank <= league.promote && league.tier < league.tiers.length - 1;
                const down = league.relegate > 0 && e.rank > size - league.relegate && league.tier > 0;
                return (
                  <View
                    key={`${e.rank}-${e.name}`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: e.me ? (t.name === 'sombre' ? '#16206A' : '#E6EAFF') : 'transparent' }}>
                    <Display size={22} color={up ? t.blueText : t.muted} style={{ width: 30 }}>
                      {String(e.rank)}
                    </Display>
                    <Body size={16} weight={e.me ? 'bold' : 'medium'} style={{ flex: 1 }} numberOfLines={1}>
                      {e.me ? `${e.name} (vous)` : e.name}
                    </Body>
                    {up ? <IconArrowBigUpLinesFilled size={18} color={t.blueText} /> : null}
                    {down ? <IconArrowBigDownLinesFilled size={18} color={t.muted} /> : null}
                    <Body size={15} weight="semibold">{`${e.xp} XP`}</Body>
                  </View>
                );
              })}
            </Card>
          </>
        )}
              </Stagger>
      </ScrollView>
      <TabBar active="ligue" />
    </View>
  );
}
