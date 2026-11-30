import type { Act, Category, Scene } from './types.js';

const G: Category = 'Grammaire';
const C: Category = 'Conjugaison';
const O: Category = 'Orthographe';

const s = (id: string, category: Category, lead: string, main: string): Scene => ({ id, category, lead, main });

/** Le parcours complet, dans l'ordre d'apprentissage. Les scènes sans contenu publié s'affichent « bientôt ». */
export const CURRICULUM: Act[] = [
  {
    number: 1,
    name: 'Les bases de la phrase',
    scenes: [
      s('natures-de-mots', G, 'Reconnaître', 'la nature des mots'),
      s('sujet-verbe', G, 'Trouver', 'le sujet et le verbe'),
      s('cod-coi', G, 'Les compléments :', 'COD et COI'),
      s('a-ou-a', O, 'A ou à :', 'le verbe ou la préposition'),
      s('et-ou-est', O, 'Et ou est :', 'relier ou être'),
      s('on-ou-ont', O, 'On ou ont :', 'le pronom ou le verbe'),
      s('son-ou-sont', O, 'Son ou sont :', 'posséder ou être'),
      s('ces-ses-cest', O, 'Ces, ses,', 'c’est ou s’est'),
      s('ou-ou-ou', O, 'Ou et où :', 'le choix ou le lieu'),
    ],
  },
  {
    number: 2,
    name: 'Le présent',
    scenes: [
      s('trois-groupes', C, 'Les trois groupes', 'de verbes'),
      s('present-er', C, 'Le présent des', 'verbes en -er'),
      s('present-cer-ger', C, '-cer, -ger, -yer :', 'les verbes qui changent'),
      s('present-eler-eter', C, 'Appeler, acheter :', 'doubler ou accentuer'),
      s('present-ir', C, 'Le présent des', 'verbes en -ir'),
      s('present-etre-avoir-aller', C, 'Être, avoir, aller :', 'les incontournables'),
      s('present-faire-pouvoir', C, 'Faire, pouvoir, vouloir', 'et leurs pièges'),
      s('accord-sujet-verbe', G, 'Accorder le verbe', 'avec son sujet'),
      s('sujet-inverse', G, 'Sujet inversé,', 'sujet éloigné'),
    ],
  },
  {
    number: 3,
    name: 'Les temps du passé',
    scenes: [
      s('imparfait', C, 'L’imparfait :', 'décrire le passé'),
      s('passe-compose', C, 'Le passé composé', 'et son auxiliaire'),
      s('forme-participe', C, 'Participe passé :', '-é, -i, -u, -is ou -it ?'),
      s('pp-etre', G, 'Le participe passé', 'avec être'),
      s('pp-avoir', G, 'Le participe passé', 'avec avoir'),
      s('passe-simple-er', C, 'Le passé simple', 'des verbes en -er'),
      s('passe-simple-autres', C, 'Le passé simple', 'des autres verbes'),
      s('plus-que-parfait', C, 'Le plus-que-parfait', 'et l’antériorité'),
      s('imparfait-passe-simple', C, 'Imparfait', 'ou passé simple ?'),
    ],
  },
  {
    number: 4,
    name: 'Futur et conditionnel',
    scenes: [
      s('futur-simple', C, 'Le futur simple', 'des verbes réguliers'),
      s('futur-irreguliers', C, 'Les futurs', 'irréguliers'),
      s('futur-anterieur', C, 'Le futur', 'antérieur'),
      s('conditionnel-present', C, 'Le conditionnel', 'présent'),
      s('rai-ou-rais', C, '-rai ou -rais :', 'futur ou conditionnel'),
      s('si-imparfait', C, 'Après si,', 'jamais de conditionnel'),
      s('conditionnel-passe', C, 'Le conditionnel', 'passé'),
      s('concordance-temps', C, 'La concordance', 'des temps'),
      s('conditionnel-politesse', C, 'Le conditionnel', 'de politesse'),
    ],
  },
  {
    number: 5,
    name: 'Subjonctif et impératif',
    scenes: [
      s('subjonctif-formation', C, 'Former', 'le subjonctif présent'),
      s('subjonctif-irreguliers', C, 'Les subjonctifs', 'irréguliers'),
      s('il-faut-que', C, 'Après il faut que,', 'le subjonctif'),
      s('bien-que-pour-que', C, 'Bien que, avant que,', 'pour que'),
      s('apres-que', C, 'Après que :', 'l’indicatif'),
      s('subjonctif-passe', C, 'Le subjonctif', 'passé'),
      s('imperatif', C, 'L’impératif', 'et ses terminaisons'),
      s('imperatif-pronoms', C, 'L’impératif', 'et les pronoms'),
      s('subjonctif-imparfait', C, 'Reconnaître l’imparfait', 'du subjonctif'),
    ],
  },
  {
    number: 6,
    name: 'Les accords délicats',
    scenes: [
      s('accord-adjectif', G, 'Accorder', 'l’adjectif'),
      s('adjectifs-couleur', G, 'Les adjectifs', 'de couleur'),
      s('tout-tous', G, 'Tout, tous,', 'toute, toutes'),
      s('meme-memes', G, 'Même', 'ou mêmes'),
      s('demi-nu', O, 'Demi, nu,', 'mi et semi'),
      s('vingt-cent-mille', O, 'Vingt, cent', 'et mille'),
      s('verbes-pronominaux', G, 'L’accord des', 'verbes pronominaux'),
      s('pp-infinitif', G, 'Participe passé', 'suivi d’un infinitif'),
      s('la-plupart', G, 'La plupart', 'et les collectifs'),
    ],
  },
  {
    number: 7,
    name: 'L’orthographe d’usage',
    scenes: [
      s('quel-que', O, 'Quelque', 'ou quel que'),
      s('quand-quant', O, 'Quand, quant', 'et qu’en'),
      s('davantage', O, 'Davantage', 'ou d’avantage'),
      s('voire-cense', O, 'Voire, censé', 'et sensé'),
      s('parce-que-quoique', O, 'Parce que', 'et quoique'),
      s('accents', O, 'Les accents', 'qui changent tout'),
      s('majuscules', O, 'Les majuscules', 'à bon escient'),
      s('ponctuation', O, 'La ponctuation', 'qui clarifie'),
      s('noms-composes', O, 'Le pluriel des', 'noms composés'),
    ],
  },
  {
    number: 8,
    name: 'Le français soutenu',
    scenes: [
      s('dont-lequel', G, 'Dont, lequel', 'et duquel'),
      s('se-rappeler', G, 'Se rappeler', 'et se souvenir'),
      s('pallier', G, 'Pallier, remédier', 'et leurs cousins'),
      s('pleonasmes', G, 'Chasser', 'les pléonasmes'),
      s('anglicismes', G, 'Remplacer', 'les anglicismes'),
      s('barbarismes', G, 'Éviter', 'les barbarismes'),
      s('inversion', G, 'L’inversion', 'élégante'),
      s('registres', G, 'Choisir', 'le bon registre'),
      s('courriel-soutenu', G, 'Le courriel', 'irréprochable'),
    ],
  },
];

export function findScene(id: string): { act: Act; scene: Scene; index: number } | null {
  for (const act of CURRICULUM) {
    const index = act.scenes.findIndex((scene) => scene.id === id);
    if (index !== -1) return { act, scene: act.scenes[index], index };
  }
  return null;
}
