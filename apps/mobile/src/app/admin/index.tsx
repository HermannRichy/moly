import { IconChevronRight, IconShieldCheck } from '@tabler/icons-react-native';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { STATUS_LABEL, StatusPill } from '@/components/admin';
import { Sheet } from '@/components/Sheet';
import { Body, Button, Card, Display, Label, Tile } from '@/components/ui';
import type { AdminList, LessonStatus } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, fonts } from '@/theme/tokens';

type Filter = 'all' | LessonStatus | 'missing';
const FILTERS: Filter[] = ['all', 'review', 'draft', 'validated', 'published', 'missing'];

export default function AdminHome() {
  const { t } = useTheme();
  const { api, isAdmin } = useGame();
  const [data, setData] = useState<AdminList | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(() => {
    setFailed(false);
    api<AdminList>('/v2/admin/lessons')
      .then(setData)
      .catch(() => setFailed(true));
  }, [api]);
  useFocusEffect(load);

  if (!isAdmin) {
    return (
      <Sheet main="Accès réservé">
        <Body color={t.muted}>Cet espace est réservé aux administrateurs du contenu.</Body>
      </Sheet>
    );
  }

  const missing = data ? data.acts.flatMap((a) => a.lessons).filter((l) => l.status === 'missing').length : 0;
  const count = (f: Filter) => (f === 'all' ? (data?.acts.flatMap((a) => a.lessons).length ?? 0) : f === 'missing' ? missing : (data?.counts[f] ?? 0));

  return (
    <Sheet
      lead="Administration"
      main="du contenu"
      right={
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }}>
          <IconShieldCheck size={22} color="#FFFFFF" />
        </View>
      }>
      {failed ? (
        <View style={{ gap: 12 }}>
          <Body color={t.muted}>Le contenu n’a pas pu être chargé.</Body>
          <Button label="Réessayer" kind="second" onPress={load} />
        </View>
      ) : !data ? (
        <ActivityIndicator color={BLUE} style={{ marginTop: 40 }} />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Tile big={String(data.totals.players)} small="joueurs" />
            <Tile big={String(data.totals.answers)} small="réponses" />
            <Tile big={`${data.totals.rate} %`} small="de réussite" />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FILTERS.map((f) => {
              const on = filter === f;
              return (
                <Pressable
                  key={f}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => setFilter(f)}
                  style={{ height: 36, paddingHorizontal: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? t.invBg : t.soft }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: on ? t.invFg : t.ink }}>{f === 'all' ? 'Toutes' : STATUS_LABEL[f]}</Text>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: on ? t.invMuted : t.muted }}>{count(f)}</Text>
                </Pressable>
              );
            })}
          </View>

          {data.acts.map((act) => {
            const lessons = act.lessons.filter((l) => filter === 'all' || l.status === filter);
            if (lessons.length === 0) return null;
            return (
              <View key={act.number} style={{ gap: 8 }}>
                <Label>{`Acte ${act.number} · ${act.name}`}</Label>
                <Card radius={22} style={{ paddingVertical: 4 }}>
                  {lessons.map((l, i) => (
                    <Pressable
                      key={l.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${l.title}, ${STATUS_LABEL[l.status]}`}
                      disabled={l.status === 'missing'}
                      onPress={() => router.push({ pathname: '/admin/[id]', params: { id: l.id } })}
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        paddingHorizontal: 14,
                        paddingVertical: 12,
                        borderTopWidth: i === 0 ? 0 : 1,
                        borderTopColor: t.line,
                        opacity: pressed ? 0.7 : 1,
                      })}>
                      <Display size={20} color={t.muted} style={{ width: 22 }}>
                        {String(l.number)}
                      </Display>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Body size={15} weight="semibold" numberOfLines={2}>
                          {l.title}
                        </Body>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <StatusPill status={l.status} />
                          {l.edited ? (
                            <Body size={12} color={t.muted}>
                              modifiée
                            </Body>
                          ) : null}
                          {l.answers > 0 ? (
                            <Body size={12} color={t.muted}>{`${l.rate} % · ${l.answers} rép.`}</Body>
                          ) : null}
                        </View>
                      </View>
                      {l.status === 'missing' ? null : <IconChevronRight size={20} color={t.muted} />}
                    </Pressable>
                  ))}
                </Card>
              </View>
            );
          })}
        </>
      )}
    </Sheet>
  );
}
