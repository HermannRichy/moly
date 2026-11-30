import { openBrowserAsync } from 'expo-web-browser';
import { Pressable, Text, View } from 'react-native';

import { Sheet } from '@/components/Sheet';
import { Body, Card, Label } from '@/components/ui';
import { type Credit, OTHER_CREDITS, SOUND_CREDITS } from '@/data/credits';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, fonts } from '@/theme/tokens';

function Row({ credit }: { credit: Credit }) {
  const { t } = useTheme();
  const blue = credit.license.startsWith('CC BY');
  return (
    <Pressable
      accessibilityRole={credit.url ? 'link' : undefined}
      disabled={!credit.url}
      onPress={() => credit.url && openBrowserAsync(credit.url).catch(() => {})}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Card radius={20} style={{ padding: 14, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Body size={13} weight="semibold" color={t.muted} style={{ flex: 1 }}>
            {credit.usage}
          </Body>
          <View style={{ paddingVertical: 3, paddingHorizontal: 8, borderRadius: 10, backgroundColor: blue ? BLUE : t.soft }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: blue ? '#FFFFFF' : t.ink }}>{credit.license}</Text>
          </View>
        </View>
        <Body size={15} weight="semibold">
          {credit.title}
        </Body>
        <Body size={13} color={t.muted}>
          {credit.author}
        </Body>
      </Card>
    </Pressable>
  );
}

/** Crédits et licences : accessible discrètement depuis le bas des réglages. */
export default function Credits() {
  const { t } = useTheme();
  return (
    <Sheet lead="Crédits" main="et licences">
      {SOUND_CREDITS.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Label>Sons</Label>
          {SOUND_CREDITS.map((c) => (
            <Row key={c.usage} credit={c} />
          ))}
        </View>
      ) : null}
      <View style={{ gap: 8 }}>
        <Label>Polices et icônes</Label>
        {OTHER_CREDITS.map((c) => (
          <Row key={c.title} credit={c} />
        ))}
      </View>
      <Body size={12} color={t.dim}>
        Les sons sont issus d’Openverse et diffusés sous licence Creative Commons. Merci à leurs auteurs.
      </Body>
    </Sheet>
  );
}
