import {
  IconAlertCircle,
  IconArrowBackUp,
  IconArrowLeft,
  IconChevronDown,
  IconChevronUp,
  IconDeviceFloppy,
} from '@tabler/icons-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { STATUS_LABEL, STATUS_ORDER } from '@/components/admin';
import { Body, Button, Card, CircleButton, Heading, Label } from '@/components/ui';
import { buzz } from '@/lib/feedback';
import { type AdminDetail, type AdminExercise, type AdminLesson, ApiError, type LessonStatus } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, fonts } from '@/theme/tokens';

const TYPE_LABEL: Record<AdminExercise['type'], string> = {
  qcm: 'QCM',
  trous: 'Texte à trous',
  correction: 'Correction',
  conjugaison: 'Conjugaison',
  reformulation: 'Reformulation',
};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const lines = (items: string[] | undefined) => (items ?? []).join('\n');
const split = (text: string) => text.split('\n');
const tidy = (items: string[]) => items.map((s) => s.trim()).filter(Boolean);

/** Nettoie la leçon avant l'envoi : listes sans lignes vides, champs facultatifs vides retirés. */
function cleaned(lesson: AdminLesson): AdminLesson {
  const l = clone(lesson);
  l.pitfalls = tidy(l.pitfalls);
  if (l.deeper.source !== undefined && !l.deeper.source.trim()) delete l.deeper.source;
  if (l.table) {
    l.table.rows = l.table.rows.filter((r) => r.person.trim() || r.stem.trim() || r.ending.trim());
    if (l.table.rows.length === 0) delete l.table;
  }
  l.exercises = l.exercises.map((e) => {
    const x = { ...e } as AdminExercise;
    if (x.situation !== undefined && !x.situation.trim()) delete x.situation;
    if (x.type === 'qcm') x.options = tidy(x.options);
    if (x.type === 'trous' || x.type === 'correction' || x.type === 'conjugaison') x.answers = tidy(x.answers);
    if (x.type === 'reformulation') {
      x.keywords = tidy(x.keywords);
      x.forbidden = tidy(x.forbidden);
    }
    return x;
  });
  return l;
}

function Field({ label, value, onChange, multiline, help }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean; help?: string }) {
  const { t } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Body size={13} weight="semibold" color={t.muted}>
        {label}
      </Body>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        multiline={multiline}
        autoCorrect={false}
        style={{
          minHeight: multiline ? 88 : 48,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: t.line,
          backgroundColor: t.bg,
          color: t.ink,
          fontFamily: fonts.regular,
          fontSize: 15,
          lineHeight: 21,
          paddingHorizontal: 12,
          paddingVertical: 10,
          textAlignVertical: multiline ? 'top' : 'center',
        }}
      />
      {help ? (
        <Body size={12} color={t.dim}>
          {help}
        </Body>
      ) : null}
    </View>
  );
}

/** Bloc repliable : chaque partie de la leçon s'édite sur sa propre carte. */
function Section({ title, summary, children, badge }: { title: string; summary?: string; children: ReactNode; badge?: ReactNode }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Card radius={22} style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((o) => !o)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Body size={16} weight="bold">
            {title}
          </Body>
          {!open && summary ? (
            <Body size={13} color={t.muted} numberOfLines={2}>
              {summary}
            </Body>
          ) : null}
        </View>
        {badge}
        {open ? <IconChevronUp size={20} color={t.muted} /> : <IconChevronDown size={20} color={t.muted} />}
      </Pressable>
      {open ? <View style={{ gap: 12 }}>{children}</View> : null}
    </Card>
  );
}

export default function AdminLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTheme();
  const { api, refresh } = useGame();
  const insets = useSafeAreaInsets();
  const [detail, setDetail] = useState<AdminDetail | null>(null);
  const [draft, setDraft] = useState<AdminLesson | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    api<AdminDetail>(`/v2/admin/lessons/${encodeURIComponent(id)}`)
      .then((d) => {
        setDetail(d);
        setDraft(clone(d.lesson));
      })
      .catch(() => setFailed(true));
  }, [api, id]);
  useEffect(load, [load]);

  const dirty = !!detail && !!draft && JSON.stringify(cleaned(draft)) !== JSON.stringify(cleaned(detail.lesson));
  const update = (fn: (l: AdminLesson) => void) =>
    setDraft((d) => {
      if (!d) return d;
      const next = clone(d);
      fn(next);
      return next;
    });
  const updateEx = (index: number, fn: (e: AdminExercise) => void) => update((l) => fn(l.exercises[index]));

  const close = () => {
    const leave = () => (router.canGoBack() ? router.back() : router.replace('/admin'));
    if (!dirty) return leave();
    Alert.alert('Quitter sans enregistrer ?', 'Vos modifications seront perdues.', [
      { text: 'Rester', style: 'cancel' },
      { text: 'Quitter', style: 'destructive', onPress: leave },
    ]);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setProblems([]);
    setNotice(null);
    try {
      const saved = await api<{ lesson: AdminLesson; status: LessonStatus; edited: boolean; updatedAt: string }>(`/v2/admin/lessons/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: cleaned(draft),
      });
      setDetail((d) => (d ? { ...d, ...saved } : d));
      setDraft(clone(saved.lesson));
      setNotice('Modifications enregistrées.');
      buzz('success');
      void refresh();
    } catch (e) {
      buzz('error');
      if (e instanceof ApiError && Array.isArray(e.details.problems)) setProblems(e.details.problems as string[]);
      else setProblems(['L’enregistrement a échoué. Vérifiez votre connexion.']);
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (status: LessonStatus) => {
    if (!detail || status === detail.status) return;
    try {
      await api(`/v2/admin/lessons/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } });
      setDetail({ ...detail, status });
      buzz('light');
      void refresh();
    } catch {
      setNotice('Le statut n’a pas pu être changé.');
    }
  };

  const reset = () =>
    Alert.alert('Revenir à la version d’origine ?', 'Toutes les modifications faites sur cette leçon seront effacées.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Revenir',
        style: 'destructive',
        onPress: async () => {
          try {
            const r = await api<{ lesson: AdminLesson; edited: boolean }>(`/v2/admin/lessons/${encodeURIComponent(id)}/reset`, { method: 'POST' });
            setDetail((d) => (d ? { ...d, lesson: r.lesson, edited: r.edited } : d));
            setDraft(clone(r.lesson));
            setNotice('Version d’origine restaurée.');
            void refresh();
          } catch {
            setNotice('La restauration a échoué.');
          }
        },
      },
    ]);

  if (failed || !detail || !draft) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 }}>
        {failed ? (
          <>
            <Body color={t.muted}>La leçon n’a pas pu être chargée.</Body>
            <Button label="Réessayer" kind="second" onPress={load} />
          </>
        ) : (
          <ActivityIndicator color={BLUE} />
        )}
      </View>
    );
  }

  const stat = (exId: string) => detail.stats.exercises.find((e) => e.id === exId);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 24, paddingBottom: 24, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <CircleButton icon={IconArrowLeft} label="Retour" onPress={close} />
          {detail.edited && detail.hasSource ? (
            <Pressable accessibilityRole="button" onPress={reset} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 12 }}>
              <IconArrowBackUp size={18} color={t.muted} />
              <Body size={14} weight="semibold" color={t.muted}>
                Version d’origine
              </Body>
            </Pressable>
          ) : null}
        </View>
        <Label>{`Acte ${draft.act} · ${draft.category}`}</Label>
        <Heading lead={draft.title.lead} main={draft.title.main} size={34} />

        <View style={{ gap: 8 }}>
          <Body size={13} weight="semibold" color={t.muted}>
            Statut
          </Body>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {STATUS_ORDER.map((s) => {
              const on = detail.status === s;
              return (
                <Pressable
                  key={s}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setStatus(s)}
                  style={{ flex: 1, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (s === 'published' ? BLUE : t.invBg) : t.soft }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: on ? (s === 'published' ? '#FFFFFF' : t.invFg) : t.ink }} numberOfLines={1}>
                    {STATUS_LABEL[s]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Body size={12} color={t.dim}>
            Seules les leçons « Publiée » sont visibles des joueurs.
          </Body>
        </View>

        <Card radius={22} style={{ padding: 14, flexDirection: 'row', gap: 16 }}>
          <View>
            <Body size={22} weight="bold">
              {String(detail.stats.answers)}
            </Body>
            <Body size={12} color={t.muted}>
              réponses
            </Body>
          </View>
          <View>
            <Body size={22} weight="bold">{`${detail.stats.rate} %`}</Body>
            <Body size={12} color={t.muted}>
              de réussite
            </Body>
          </View>
        </Card>

        <Section title="Titre" summary={`${draft.title.lead} ${draft.title.main}`}>
          <Field label="Début (petit)" value={draft.title.lead} onChange={(v) => update((l) => (l.title.lead = v))} />
          <Field label="Fin (en gras)" value={draft.title.main} onChange={(v) => update((l) => (l.title.main = v))} />
          <Field label="Durée (minutes)" value={String(draft.minutes)} onChange={(v) => update((l) => (l.minutes = Number(v.replace(/\D/g, '')) || 1))} />
        </Section>

        <Section title="Accroche" summary={draft.hook.quote}>
          <Field label="Étiquette" value={draft.hook.label} onChange={(v) => update((l) => (l.hook.label = v))} />
          <Field label="Citation" value={draft.hook.quote} onChange={(v) => update((l) => (l.hook.quote = v))} multiline />
          <Field label="Commentaire" value={draft.hook.comment} onChange={(v) => update((l) => (l.hook.comment = v))} multiline />
        </Section>

        <Section title="La règle" summary={draft.rule}>
          <Field label="Texte" value={draft.rule} onChange={(v) => update((l) => (l.rule = v))} multiline help="**gras** pour mettre en valeur." />
        </Section>

        <Section title="Pourquoi c’est piégeux" summary={draft.why}>
          <Field label="Texte" value={draft.why} onChange={(v) => update((l) => (l.why = v))} multiline />
        </Section>

        <Section title="Tableau" summary={draft.table ? draft.table.title : 'Aucun tableau'}>
          {draft.table ? (
            <>
              <Field label="Titre du tableau" value={draft.table.title} onChange={(v) => update((l) => l.table && (l.table.title = v))} />
              {draft.table.rows.map((row, i) => (
                <View key={i} style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: t.line }}>
                  <Body size={13} weight="semibold">{`Ligne ${i + 1}`}</Body>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Field label="Personne" value={row.person} onChange={(v) => update((l) => l.table && (l.table.rows[i].person = v))} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Field label="Radical" value={row.stem} onChange={(v) => update((l) => l.table && (l.table.rows[i].stem = v))} />
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Field label="Terminaison" value={row.ending} onChange={(v) => update((l) => l.table && (l.table.rows[i].ending = v))} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Field label="Note" value={row.note ?? ''} onChange={(v) => update((l) => l.table && (l.table.rows[i].note = v || undefined))} />
                    </View>
                  </View>
                </View>
              ))}
              <Button label="Ajouter une ligne" kind="ghost" onPress={() => update((l) => l.table?.rows.push({ person: '', stem: '', ending: '' }))} />
            </>
          ) : (
            <Button label="Ajouter un tableau" kind="second" onPress={() => update((l) => (l.table = { title: 'Conjugaison', rows: [{ person: 'je', stem: '', ending: '' }] }))} />
          )}
        </Section>

        <Section title="Exemples" summary={`${draft.examples.length} exemples`}>
          {draft.examples.map((ex, i) => (
            <View key={i} style={{ gap: 8, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
              <Field label={`Exemple ${i + 1}`} value={ex.sentence} onChange={(v) => update((l) => (l.examples[i].sentence = v))} />
              <Field label="Commentaire" value={ex.note} onChange={(v) => update((l) => (l.examples[i].note = v))} multiline />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Body size={14}>{ex.ok ? 'Phrase correcte' : 'Phrase fautive (barrée)'}</Body>
                <Switch value={ex.ok} onValueChange={(v) => update((l) => (l.examples[i].ok = v))} trackColor={{ true: BLUE }} />
              </View>
            </View>
          ))}
        </Section>

        <Section title="Les pièges" summary={`${tidy(draft.pitfalls).length} pièges`}>
          <Field label="Un piège par ligne" value={lines(draft.pitfalls)} onChange={(v) => update((l) => (l.pitfalls = split(v)))} multiline />
        </Section>

        <Section title="Astuce" summary={draft.tip}>
          <Field label="Texte" value={draft.tip} onChange={(v) => update((l) => (l.tip = v))} multiline />
        </Section>

        <Section title="Pour aller plus loin" summary={draft.deeper.title}>
          <Field label="Titre" value={draft.deeper.title} onChange={(v) => update((l) => (l.deeper.title = v))} />
          <Field label="Source" value={draft.deeper.source ?? ''} onChange={(v) => update((l) => (l.deeper.source = v))} />
          <Field label="Texte" value={draft.deeper.body} onChange={(v) => update((l) => (l.deeper.body = v))} multiline />
        </Section>

        <Label>Exercices</Label>
        {draft.exercises.map((ex, i) => {
          const s = stat(ex.id);
          return (
            <Section
              key={ex.id}
              title={`${i + 1}. ${TYPE_LABEL[ex.type]}`}
              summary={ex.sentence}
              badge={s && s.answers > 0 ? <Body size={13} weight="semibold" color={s.rate < 50 ? t.blueText : t.muted}>{`${s.rate} %`}</Body> : undefined}>
              {s && s.frequentMistakes.length > 0 ? (
                <View style={{ padding: 12, borderRadius: 14, backgroundColor: t.soft, gap: 4 }}>
                  <Body size={13} weight="semibold">{`Erreurs fréquentes (${s.answers} réponses)`}</Body>
                  {s.frequentMistakes.map((m) => (
                    <Body key={m.given} size={13} color={t.muted}>{`« ${m.given} » × ${m.count}`}</Body>
                  ))}
                </View>
              ) : null}
              <Field label="Mise en situation" value={ex.situation ?? ''} onChange={(v) => updateEx(i, (e) => (e.situation = v))} />
              <Field
                label="Phrase"
                value={ex.sentence}
                onChange={(v) => updateEx(i, (e) => (e.sentence = v))}
                multiline
                help={ex.type === 'qcm' || ex.type === 'trous' || ex.type === 'conjugaison' ? 'Marquez l’emplacement à compléter par ___ (trois tirets bas).' : undefined}
              />
              {ex.type === 'qcm' ? (
                <>
                  <Field label="Options (une par ligne)" value={lines(ex.options)} onChange={(v) => updateEx(i, (e) => e.type === 'qcm' && (e.options = split(v)))} multiline />
                  <Field label="Bonne réponse" value={ex.answer} onChange={(v) => updateEx(i, (e) => e.type === 'qcm' && (e.answer = v))} help="Doit être identique à l’une des options." />
                </>
              ) : null}
              {ex.type === 'trous' ? <Field label="Indice" value={ex.hint} onChange={(v) => updateEx(i, (e) => e.type === 'trous' && (e.hint = v))} /> : null}
              {ex.type === 'conjugaison' ? (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <View style={{ flex: 1 }}>
                    <Field label="Verbe" value={ex.verb} onChange={(v) => updateEx(i, (e) => e.type === 'conjugaison' && (e.verb = v))} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label="Temps" value={ex.tense} onChange={(v) => updateEx(i, (e) => e.type === 'conjugaison' && (e.tense = v))} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label="Personne" value={ex.person} onChange={(v) => updateEx(i, (e) => e.type === 'conjugaison' && (e.person = v))} />
                  </View>
                </View>
              ) : null}
              {ex.type === 'trous' || ex.type === 'correction' || ex.type === 'conjugaison' ? (
                <Field
                  label="Réponses acceptées (une par ligne)"
                  value={lines(ex.answers)}
                  onChange={(v) => updateEx(i, (e) => (e.type === 'trous' || e.type === 'correction' || e.type === 'conjugaison') && (e.answers = split(v)))}
                  multiline
                  help="La première est montrée à l’élève en cas d’erreur."
                />
              ) : null}
              {ex.type === 'reformulation' ? (
                <>
                  <Field label="Tournures attendues (une par ligne)" value={lines(ex.keywords)} onChange={(v) => updateEx(i, (e) => e.type === 'reformulation' && (e.keywords = split(v)))} multiline help="La réponse doit en contenir au moins deux." />
                  <Field label="Mots interdits (un par ligne)" value={lines(ex.forbidden)} onChange={(v) => updateEx(i, (e) => e.type === 'reformulation' && (e.forbidden = split(v)))} multiline />
                  <Field label="Proposition modèle" value={ex.model} onChange={(v) => updateEx(i, (e) => e.type === 'reformulation' && (e.model = v))} multiline />
                </>
              ) : null}
              <Field label="Explication" value={ex.explanation} onChange={(v) => updateEx(i, (e) => (e.explanation = v))} multiline />
            </Section>
          );
        })}
      </ScrollView>

      <View style={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: insets.bottom + 14, gap: 8, borderTopWidth: 1, borderTopColor: t.line, backgroundColor: t.bg }}>
        {problems.length > 0 ? (
          <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8 }}>
            <IconAlertCircle size={18} color={t.blueText} />
            <View style={{ flex: 1, gap: 2 }}>
              {problems.slice(0, 4).map((p) => (
                <Body key={p} size={13} color={t.blueText}>
                  {p}
                </Body>
              ))}
            </View>
          </View>
        ) : notice ? (
          <Body size={13} weight="semibold" color={t.blueText} accessibilityLiveRegion="polite">
            {notice}
          </Body>
        ) : null}
        <Button label={saving ? 'Enregistrement…' : dirty ? 'Enregistrer' : 'Aucune modification'} icon={IconDeviceFloppy} iconFirst disabled={!dirty || saving} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}
