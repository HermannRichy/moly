import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

/** Les 13 moments sonores de l'app, tirés d'Openverse (crédits dans src/data/credits.ts). */
const SOURCES = {
  bonne: require('@/assets/sounds/bonne.mp3'),
  erreur: require('@/assets/sounds/erreur.mp3'),
  touche: require('@/assets/sounds/touche.mp3'),
  fin: require('@/assets/sounds/fin.mp3'),
  niveau: require('@/assets/sounds/niveau.mp3'),
  combo: require('@/assets/sounds/combo.mp3'),
  serie: require('@/assets/sounds/serie.mp3'),
  coffre: require('@/assets/sounds/coffre.mp3'),
  gemmes: require('@/assets/sounds/gemmes.mp3'),
  achat: require('@/assets/sounds/achat.mp3'),
  defi: require('@/assets/sounds/defi.mp3'),
  defiRate: require('@/assets/sounds/defiRate.mp3'),
  rideau: require('@/assets/sounds/rideau.mp3'),
};
export type SoundName = keyof typeof SOURCES;

/** Réglages lus par les fonctions ci-dessous ; mis à jour par le fournisseur de préférences. */
export const feedbackPrefs = { sounds: true, haptics: true };

const players: Partial<Record<SoundName, AudioPlayer>> = {};

export function playSound(name: SoundName) {
  if (!feedbackPrefs.sounds) return;
  try {
    const player = (players[name] ??= createAudioPlayer(SOURCES[name]));
    player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // Le son est un agrément : son absence ne doit jamais bloquer l'app.
  }
}

export function buzz(kind: 'light' | 'success' | 'error' = 'light') {
  if (!feedbackPrefs.haptics) return;
  const run =
    kind === 'light'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  run.catch(() => {});
}
