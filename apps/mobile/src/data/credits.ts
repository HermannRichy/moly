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

/** Sons tirés d'Openverse : rempli au fur et à mesure de leur intégration. */
export const SOUND_CREDITS: Credit[] = [];

export const OTHER_CREDITS: Credit[] = [
  { usage: 'Texte de l’app', title: 'Switzer', author: 'Indian Type Foundry (Fontshare)', license: 'ITF FFL', url: 'https://www.fontshare.com/fonts/switzer' },
  { usage: 'Icônes', title: 'Tabler Icons', author: 'Paweł Kuna', license: 'MIT', url: 'https://tabler.io/icons' },
];
