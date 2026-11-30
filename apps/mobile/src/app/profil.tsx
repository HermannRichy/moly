import { useUser } from '@clerk/expo';
import { IconAward, IconCheck, IconChevronRight, IconShieldCheck, IconCrown, IconFlameFilled, IconLock, IconSettings, IconStarFilled, IconTrophyFilled, type Icon } from '@tabler/icons-react-native';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabBar } from '@/components/TabBar';
import { Avatar, Body, Card, CircleButton, Display, ProgressBar, Stage, Tile } from '@/components/ui';
import type { Stats } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE } from '@/theme/tokens';

const BADGE_ICONS: Record<string, Icon> = {
  streak: IconFlameFilled,
  acts: IconTrophyFilled,
  correct: IconCheck,
  perfect: IconStarFilled,
};

export default function Profil() {
  const { t } = useTheme();
  const { me, acts, expressions, api, isAdmin } = useGame();
  const { user } = useUser();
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
  const level = me.level;
  const streak = me.streak.count;
  const lessonsDone = acts.flatMap((a) => a.scenes).filter((s) => s.state === 'done' || s.state === 'perfect').length;
  const savedCount = expressions.filter((e) => e.saved).length;
  // Un badge par famille : le palier le plus haut atteint, sinon le prochain à viser.
  const badges = Object.keys(BADGE_ICONS).map((kind) => {
    const tiers = (stats?.achievements ?? []).filter((a) => a.kind === kind);
    const reached = tiers.filter((a) => a.reached);
    return { kind, tier: reached[reached.length - 1] ?? tiers[0] ?? null, has: reached.length > 0 };
  });

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        <Animated.View entering={FadeInDown.duration(380)}>
        <Stage height={110 + insets.top}>
          <Display size={110} color="#FFFFFF" style={{ position: 'absolute', right: 18, top: insets.top, opacity: 0.22, letterSpacing: 5 }}>
            MOLY
          </Display>
          <CircleButton
            icon={IconSettings}
            label="Réglages"
            onPress={() => router.push('/reglages')}
            bg="#FFFFFF"
            fg="#0A0A0A"
            style={{ position: 'absolute', right: 24, top: insets.top + 12 }}
          />
        </Stage>
        <View style={{ position: 'absolute', left: 24, top: 52 + insets.top, borderRadius: 50, borderWidth: 5, borderColor: t.bg }}>
          <Avatar size={86} uri={user?.imageUrl} bg={t.invBg} />
        </View>
        <View style={{ marginLeft: 134, marginRight: 24, marginTop: 6, minHeight: 56 }}>
          <Display size={32} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
            {me.name || 'Votre profil'}
          </Display>
          <Body size={14} color={t.muted}>
            Niveau {level.level} · {level.title}
          </Body>
        </View>

        <View style={{ paddingHorizontal: 24, paddingTop: 14, gap: 12 }}>
          <View style={{ gap: 6 }}>
            <ProgressBar value={level.current} max={level.needed ?? level.current} />
            <Body size={13} color={t.muted}>
              {level.needed ? `${level.current} / ${level.needed} XP avant le niveau ${level.level + 1}` : `${me.xp} XP · niveau maximal`}
            </Body>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Tile big={String(streak)} small={streak > 1 ? 'jours de série' : 'jour de série'} icon={<IconFlameFilled size={22} color={t.blueText} />} />
            <Tile big={String(lessonsDone)} small={lessonsDone > 1 ? 'leçons' : 'leçon'} />
            <Tile big={String(me.xp)} small="XP au total" />
          </View>

          <Card radius={24} style={{ padding: 14, paddingBottom: 16, gap: 12 }}>
            <Body size={16} weight="bold" accessibilityRole="header">
              Badges
            </Body>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {badges.map((badge, index) => {
                const has = badge.has;
                const IconCmp = has ? (BADGE_ICONS[badge.kind] ?? IconAward) : IconLock;
                const blue = index % 2 === 0;
                return (
                  <View key={badge.kind} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 18,
                        alignItems: 'center',
                        justifyContent: 'center',
                        transform: [{ rotate: has ? (blue ? '-8deg' : '6deg') : '0deg' }],
                        backgroundColor: has ? (blue ? BLUE : t.invBg) : 'transparent',
                        borderWidth: has ? 0 : 2,
                        borderStyle: 'dashed',
                        borderColor: t.dim,
                      }}>
                      <IconCmp size={26} color={has ? (blue ? '#FFFFFF' : t.invFg) : t.muted} />
                    </View>
                    <Body size={13} weight="medium" color={has ? t.ink : t.muted} style={{ textAlign: 'center', lineHeight: 16 }}>
                      {badge.tier ? badge.tier.label : '…'}
                    </Body>
                  </View>
                );
              })}
            </View>
          </Card>

          {stats ? (
            <Card radius={24} style={{ padding: 16, gap: 12 }}>
              <Body size={16} weight="bold" accessibilityRole="header">
                Réussite par domaine
              </Body>
              {stats.categories.map((c) => (
                <View key={c.category} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Body size={15} weight="semibold">
                      {c.category}
                    </Body>
                    <Body size={14} color={t.muted}>
                      {c.total > 0 ? `${c.rate} % · ${c.total} réponses` : 'Pas encore de réponse'}
                    </Body>
                  </View>
                  <ProgressBar value={c.rate} max={100} />
                </View>
              ))}
            </Card>
          ) : null}

          <Body size={14} color={t.muted}>{`${savedCount} expression${savedCount > 1 ? 's' : ''} enregistrée${savedCount > 1 ? 's' : ''} · record de série : ${me.streak.best} jours`}</Body>

          {isAdmin ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/admin')}>
              <Card radius={22} style={{ height: 62, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }}>
                  <IconShieldCheck size={20} color="#FFFFFF" />
                </View>
                <Body size={15} weight="semibold" style={{ flex: 1 }}>
                  Administration du contenu
                </Body>
                <IconChevronRight size={20} color={t.muted} />
              </Card>
            </Pressable>
          ) : null}

          <View style={{ overflow: 'hidden', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24, backgroundColor: t.invBg, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ position: 'absolute', right: -40, top: -50, width: 150, height: 150, borderRadius: 75, backgroundColor: BLUE, opacity: 0.35 }} />
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] }}>
              <IconCrown size={22} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Display size={24} color={t.invFg}>
                MOLY Premium
              </Display>
              <Body size={13} color={t.invFg}>
                Énergie illimitée, bientôt disponible
              </Body>
            </View>
          </View>
        </View>
              </Animated.View>
      </ScrollView>
      <TabBar active="profil" />
    </View>
  );
}
