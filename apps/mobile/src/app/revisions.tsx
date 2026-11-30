import { IconBookmarkFilled, IconChevronRight, IconRepeat } from '@tabler/icons-react-native';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cost } from '@/components/game';
import { TabBar } from '@/components/TabBar';
import { Body, Button, Card, Display, Heading, Label, Medal, ProgressBar } from '@/components/ui';
import type { Stats } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE } from '@/theme/tokens';

export default function Revisions() {
  const { t } = useTheme();
  const { me, api, expressions } = useGame();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState<Stats | null>(null);

  useFocusEffect(
    useCallback(() => {
      api<Stats>('/v2/stats')
        .then(setStats)
        .catch(() => {});
    }, [api]),
  );

  if (!me) return null;
  const due = me.reviews.due;
  const saved = expressions.filter((e) => e.saved).length;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 24, paddingBottom: insets.bottom + 130, gap: 14 }}>
        <Heading lead="Vos" main="révisions" size={40} />

        <View style={{ padding: 20, borderRadius: 28, backgroundColor: due > 0 ? BLUE : t.invBg, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Medal size={60} mood={due > 0 ? 'happy' : 'proud'} bg={due > 0 ? '#FFFFFF' : BLUE} />
            <View style={{ flex: 1 }}>
              <Display size={44} color={due > 0 ? '#FFFFFF' : t.invFg}>
                {String(due)}
              </Display>
              <Body size={15} color={due > 0 ? '#FFFFFF' : t.invMuted}>
                {due === 0 ? 'Rien à revoir aujourd’hui. Vos erreurs reviendront au bon moment.' : due === 1 ? 'notion à revoir aujourd’hui' : 'notions à revoir aujourd’hui'}
              </Body>
            </View>
          </View>
          {due > 0 ? (
            <>
              {me.energy.premium ? null : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Body size={14} color="#FFFFFF">
                    Chaque question coûte
                  </Body>
                  <Cost value={me.energy.stepCost.review} inverted />
                </View>
              )}
              <Button label="Réviser maintenant" kind="white" icon={IconRepeat} onPress={() => router.push('/revision')} />
            </>
          ) : null}
        </View>

        {stats && stats.weak.length > 0 ? (
          <View style={{ gap: 10 }}>
            <Label>Points faibles</Label>
            {stats.weak.map((w) => (
              <Pressable key={w.lessonId} accessibilityRole="button" onPress={() => router.push({ pathname: '/lecon/[id]', params: { id: w.lessonId } })}>
                <Card radius={22} style={{ padding: 16, gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Body size={16} weight="semibold" style={{ flex: 1 }}>
                      {w.title}
                    </Body>
                    <Body size={14} weight="semibold" color={t.muted}>{`${Math.round(w.rate * 100)} %`}</Body>
                    <IconChevronRight size={20} color={t.muted} />
                  </View>
                  <ProgressBar value={Math.round(w.rate * 100)} max={100} />
                </Card>
              </Pressable>
            ))}
          </View>
        ) : null}

        {stats && stats.categories.some((c) => c.total > 0) ? (
          <View style={{ gap: 10 }}>
            <Label>Réussite par domaine</Label>
            <Card style={{ padding: 18, gap: 14 }}>
              {stats.categories.map((c) => (
                <View key={c.category} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Body size={15} weight="semibold">
                      {c.category}
                    </Body>
                    <Body size={14} color={t.muted}>
                      {c.total > 0 ? `${Math.round(c.rate * 100)} %` : '—'}
                    </Body>
                  </View>
                  <ProgressBar value={Math.round(c.rate * 100)} max={100} />
                </View>
              ))}
            </Card>
          </View>
        ) : null}

        <Pressable accessibilityRole="button" onPress={() => router.push('/expressions')}>
          <Card radius={22} style={{ height: 62, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: t.invBg, alignItems: 'center', justifyContent: 'center' }}>
              <IconBookmarkFilled size={20} color={t.invFg} />
            </View>
            <Body size={15} weight="semibold" style={{ flex: 1 }}>
              Mes expressions
            </Body>
            <Body size={14} color={t.muted}>
              {String(saved)}
            </Body>
            <IconChevronRight size={20} color={t.muted} />
          </Card>
        </Pressable>
      </ScrollView>
      <TabBar active="revisions" />
    </View>
  );
}
