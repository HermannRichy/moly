import { IconDiamondFilled, IconX } from '@tabler/icons-react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { GEM } from './game';

import { Body, Card, CircleButton, Heading } from './ui';

/** Écran secondaire : bouton de fermeture, titre en deux temps, contenu défilant. */
export function Sheet({ lead, main, right, children, footer }: { lead?: string; main: string; right?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/accueil'));
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 24, paddingBottom: insets.bottom + 24, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <CircleButton icon={IconX} label="Fermer" onPress={close} />
          {right}
        </View>
        <Heading lead={lead} main={main} size={40} />
        {children}
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 8 }}>{footer}</View> : null}
    </View>
  );
}

/** Ligne d'achat : icône, intitulé, détail, prix en gemmes ou « Bientôt ». */
export function Option({ icon, title, detail, price, soon, onPress }: { icon: ReactNode; title: string; detail: string; price?: number; soon?: boolean; onPress?: () => void }) {
  const { t } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: soon }} disabled={soon} onPress={onPress} style={({ pressed }) => ({ opacity: soon ? 0.55 : pressed ? 0.8 : 1 })}>
      <Card radius={22} style={{ minHeight: 70, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
        <View style={{ flex: 1 }}>
          <Body size={16} weight="semibold">
            {title}
          </Body>
          <Body size={14} color={t.muted}>
            {detail}
          </Body>
        </View>
        {soon ? (
          <View style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12, backgroundColor: t.soft }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: t.muted }}>Bientôt</Text>
          </View>
        ) : price !== undefined ? (
          <View style={{ height: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: t.invBg, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <IconDiamondFilled size={16} color={GEM} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: t.invFg }}>{price}</Text>
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

