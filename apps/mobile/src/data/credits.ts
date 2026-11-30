export type License = 'CC0' | 'CC BY 3.0' | 'CC BY 4.0' | 'MIT' | 'ITF FFL';

export type Credit = {
  /** Où l'élément est utilisé dans l'app. */
  usage: string;
  title: string;
  author: string;
  license: License;
  /** Page d'origine (Openverse, Freesound…). */
  url?: string;
};

/** Sons tirés d'Openverse (hébergés sur Freesound). */
export const SOUND_CREDITS: Credit[] = [
  { usage: 'Bonne réponse', title: 'Correct', author: 'bwg2020', license: 'CC0', url: 'https://freesound.org/people/bwg2020/sounds/456161' },
  { usage: 'Erreur', title: 'Failure 01', author: 'rhodesmas', license: 'CC BY 3.0', url: 'https://freesound.org/people/rhodesmas/sounds/342756' },
  { usage: 'Boutons', title: 'Soft UI Button Click', author: 'Jummit', license: 'CC0', url: 'https://freesound.org/people/Jummit/sounds/528561' },
  { usage: 'Fin de leçon', title: 'Success 02', author: 'rhodesmas', license: 'CC BY 3.0', url: 'https://freesound.org/people/rhodesmas/sounds/320652' },
  { usage: 'Niveau supérieur', title: 'Harp glissando', author: 'PhonosUPF', license: 'CC0', url: 'https://freesound.org/people/PhonosUPF/sounds/490831' },
  { usage: 'Combo', title: 'Fantasy UI Button 3', author: 'ZenithInfinitiveStudios', license: 'CC0', url: 'https://freesound.org/people/ZenithInfinitiveStudios/sounds/376745' },
  { usage: 'Série', title: 'Whoosh #1', author: 'Kinoton', license: 'CC0', url: 'https://freesound.org/people/Kinoton/sounds/427823' },
  { usage: 'Coffre', title: 'Chest opening crack', author: 'ssierra1202', license: 'CC0', url: 'https://freesound.org/people/ssierra1202/sounds/391947' },
  { usage: 'Gemmes', title: 'Coin Pickup Sound', author: 'Davidsraba', license: 'CC0', url: 'https://freesound.org/people/Davidsraba/sounds/347172' },
  { usage: 'Achat', title: 'Coins Purchase 3', author: 'rhodesmas', license: 'CC BY 3.0', url: 'https://freesound.org/people/rhodesmas/sounds/342751' },
  { usage: 'Défi réussi', title: 'game-win', author: 'mickleness', license: 'CC0', url: 'https://freesound.org/people/mickleness/sounds/269198' },
  { usage: 'Défi raté', title: 'Fail', author: 'LittleRainySeasons', license: 'CC0', url: 'https://freesound.org/people/LittleRainySeasons/sounds/335906' },
  { usage: 'Rideau', title: 'Curtains Opening or Closing 3', author: 'RutgerMuller', license: 'CC0', url: 'https://freesound.org/people/RutgerMuller/sounds/51139' },
];

export const OTHER_CREDITS: Credit[] = [
  { usage: 'Texte de l’app', title: 'Switzer', author: 'Indian Type Foundry (Fontshare)', license: 'ITF FFL', url: 'https://www.fontshare.com/fonts/switzer' },
  { usage: 'Icônes', title: 'Tabler Icons', author: 'Paweł Kuna', license: 'MIT', url: 'https://tabler.io/icons' },
];
