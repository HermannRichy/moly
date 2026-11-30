import { useAuth, useUser } from '@clerk/expo';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { AppState } from 'react-native';

import { syncReminders } from '@/lib/reminders';
import { useTheme } from '@/theme/ThemeProvider';
import { type Act, ApiError, type Expression, type Me, request, type Reward, type Scene } from '@/lib/v2';

type ProfilePatch = Partial<Pick<Me, 'name' | 'timezone' | 'onboarded' | 'reminderMinutes' | 'pace'>>;

type GameContextValue = {
  /** Vrai une fois la première tentative de chargement terminée. */
  loaded: boolean;
  error: string | null;
  me: Me | null;
  acts: Act[];
  expressions: Expression[];
  api: <T>(path: string, init?: { method?: string; body?: unknown }) => Promise<T>;
  refresh: () => Promise<void>;
  setMe: (me: Me) => void;
  updateProfile: (patch: ProfilePatch) => Promise<void>;
  claim: (key: string) => Promise<Reward>;
  buy: (item: 'energy_10' | 'energy_full' | 'freeze') => Promise<void>;
  toggleExpression: (id: string) => Promise<void>;
  /** Scène à jouer : la première « current » du parcours. */
  currentScene: Scene | null;
  /** Compte autorisé à modifier le contenu. */
  isAdmin: boolean;
};

const GameContext = createContext<GameContextValue | null>(null);

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [acts, setActs] = useState<Act[]>([]);
  const [expressions, setExpressions] = useState<Expression[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  // Clerk peut fournir une nouvelle fonction à chaque rendu : on la garde dans une référence.
  const tokenRef = useRef(getToken);
  useEffect(() => {
    tokenRef.current = getToken;
  });
  const api = useCallback(<T,>(path: string, init?: { method?: string; body?: unknown }) => request<T>(() => tokenRef.current(), path, init), []);

  const fullName = user?.fullName || user?.firstName || '';

  const refresh = useCallback(async () => {
    try {
      const [state, catalog, list] = await Promise.all([
        api<Me>('/v2/me'),
        api<{ acts: Act[] }>('/v2/catalog'),
        api<{ expressions: Expression[] }>('/v2/expressions'),
      ]);
      let next = state;
      const tz = deviceTimeZone();
      const patch: ProfilePatch = {};
      if (fullName && state.name !== fullName) patch.name = fullName;
      if (state.timezone !== tz) patch.timezone = tz;
      if (Object.keys(patch).length > 0) next = await api<Me>('/v2/me', { method: 'PATCH', body: patch });
      setMe(next);
      setActs(catalog.acts);
      setExpressions(list.expressions);
      setError(null);
      api<{ admin: boolean }>('/v2/admin/me')
        .then((r) => setIsAdmin(r.admin))
        .catch(() => setIsAdmin(false));
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'network' ? 'Connexion impossible. Vérifiez votre réseau.' : 'Le chargement a échoué.');
    } finally {
      setLoaded(true);
    }
  }, [api, fullName]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setMe(null);
      setActs([]);
      setExpressions([]);
      setIsAdmin(false);
      setLoaded(true);
      return;
    }
    setLoaded(false);
    void refresh();
  }, [isLoaded, isSignedIn, refresh]);

  // Rappels : reprogrammés quand la leçon du jour, la série, l'heure ou le réglage changent, et à chaque retour dans l'app.
  const { reminders } = useTheme();
  const doneToday = me?.streak.doneToday;
  const streakCount = me?.streak.count;
  const reminderMinutes = me?.reminderMinutes;
  const onboarded = me?.onboarded;
  useEffect(() => {
    if (doneToday === undefined || streakCount === undefined || reminderMinutes === undefined || !onboarded) return;
    const sync = () => void syncReminders({ enabled: reminders, now: new Date(), reminderMinutes, doneToday, streak: streakCount });
    sync();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => sub.remove();
  }, [reminders, doneToday, streakCount, reminderMinutes, onboarded]);

  const value = useMemo<GameContextValue>(() => {
    const currentScene = acts.flatMap((a) => a.scenes).find((s) => s.state === 'current') ?? null;
    return {
      loaded,
      error,
      me,
      acts,
      expressions,
      api,
      refresh,
      setMe,
      currentScene,
      isAdmin,
      updateProfile: async (patch) => {
        if (me) setMe({ ...me, ...patch });
        setMe(await api<Me>('/v2/me', { method: 'PATCH', body: patch }));
        if (patch.pace) setActs((await api<{ acts: Act[] }>('/v2/catalog')).acts);
      },
      claim: async (key) => {
        const result = await api<{ reward: Reward; state: Me }>(`/v2/claims/${encodeURIComponent(key)}`, { method: 'POST' });
        setMe(result.state);
        return result.reward;
      },
      buy: async (item) => {
        setMe(await api<Me>(`/v2/shop/${item}`, { method: 'POST' }));
      },
      toggleExpression: async (id) => {
        const saved = !expressions.find((e) => e.id === id)?.saved;
        setExpressions((list) => list.map((e) => (e.id === id ? { ...e, saved } : e)));
        try {
          await api(`/v1/expressions/${encodeURIComponent(id)}/saved`, { method: 'PUT', body: { saved } });
        } catch {
          setExpressions((list) => list.map((e) => (e.id === id ? { ...e, saved: !saved } : e)));
        }
      },
    };
  }, [loaded, error, me, acts, expressions, api, refresh, isAdmin]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame doit être utilisé dans GameProvider');
  return ctx;
}
