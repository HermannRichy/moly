import { Text, View } from 'react-native';

import type { LessonStatus } from '@/lib/v2';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, fonts } from '@/theme/tokens';

export const STATUS_LABEL: Record<LessonStatus | 'missing', string> = {
  draft: 'Brouillon',
  review: 'À valider',
  validated: 'Validée',
  published: 'Publiée',
  missing: 'Manquante',
};

export const STATUS_ORDER: LessonStatus[] = ['draft', 'review', 'validated', 'published'];

/** Pastille de statut : la couleur suit l'avancement, du brouillon (pointillés) à la publication (bleu plein). */
export function StatusPill({ status }: { status: LessonStatus | 'missing' }) {
  const { t } = useTheme();
  const look = {
    missing: { bg: 'transparent', fg: t.muted, border: t.dim },
    draft: { bg: 'transparent', fg: t.ink, border: t.ink },
    review: { bg: t.soft, fg: t.ink, border: t.soft },
    validated: { bg: t.invBg, fg: t.invFg, border: t.invBg },
    published: { bg: BLUE, fg: '#FFFFFF', border: BLUE },
  }[status];
  return (
    <View
      style={{
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: 12,
        backgroundColor: look.bg,
        borderWidth: 1.5,
        borderColor: look.border,
        borderStyle: status === 'draft' || status === 'missing' ? 'dashed' : 'solid',
      }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: look.fg }}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}
