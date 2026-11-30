import {
  IconAlertTriangle,
  IconArrowDown,
  IconBolt,
  IconBook2,
  IconBulb,
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconTable,
  IconX,
  type Icon,
} from '@tabler/icons-react-native';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, SlideInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { buzz, playSound } from '@/lib/feedback';
import { type AnswerResult, ApiError, type Exercise, type Lesson, type Me, type Outcome, type Session, type SessionKind } from '@/lib/v2';
import { useGame } from '@/store/Game';
import { useTheme } from '@/theme/ThemeProvider';
import { BLUE, BLUE_DARK, fonts } from '@/theme/tokens';

import { Cost, EnergyChip, Rich } from './game';
import { Body, Button, Card, CircleButton, Display, Grain, Heading, Label, Medal, Pill, Wave } from './ui';

const KIND: Record<Exercise['type'], { label: string; lead: string; main: string }> = {
  qcm: { label: 'QCM', lead: 'Choisissez', main: 'la bonne forme' },
  trous: { label: 'Texte à trous', lead: 'Complétez', main: 'la phrase' },
  correction: { label: 'Correction', lead: 'Corrigez', main: 'la phrase' },
  conjugaison: { label: 'Conjuguez', lead: 'Conjuguez', main: 'le verbe' },
  reformulation: { label: 'Reformulation', lead: 'Passez au', main: 'registre soutenu' },
};

type Props = { kind: SessionKind; lessonId?: string; act?: number };

/** Déroulé d'une séance : la règle (pour une leçon), puis les exercices corrigés par le serveur. */
export function SessionRunner({ kind, lessonId, act }: Props) {
  const { t } = useTheme();
  const { api, me, setMe, refresh } = useGame();
  const insets = useSafeAreaInsets();

  const [session, setSession] = useState<Session | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [energy, setEnergy] = useState(me?.energy.value ?? 0);
  const [toast, setToast] = useState<number | null>(null);

  const syncEnergy = useCallback(
    (value: number) => {
      setEnergy(value);
      if (me) setMe({ ...me, energy: { ...me.energy, value } });
    },
    [me, setMe],
  );

  const toEnergy = (needed: number, replace: boolean) => {
    const target = { pathname: '/energie' as const, params: { needed: String(needed) } };
    if (replace) router.replace(target);
    else router.push(target);
  };

  useEffect(() => {
    let cancelled = false;
    const body = kind === 'lesson' ? { kind, lessonId } : kind === 'challenge' ? { kind, act } : { kind };
    api<Session>('/v2/sessions', { method: 'POST', body })
      .then((s) => {
        if (cancelled) return;
        setSession(s);
        syncEnergy(s.energy);
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.code === 'energy') toEnergy(Number(e.details.needed ?? 0), true);
        else if (e instanceof ApiError && e.code === 'nothing_to_review') setFailure('Rien à réviser pour l’instant : terminez d’abord une leçon.');
        else if (e instanceof ApiError && (e.code === 'lesson_locked' || e.code === 'challenge_locked')) setFailure('Cette étape n’est pas encore débloquée.');
        else setFailure('Impossible de lancer la séance. Vérifiez votre connexion, puis réessayez.');
      });
    return () => {
      cancelled = true;
    };
    // La séance ne se lance qu'une fois, à l'ouverture de l'écran.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quit = () => (router.canGoBack() ? router.back() : router.replace('/accueil'));

  if (failure) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18 }}>
        <Medal size={72} mood="kind" />
        <Body style={{ textAlign: 'center' }}>{failure}</Body>
        <Button label="Retour" onPress={quit} />
      </View>
    );
  }
  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={BLUE} accessibilityLabel="Préparation de la séance" />
      </View>
    );
  }

  const hasRule = !!session.lesson;
  const total = session.exercises.length + (hasRule ? 1 : 0);
  const index = hasRule ? step - 1 : step;
  const exercise = index >= 0 ? session.exercises[index] : null;
  const last = index === session.exercises.length - 1;

  const submit = async (value: string) => {
    if (!exercise || busy || result) return;
    Keyboard.dismiss();
    setAnswer(value);
    setBusy(true);
    try {
      const r = await api<AnswerResult>(`/v2/sessions/${session.sessionId}/answers`, { method: 'POST', body: { exerciseId: exercise.id, answer: value } });
      setResult(r);
      syncEnergy(r.energy);
      buzz(r.correct ? 'success' : 'error');
      playSound(r.correct ? 'bonne' : 'erreur');
      if (r.comboBonus > 0) {
        setTimeout(() => playSound('combo'), 350);
        setToast(r.comboBonus);
        setTimeout(() => setToast(null), 2600);
      }
    } catch (e) {
      if (e instanceof ApiError && e.code === 'energy') toEnergy(Number(e.details.needed ?? session.stepCost), false);
      else if (e instanceof ApiError && e.code === 'already_answered') next();
      else setFailure('La réponse n’a pas pu être envoyée. Vérifiez votre connexion.');
    } finally {
      setBusy(false);
    }
  };

  async function next() {
    if (!last || !exercise) {
      setStep((s) => s + 1);
      setAnswer('');
      setResult(null);
      return;
    }
    setBusy(true);
    try {
      const done = await api<{ outcome: Outcome; state: Me }>(`/v2/sessions/${session!.sessionId}/complete`, { method: 'POST' });
      setMe(done.state);
      void refresh();
      router.replace({ pathname: '/resultat', params: { data: JSON.stringify(done.outcome), lesson: lessonId ?? '' } });
    } catch {
      setFailure('La séance n’a pas pu être enregistrée. Vérifiez votre connexion.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <CircleButton icon={IconX} label="Quitter la séance" onPress={quit} />
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: step + 1 }} style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i <= step ? BLUE : t.soft }} />
          ))}
        </View>
        {me?.energy.premium ? null : <EnergyChip value={energy} />}
      </View>

      {toast ? (
        <Animated.View
          entering={ZoomIn.springify()}
          exiting={FadeOutUp}
          accessibilityLiveRegion="polite"
          style={{ position: 'absolute', alignSelf: 'center', top: insets.top + 70, zIndex: 5, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingLeft: 12, paddingRight: 16, borderRadius: 22, backgroundColor: t.invBg, transform: [{ rotate: '-2deg' }] }}>
          <IconBolt size={20} color={t.invBlue} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: t.invFg }}>{me?.energy.comboEvery ?? 10} bonnes réponses d’affilée</Text>
          <Display size={22} color={t.invBlue}>
            +{toast}
          </Display>
        </Animated.View>
      ) : null}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 22, paddingBottom: result ? 320 : 16 }}>
        <Animated.View key={step} entering={FadeInDown.duration(320)}>
          {exercise ? (
            <ExerciseView exercise={exercise} answer={answer} setAnswer={setAnswer} result={result} onPick={submit} />
          ) : session.lesson ? (
            <Rule lesson={session.lesson} />
          ) : null}
        </Animated.View>
      </ScrollView>

      {result && exercise ? (
        <Feedback result={result} exercise={exercise} last={last} busy={busy} onNext={next} />
      ) : (
        <View style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 8 }}>
          {exercise ? (
            exercise.type === 'qcm' ? null : (
              <Button label={busy ? 'Correction…' : 'Valider'} disabled={answer.trim().length === 0 || busy} onPress={() => submit(answer)} />
            )
          ) : (
            <>
              {me?.energy.premium ? null : (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <Body size={14} color={t.muted}>
                    Chaque étape coûte
                  </Body>
                  <Cost value={session.stepCost} />
                </View>
              )}
              <Button label="J’ai compris" onPress={() => next()} />
            </>
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function Block({ title, icon: IconCmp, children }: { title: string; icon?: Icon; children: React.ReactNode }) {
  const { t } = useTheme();
  return (
    <Card style={{ paddingHorizontal: 20, paddingVertical: 18, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {IconCmp ? <IconCmp size={20} color={t.blueText} /> : null}
        <Body size={15} weight="bold" accessibilityRole="header">
          {title}
        </Body>
      </View>
      {children}
    </Card>
  );
}

function Rule({ lesson }: { lesson: Lesson }) {
  const { t } = useTheme();
  const [open, setOpen] = useState(false);
  const text = { fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: t.ink };
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Label>{`${lesson.category} · Acte ${lesson.act}`}</Label>
        <Body size={13} weight="semibold" color={t.muted}>
          ≈ {lesson.minutes} min
        </Body>
      </View>
      <Heading lead={lesson.title.lead} main={lesson.title.main} size={38} />

      <View style={{ paddingHorizontal: 20, paddingVertical: 18, borderRadius: 28, backgroundColor: t.invBg, gap: 6 }}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: t.invMuted }}>{lesson.hook.label}</Text>
        <Display size={27} color={t.invFg}>
          {lesson.hook.quote}
        </Display>
        <Body size={15} color={t.invMuted}>
          {lesson.hook.comment}
        </Body>
      </View>

      <Block title="La règle">
        <Rich style={text}>{lesson.rule}</Rich>
      </Block>

      {lesson.table ? (
        <Block title={lesson.table.title} icon={IconTable}>
          {lesson.table.rows.map((row) => (
            <View key={row.person} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: t.line }}>
              <Body size={15} color={t.muted} style={{ width: 110 }}>
                {row.person}
              </Body>
              <Text style={{ flex: 1, fontFamily: fonts.medium, fontSize: 18, color: t.ink }}>
                {row.stem}
                <Text style={{ fontFamily: fonts.bold, color: t.blueText }}>{row.ending}</Text>
              </Text>
              {row.note ? (
                <Body size={14} color={t.muted}>
                  {row.note}
                </Body>
              ) : null}
            </View>
          ))}
        </Block>
      ) : null}

      <Block title="Pourquoi c’est piégeux" icon={IconBulb}>
        <Rich style={text}>{lesson.why}</Rich>
      </Block>

      <View style={{ gap: 10 }}>
        {lesson.examples.map((ex) => (
          <Card key={ex.sentence} radius={22} style={{ padding: 14, gap: 4, borderWidth: 2, borderColor: ex.ok ? BLUE : t.card }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {ex.ok ? <IconCheck size={18} color={t.blueText} strokeWidth={3} /> : <IconX size={18} color={t.muted} strokeWidth={3} />}
              <Body size={17} weight="medium" style={{ flex: 1, textDecorationLine: ex.ok ? 'none' : 'line-through' }}>
                {ex.sentence}
              </Body>
            </View>
            <Rich style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: t.muted }}>{ex.note}</Rich>
          </Card>
        ))}
      </View>

      <Block title="Les pièges" icon={IconAlertTriangle}>
        {lesson.pitfalls.map((p) => (
          <View key={p} style={{ flexDirection: 'row', gap: 8 }}>
            <Text style={[text, { color: t.blueText }]}>•</Text>
            <Rich style={[text, { flex: 1 }]}>{p}</Rich>
          </View>
        ))}
      </Block>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Medal size={52} />
        <Card radius={18} style={{ flex: 1, paddingHorizontal: 14, paddingVertical: 10 }}>
          <Rich style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: t.ink }}>{`**Astuce :** ${lesson.tip}`}</Rich>
        </Card>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        style={{ borderRadius: 22, borderWidth: 2, borderStyle: open ? 'solid' : 'dashed', borderColor: BLUE, padding: 16, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconBook2 size={22} color={t.blueText} />
          <Body size={16} weight="semibold" style={{ flex: 1 }}>
            Pour aller plus loin
          </Body>
          {lesson.deeper.source ? (
            <Body size={13} color={t.muted}>
              {lesson.deeper.source}
            </Body>
          ) : null}
          {open ? <IconChevronUp size={20} color={t.muted} /> : <IconChevronDown size={20} color={t.muted} />}
        </View>
        {open ? (
          <Animated.View entering={FadeInDown.duration(240)} style={{ gap: 6 }}>
            <Body size={16} weight="bold">
              {lesson.deeper.title}
            </Body>
            <Rich style={text}>{lesson.deeper.body}</Rich>
          </Animated.View>
        ) : null}
      </Pressable>
    </View>
  );
}

function Stack3D({ children, tilt = '-2deg' }: { children: React.ReactNode; tilt?: string }) {
  return (
    <View style={{ marginHorizontal: 4, marginTop: 24, marginBottom: 26 }}>
      <Card style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.55, transform: [{ rotate: tilt.startsWith('-') ? '4deg' : '-4deg' }] }} />
      <Card style={{ padding: 22, gap: 10, transform: [{ rotate: tilt }] }}>{children}</Card>
    </View>
  );
}

function ExerciseView({
  exercise,
  answer,
  setAnswer,
  result,
  onPick,
}: {
  exercise: Exercise;
  answer: string;
  setAnswer: (v: string) => void;
  result: AnswerResult | null;
  onPick: (v: string) => void;
}) {
  const { t } = useTheme();
  const kind = KIND[exercise.type];
  const locked = result !== null;
  const [before, after] = exercise.sentence.split('___');
  const sentenceStyle = { fontFamily: fonts.medium, fontSize: 20, lineHeight: 31, color: t.ink } as const;
  const field = {
    borderRadius: 18,
    borderWidth: 2,
    borderColor: t.ink,
    backgroundColor: t.card,
    color: t.ink,
    fontFamily: fonts.medium,
    fontSize: 18,
    paddingHorizontal: 18,
  } as const;
  const situation = exercise.situation ? <Pill bg={t.invBg} fg={t.invFg}>{exercise.situation}</Pill> : null;
  const blank = locked && (exercise.type === 'qcm' || exercise.type === 'trous' || exercise.type === 'conjugaison') ? (
    <Text style={{ color: '#FFFFFF', backgroundColor: result?.correct ? BLUE : t.invBg }}> {result?.expected} </Text>
  ) : (
    <Text style={{ color: BLUE }}>______</Text>
  );

  return (
    <View>
      <View style={{ gap: 10 }}>
        <Label>{kind.label}</Label>
        <Heading lead={kind.lead} main={kind.main} size={34} />
      </View>

      <Stack3D tilt={exercise.type === 'trous' ? '2deg' : '-2deg'}>
        {situation}
        {exercise.type === 'correction' || exercise.type === 'reformulation' ? (
          <Text style={sentenceStyle}>{exercise.sentence}</Text>
        ) : (
          <Text style={sentenceStyle}>
            {before}
            {blank}
            {after}
          </Text>
        )}
      </Stack3D>

      {exercise.type === 'qcm' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {exercise.options.map((option) => {
            const isExpected = locked && option === result?.expected;
            const pickedWrong = locked && option === answer && !result?.correct;
            const face = isExpected ? BLUE : pickedWrong ? t.invBg : t.card;
            const fg = isExpected ? '#FFFFFF' : pickedWrong ? t.invFg : t.ink;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ disabled: locked, selected: option === answer }}
                disabled={locked}
                onPress={() => onPick(option)}
                style={{ width: '47.5%', height: 64, borderRadius: 18, backgroundColor: isExpected ? BLUE_DARK : pickedWrong ? t.invBg : t.edge, paddingBottom: 5 }}>
                <View style={{ flex: 1, borderRadius: 18, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: face, borderWidth: face === t.card ? 1 : 0, borderColor: t.line }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: fg }}>{option}</Text>
                  {isExpected ? <IconCheck size={22} color="#FFFFFF" strokeWidth={3} /> : null}
                  {pickedWrong ? <IconX size={22} color={t.invFg} strokeWidth={3} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {exercise.type === 'trous' || exercise.type === 'conjugaison' ? (
        <View style={{ gap: 8 }}>
          {exercise.type === 'conjugaison' ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
              <Pill bg={BLUE} fg="#FFFFFF">{exercise.verb}</Pill>
              <Pill bg={t.soft} fg={t.ink}>{exercise.tense}</Pill>
              <Pill bg={t.soft} fg={t.ink}>{exercise.person}</Pill>
            </View>
          ) : null}
          <Body size={14} weight="semibold" color={t.muted}>
            Votre réponse
          </Body>
          <TextInput
            accessibilityLabel="Votre réponse"
            value={answer}
            onChangeText={setAnswer}
            editable={!locked}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={() => answer.trim() && onPick(answer)}
            placeholder={exercise.type === 'conjugaison' ? 'Écrivez le verbe conjugué' : 'Écrivez le mot manquant'}
            placeholderTextColor={t.dim}
            style={[field, { height: 60 }]}
          />
          {exercise.type === 'trous' ? (
            <View style={{ alignSelf: 'flex-start', marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingLeft: 10, paddingRight: 14, borderRadius: 18, backgroundColor: t.soft }}>
              <IconBulb size={20} color={t.ink} />
              <Body size={14}>
                Indice : <Text style={{ fontFamily: fonts.bold }}>{exercise.hint}</Text>
              </Body>
            </View>
          ) : null}
        </View>
      ) : null}

      {exercise.type === 'correction' ? (
        <View style={{ gap: 8 }}>
          <Body size={14} weight="semibold" color={t.muted}>
            Votre correction
          </Body>
          <TextInput
            accessibilityLabel="Votre correction"
            value={answer}
            onChangeText={setAnswer}
            editable={!locked}
            multiline
            autoCorrect={false}
            placeholder="Réécrivez la phrase sans faute"
            placeholderTextColor={t.dim}
            style={[field, { minHeight: 92, paddingVertical: 14, textAlignVertical: 'top' }]}
          />
          {!locked ? (
            <Pressable accessibilityRole="button" onPress={() => setAnswer(exercise.sentence)} style={{ alignSelf: 'flex-start', paddingVertical: 8 }}>
              <Body size={14} weight="semibold" color={t.blueText}>
                Recopier la phrase pour la corriger
              </Body>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {exercise.type === 'reformulation' ? (
        <View style={{ gap: 8 }}>
          <View style={{ alignSelf: 'center', marginTop: -8, marginBottom: 6, width: 40, height: 44, borderRadius: 20, backgroundColor: BLUE_DARK, paddingBottom: 4 }}>
            <View style={{ flex: 1, borderRadius: 20, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }}>
              <IconArrowDown size={20} color="#FFFFFF" />
            </View>
          </View>
          <Body size={14} weight="semibold" color={t.muted}>
            Registre soutenu
          </Body>
          <TextInput
            accessibilityLabel="Votre reformulation en registre soutenu"
            value={answer}
            onChangeText={setAnswer}
            editable={!locked}
            multiline
            placeholder="Reformulez la phrase"
            placeholderTextColor={t.dim}
            style={[field, { minHeight: 110, paddingVertical: 14, textAlignVertical: 'top' }]}
          />
          <Body size={14} weight="semibold" color={t.muted} style={{ marginTop: 8 }}>
            Tournures utiles (au moins deux)
          </Body>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {exercise.keywords.map((k) => (
              <Pill key={k} bg={t.soft} fg={t.ink} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, fontFamily: fonts.medium, fontSize: 14 }}>
                {k}
              </Pill>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Feedback({ result, exercise, last, busy, onNext }: { result: AnswerResult; exercise: Exercise; last: boolean; busy: boolean; onNext: () => void }) {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  const good = result.correct;
  const bg = good ? BLUE : t.invBg;
  const fg = good ? '#FFFFFF' : t.invFg;
  const Mark = good ? IconCheck : IconX;
  const showExpected = !good && exercise.type !== 'qcm';
  return (
    <Animated.View
      entering={SlideInDown.duration(280)}
      accessibilityLiveRegion="polite"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: bg, paddingHorizontal: 24, paddingTop: 6, paddingBottom: insets.bottom + 18, gap: 14 }}>
      <Wave color={bg} height={30} style={{ top: -29 }} />
      {good ? <Grain opacity={0.4} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
        <Animated.View entering={ZoomIn.delay(160).springify()}>
          <Medal size={64} mood={good ? 'proud' : 'kind'} bg={good ? '#FFFFFF' : BLUE} />
        </Animated.View>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Display size={34} color={fg} accessibilityRole="header">
              {good ? 'Exact !' : 'Presque !'}
            </Display>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: fg, alignItems: 'center', justifyContent: 'center' }}>
              <Mark size={20} color={bg} strokeWidth={3} />
            </View>
          </View>
          {showExpected ? (
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: fg }}>
              {exercise.type === 'reformulation' ? 'Une proposition : ' : 'On attendait : '}« {result.expected} »
            </Text>
          ) : null}
          <Rich style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: fg }}>{result.explanation}</Rich>
        </View>
      </View>
      <Button label={busy ? 'Enregistrement…' : last ? 'Voir le résultat' : 'Continuer'} kind={good ? 'white' : 'blue'} disabled={busy} onPress={onNext} />
    </Animated.View>
  );
}
