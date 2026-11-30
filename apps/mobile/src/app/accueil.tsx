import { IconArrowRight, IconBookmark, IconBookmarkFilled, IconCheck, IconChevronRight, IconDiamondFilled, IconRepeat, IconTarget } from '@tabler/icons-react-native';
import { useUser } from '@clerk/expo';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cost, Counters, GEM, WeekStrip } from '@/components/game';
import { TabBar } from '@/components/TabBar';
import { Avatar, Body, Card, CircleButton, Moliere, Display, Grain, Label, ProgressBar } from '@/components/ui';
import { dayOfYear } from '@/lib/dates';
import { buzz, playSound } from '@/lib/feedback';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, fonts } from '@/theme/tokens';

export default function Accueil() {
  const { t } = useTheme();
  const { me, expressions, toggleExpression, currentScene, claim, refresh } = useGame();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const [pulling, setPulling] = useState(false);
  const [claiming, setClaiming] = useState<string | null>(null);

  if (!me) return null;
  const expression = expressions.length > 0 ? expressions[dayOfYear() % expressions.length] : null;
  const firstName = (me.name || user?.firstName || '').split(' ')[0];

  const onClaim = async (key: string) => {
    if (claiming) return;
    setClaiming(key);
    try {
      await claim(key);
      buzz('success');
      playSound('gemmes');
    } catch {
      buzz('error');
    } finally {
      setClaiming(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            tintColor={BLUE}
            onRefresh={async () => {
              setPulling(true);
              await refresh();
              setPulling(false);
            }}
          />
        }
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 24, paddingBottom: insets.bottom + 120, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar size={48} uri={user?.imageUrl} />
          <View style={{ flex: 1 }}>
            <Body size={14} color={t.muted}>
              {firstName ? 'Bonjour,' : 'Bonjour'}
            </Body>
            <Display size={30} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
              {firstName || 'Bienvenue'}
            </Display>
          </View>
          <Body size={13} weight="semibold" color={t.muted}>
            {`Niv. ${me.level.level}`}
          </Body>
        </View>

        <Counters />

        <Animated.View entering={FadeInDown.duration(380)}>
          <Card style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 14 }}>
            <WeekStrip days={me.streak.days} today={me.today} />
          </Card>
        </Animated.View>

        {currentScene ? (
          <Animated.View entering={FadeInDown.delay(90).duration(380)} style={{ height: 214 }}>
            <Moliere size={104} style={{ position: 'absolute', right: 14, top: 0 }} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Commencer la leçon : ${currentScene.title.lead} ${currentScene.title.main}`}
              onPress={() => router.push({ pathname: '/lecon/[id]', params: { id: currentScene.id } })}
              style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.30)' }}>
              <BlurView intensity={24} tint="default" style={{ flex: 1 }}>
                <View style={{ flex: 1, backgroundColor: 'rgba(31,61,255,0.86)', paddingHorizontal: 20, paddingVertical: 18 }}>
                  <Grain opacity={0.4} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: '#FFFFFF' }}>
                      {me.streak.doneToday ? 'Leçon suivante' : 'Leçon du jour'}
                      {currentScene.minutes ? ` · ${currentScene.minutes} min` : ''}
                    </Text>
                    {me.energy.premium ? null : <Cost value={currentScene.energyCost} inverted />}
                  </View>
                  <Display size={31} color="#FFFFFF" style={{ maxWidth: 235, marginTop: 8 }} numberOfLines={2}>
                    {`${currentScene.title.lead} ${currentScene.title.main}`}
                  </Display>
                  <View style={{ position: 'absolute', right: 16, bottom: 16, width: 54, height: 54, borderRadius: 27, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                    <IconArrowRight size={24} color="#0A0A0A" strokeWidth={2} />
                  </View>
                </View>
              </BlurView>
            </Pressable>
          </Animated.View>
        ) : (
          <Card style={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Moliere size={72} mood="proud" />
            <Body style={{ flex: 1 }}>Toutes les leçons disponibles sont terminées. Les prochaines arrivent bientôt.</Body>
          </Card>
        )}

        <Animated.View entering={FadeInDown.delay(150).duration(380)}>
          <Card style={{ paddingHorizontal: 18, paddingVertical: 16, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <IconTarget size={20} color={t.blueText} />
              <Body size={16} weight="bold" accessibilityRole="header" style={{ flex: 1 }}>
                Quêtes du jour
              </Body>
            </View>
            {me.quests.map((q) => {
              const done = q.value >= q.target;
              return (
                <View key={q.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Body size={15} weight="semibold">
                      {q.label}
                    </Body>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <ProgressBar value={Math.min(q.value, q.target)} max={q.target} />
                      </View>
                      <Body size={13} color={t.muted}>
                        {`${Math.min(q.value, q.target)}/${q.target}`}
                      </Body>
                    </View>
                  </View>
                  {q.claimed ? (
                    <View accessibilityLabel="Récompense récupérée" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
                      <IconCheck size={20} color={t.muted} strokeWidth={3} />
                    </View>
                  ) : done ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Récupérer ${q.reward.gems} gemmes`}
                      onPress={() => onClaim(q.key)}
                      style={{ height: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: BLUE, flexDirection: 'row', alignItems: 'center', gap: 4, opacity: claiming ? 0.6 : 1 }}>
                      <IconDiamondFilled size={16} color="#FFFFFF" />
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#FFFFFF' }}>{`+${q.reward.gems}`}</Text>
                    </Pressable>
                  ) : (
                    <View style={{ height: 40, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <IconDiamondFilled size={16} color={GEM} />
                      <Body size={14} weight="semibold" color={t.muted}>
                        {String(q.reward.gems)}
                      </Body>
                    </View>
                  )}
                </View>
              );
            })}
          </Card>
        </Animated.View>

        {expression ? (
          <Animated.View entering={FadeInDown.delay(210).duration(380)} style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 18, borderRadius: 28, backgroundColor: t.invBg, gap: 4 }}>
            <Label color={t.invMuted}>Expression du jour</Label>
            <Display size={40} color={t.invFg} style={{ marginTop: 2, marginRight: 44 }}>
              {expression.term}
            </Display>
            <Body size={15} color={t.invFg}>
              <Text style={{ fontStyle: 'italic', color: t.invMuted }}>{expression.nature}</Text> · {expression.definition}
            </Body>
            <Body size={14} color={t.invMuted} style={{ fontStyle: 'italic' }}>
              « {expression.example} »
            </Body>
            <CircleButton
              icon={expression.saved ? IconBookmarkFilled : IconBookmark}
              label={expression.saved ? 'Retirer l’expression des favoris' : 'Enregistrer l’expression'}
              onPress={() => toggleExpression(expression.id)}
              bg="rgba(128,128,128,0.28)"
              fg={t.invFg}
              style={{ position: 'absolute', right: 12, top: 12 }}
            />
          </Animated.View>
        ) : null}

        <Pressable accessibilityRole="button" onPress={() => router.replace('/revisions')}>
          <Card radius={22} style={{ height: 58, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: me.reviews.due > 0 ? BLUE : t.soft, alignItems: 'center', justifyContent: 'center' }}>
              <IconRepeat size={20} color={me.reviews.due > 0 ? '#FFFFFF' : t.ink} />
            </View>
            <Body size={15} weight="semibold" style={{ flex: 1 }}>
              {me.reviews.due === 0 ? 'Aucune notion à revoir' : me.reviews.due === 1 ? '1 notion à revoir' : `${me.reviews.due} notions à revoir`}
            </Body>
            <IconChevronRight size={20} color={t.muted} />
          </Card>
        </Pressable>
      </ScrollView>
      <TabBar active="accueil" />
    </View>
  );
}
