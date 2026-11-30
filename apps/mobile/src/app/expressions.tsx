import { IconBookmark, IconBookmarkFilled } from '@tabler/icons-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Sheet } from '@/components/Sheet';
import { Body, Card, CircleButton, Display } from '@/components/ui';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

export default function Expressions() {
  const { t } = useTheme();
  const { expressions, toggleExpression } = useGame();
  const [onlySaved, setOnlySaved] = useState(true);
  const list = onlySaved ? expressions.filter((e) => e.saved) : expressions;

  return (
    <Sheet lead="Mes" main="expressions">
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[
          { key: true, label: 'Enregistrées' },
          { key: false, label: 'Toutes' },
        ].map((tab) => (
          <Pressable
            key={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: onlySaved === tab.key }}
            onPress={() => setOnlySaved(tab.key)}
            style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center', backgroundColor: onlySaved === tab.key ? t.invBg : t.soft }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: onlySaved === tab.key ? t.invFg : t.ink }}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>
      {list.length === 0 ? (
        <Body color={t.muted}>Aucune expression enregistrée. Touchez le signet sur l’expression du jour pour la garder ici.</Body>
      ) : (
        list.map((e) => (
          <Card key={e.id} style={{ padding: 18, gap: 4 }}>
            <Display size={30} style={{ marginRight: 44 }}>
              {e.term}
            </Display>
            <Body size={15}>
              <Text style={{ fontStyle: 'italic', color: t.muted }}>{e.nature}</Text> · {e.definition}
            </Body>
            <Body size={14} color={t.muted} style={{ fontStyle: 'italic' }}>
              « {e.example} »
            </Body>
            <CircleButton
              icon={e.saved ? IconBookmarkFilled : IconBookmark}
              label={e.saved ? 'Retirer des favoris' : 'Enregistrer'}
              onPress={() => toggleExpression(e.id)}
              bg={t.soft}
              fg={t.ink}
              style={{ position: 'absolute', right: 12, top: 12 }}
            />
          </Card>
        ))
      )}
    </Sheet>
  );
}
