import type { Lesson } from '../types.js';
import { c, j, lesson, q, r, row, t } from './helpers.js';

export const acte2b: Lesson[] = [
  lesson({
    id: 'trois-groupes',
    hook: ['Une question d’école', '« Finir, partir : même groupe ? »', 'Non ! L’un fait « nous finissons », l’autre « nous partons ». Le groupe annonce toute la conjugaison.'],
    rule: 'Les verbes se rangent en **trois groupes**. **1er groupe** : infinitif en **-er** (parler), sauf **aller**. **2e groupe** : infinitif en **-ir** avec **-issons** à « nous » (finir → nous fin**issons**). **3e groupe** : tous les autres, dont **aller**, les verbes en **-ir** sans -issons (partir → nous partons), en **-oir** et en **-re**.',
    why: 'Connaître le groupe, c’est savoir quelles terminaisons appliquer. Le piège principal concerne les verbes en **-ir** : la terminaison de l’infinitif ne suffit pas, il faut tester la forme avec « nous ».',
    table: {
      title: 'Le test du « nous »',
      rows: [row('finir', 'nous fin', 'issons', '2e groupe'), row('grandir', 'nous grand', 'issons', '2e groupe'), row('partir', 'nous part', 'ons', '3e groupe'), row('courir', 'nous cour', 'ons', '3e groupe'), row('aller', 'nous all', 'ons', '3e groupe'), row('chanter', 'nous chant', 'ons', '1er groupe')],
    },
    examples: [
      ['**Choisir** : nous choisissons.', '-issons à « nous » : 2e groupe.', true],
      ['**Venir** : nous venons.', 'Pas de -issons : 3e groupe.', true],
      ['**Aller** finit en -er mais appartient au 3e groupe.', 'C’est la seule exception du 1er groupe.', true],
      ['**Ouvrir** est du 2e groupe.', 'Faute : nous ouvrons, sans -issons. C’est un verbe du 3e groupe.', false],
    ],
    pitfalls: [
      '**Aller** est le seul verbe en -er du 3e groupe.',
      'Ouvrir, offrir, cueillir, souffrir, partir, sortir, dormir, mentir, courir sont du **3e groupe** malgré leur -ir.',
      'Les nouveaux verbes créés aujourd’hui entrent presque tous au 1er groupe : tweeter, scanner, googliser.',
    ],
    tip: 'Pour un verbe en -ir, dites **« nous … »** : si vous entendez **-issons**, c’est le 2e groupe.',
    deeper: ['Un groupe vivant, un groupe mort', 'Histoire de la langue', 'Le 1er groupe compte près de 90 % des verbes et accueille tous les néologismes. Le 3e groupe, lui, ne s’enrichit plus : c’est un groupe « mort », qui ne fait que perdre des verbes au fil des siècles (on ne dit plus « ouïr » ou « choir »). Il réunit pourtant les verbes les plus fréquents : être, avoir, faire, aller, pouvoir.'],
    ex: [
      q('Analyse', '« Réussir » appartient au ___.', ['2e groupe', '1er groupe', '3e groupe', 'aucun groupe'], '2e groupe', 'Nous réuss**issons** : 2e groupe.'),
      q('Analyse', '« Sortir » appartient au ___.', ['3e groupe', '2e groupe', '1er groupe', 'aucun groupe'], '3e groupe', 'Nous sortons, sans -issons : 3e groupe.'),
      q('Analyse', '« Aller » appartient au ___.', ['3e groupe', '1er groupe', '2e groupe', 'aucun groupe'], '3e groupe', 'Malgré son -er, « aller » est irrégulier : 3e groupe.'),
      j('Réunion', 'Nous ___ le projet avant vendredi.', 'finir', 'présent', 'nous', 'finissons', '2e groupe : radical + **-issons**.'),
      j('Bureau', 'Nous ___ à dix-huit heures.', 'partir', 'présent', 'nous', 'partons', '3e groupe : pas de -issons, nous **partons**.'),
      r('Courriel', 'On finit le boulot et on part.', ['nous', 'achevons', 'travail'], ['boulot', 'on'], 'Nous achevons le travail puis nous partons.', '« Boulot » est familier et « nous » est préférable à « on » à l’écrit soigné. « Achever » est un verbe du 1er groupe, plus soutenu que « finir ».'),
    ],
  }),

  lesson({
    id: 'present-cer-ger',
    hook: ['Sur un panneau', '« Nous commencons à 9 h. »', 'Sans cédille, on lit « commen-kons ». La lettre est là pour garder le son.'],
    rule: 'Les verbes en **-cer** prennent une **cédille** devant **a** et **o** : nous commen**ç**ons. Les verbes en **-ger** gardent un **e** devant **a** et **o** : nous man**ge**ons. Les verbes en **-yer** changent le **y** en **i** devant un **e** muet : je paie, j’envoie, il nettoie.',
    why: 'Le **c** et le **g** se prononcent durs devant a, o, u. La cédille et le **e** servent à conserver le son doux de l’infinitif. Pour **-yer**, c’est l’usage qui a fixé le **i** devant les terminaisons muettes.',
    table: {
      title: 'Les trois cas au présent',
      rows: [row('nous (placer)', 'pla', 'çons', 'cédille'), row('nous (nager)', 'nag', 'eons', 'e ajouté'), row('je (payer)', 'pa', 'ie', 'ou paye'), row('tu (essuyer)', 'essu', 'ies', 'i obligatoire'), row('nous (envoyer)', 'envoy', 'ons', 'y conservé'), row('ils (nettoyer)', 'netto', 'ient', 'i obligatoire')],
    },
    examples: [
      ['Nous **avançons** vite.', 'Cédille devant **o**.', true],
      ['Nous **partageons** les frais.', '**e** devant **o** pour garder le son « je ».', true],
      ['Il **paie** ou il **paye** : les deux se disent.', 'Les verbes en **-ayer** acceptent les deux formes.', true],
      ['Nous voyagons souvent.', 'Faute : nous voya**ge**ons.', false],
    ],
    pitfalls: [
      'Devant **e** ou **i**, pas de cédille : nous plaçons mais ils placent, vous placez.',
      'Les verbes en **-oyer** et **-uyer** changent obligatoirement le y : j’envoie, il essuie.',
      'Avec **nous** et **vous**, le **y** reste : nous payons, vous envoyez.',
    ],
    tip: 'Prononcez le mot écrit sans la cédille ou sans le **e** : si le son devient dur (« commen-kons », « man-gons »), il manque la lettre.',
    deeper: ['La cédille, une invention espagnole', 'Histoire de l’écriture', 'Le mot « cédille » vient de l’espagnol **zedilla**, « petit z » : à l’origine, on écrivait un petit z sous le c. Elle a été introduite en français au XVIe siècle par l’imprimeur Geoffroy Tory. Avant elle, on écrivait « commenceons » avec un e, comme pour les verbes en -ger.'],
    ex: [
      j('Planning', 'Nous ___ la réunion à 9 heures.', 'commencer', 'présent', 'nous', 'commençons', 'Cédille devant **o** pour garder le son « s ».'),
      j('Note de frais', 'Nous ___ les frais de transport.', 'partager', 'présent', 'nous', 'partageons', 'On ajoute un **e** devant **o** pour garder le son « j ».'),
      q('Facture', 'Je ___ par virement chaque mois.', ['paie', 'paye', 'pais', 'payes'], 'paie', '« Payer » accepte deux formes : **je paie** ou **je paye**. Ici, **paie**.'),
      t('Courriel', 'Tu m’___ (envoyer) le fichier ce soir ?', 'envoyer, au présent', 'envoies', 'Verbe en **-oyer** : le y devient **i** devant un e muet, et « tu » prend un **s**.'),
      c('Annonce', 'Nous lancons une offre et nous dirigons les inscriptions.', 'Nous lançons une offre et nous dirigeons les inscriptions.', '**Lançons** prend une cédille, **dirigeons** un **e** devant **o**.'),
      r('Courriel', 'On commence le chantier lundi et on bouge pas.', ['nous', 'commençons', 'travaux', 'interruption'], ['on', 'bouge'], 'Nous commençons les travaux lundi, sans interruption.', '« Nous commençons » demande la cédille. « Bouger » est familier : « sans interruption » est plus soutenu.'),
    ],
  }),

  lesson({
    id: 'present-eler-eter',
    hook: ['Une hésitation fréquente', '« Je vous rapelle » ou « je vous rappelle » ?', 'Doubler la consonne ou poser un accent : la règle est plus simple qu’il n’y paraît.'],
    rule: 'Devant un **e** muet, les verbes en **-eler** et **-eter** changent : la plupart **doublent la consonne** (j’appe**ll**e, je je**tt**e) ; quelques-uns prennent un **accent grave** (j’ach**è**te, je g**è**le, je mod**è**le). Avec **nous** et **vous**, rien ne change : nous appelons, vous achetez.',
    why: 'Le e de l’infinitif (appeler) se prononce « e » ; devant une syllabe muette, il devient « è ». On note ce son soit en doublant la consonne, soit avec un accent. L’usage a figé le choix verbe par verbe.',
    table: {
      title: 'Appeler et acheter au présent',
      rows: [row('je', 'appe', 'lle', 'doublement'), row('tu', 'appe', 'lles'), row('nous', 'appe', 'lons', 'pas de changement'), row('j’', 'ach', 'ète', 'accent grave'), row('vous', 'ache', 'tez', 'pas de changement'), row('ils', 'ach', 'ètent')],
    },
    examples: [
      ['Je vous **rappelle** demain.', 'Doublement devant le e muet.', true],
      ['Ils **achètent** du matériel.', 'Accent grave : acheter fait partie des exceptions.', true],
      ['Nous **appelons** le service client.', 'Avec « nous », pas de doublement.', true],
      ['Je vous rapelle dès que possible.', 'Faute : « rappeler » prend deux **p** et deux **l** : je vous rappelle.', false],
    ],
    pitfalls: [
      'Prennent un accent grave : **acheter, geler, peler, modeler, harceler, celer**, ainsi que **haleter**.',
      '« Rappeler » a deux **p** à toutes les formes, et deux **l** devant un e muet : je rappelle, nous rappelons.',
      'Depuis la réforme de 1990, l’accent grave est admis pour tous ces verbes (il étiquète) ; sauf pour **appeler** et **jeter**, qui doublent toujours.',
    ],
    tip: 'Retenez deux familles : **appeler** et **jeter** doublent ; **acheter** et **geler** prennent l’accent. En cas de doute, le dictionnaire tranche.',
    deeper: ['Ce que dit la réforme de 1990', 'Rectifications orthographiques', 'Les rectifications de 1990 proposent d’écrire avec un accent grave tous les verbes en -eler et -eter (il étiquète, il cachète), sauf **appeler**, **jeter** et leurs composés. Les deux graphies sont aujourd’hui correctes ; l’essentiel est d’être cohérent dans un même texte.'],
    ex: [
      j('Message', 'Je vous ___ dans l’après-midi.', 'rappeler', 'présent', 'je', 'rappelle', '« Rappeler » double le **l** devant un e muet : je rappelle.'),
      j('Achats', 'Ils ___ des fournitures chaque mois.', 'acheter', 'présent', 'ils', 'achètent', '« Acheter » prend un accent grave : ils achètent.'),
      q('Courriel', 'Nous vous ___ que la réunion est reportée.', ['rappelons', 'rappellons', 'rapellons', 'rapelons'], 'rappelons', 'Avec « nous », pas de doublement du **l**, mais toujours deux **p**.'),
      t('Consigne', 'Il ___ (jeter) les anciens dossiers.', 'jeter, au présent', 'jette', '« Jeter » double le **t** devant un e muet.'),
      c('Note', 'Elle apelle le client et lui achette son stock.', 'Elle appelle le client et lui achète son stock.', '« Appeler » : deux **p**, deux **l**. « Acheter » : accent grave, un seul **t**.'),
      r('Courriel', 'Je vous rappelle pour causer du contrat.', ['rappelle', 'afin', 'évoquer'], ['causer'], 'Je vous rappelle afin d’évoquer le contrat.', '« Causer » est familier dans ce sens ; « évoquer » convient. « Afin de » remplace « pour » avec plus d’élégance.'),
    ],
  }),

  lesson({
    id: 'present-ir',
    hook: ['Deux verbes, deux mondes', '« Je finis » et « je pars » : même terminaison ?', 'Oui au singulier, non au pluriel. Les verbes en -ir cachent deux conjugaisons.'],
    rule: 'Au présent, les verbes du **2e groupe** prennent **-is, -is, -it, -issons, -issez, -issent** (je finis, nous finissons). Les verbes en **-ir du 3e groupe** perdent souvent la consonne du radical au singulier et prennent **-s, -s, -t, -ons, -ez, -ent** (je pars, nous partons ; je dors, nous dormons).',
    why: 'Au singulier, les deux groupes se ressemblent à l’oreille (je finis, je pars). C’est au pluriel qu’ils divergent, et c’est là que les fautes apparaissent : « ils partissent » ou « nous finons ».',
    table: {
      title: 'Finir (2e groupe) et partir (3e groupe)',
      rows: [row('je', 'fin', 'is'), row('nous', 'fin', 'issons'), row('ils', 'fin', 'issent'), row('je', 'par', 's', 'le t disparaît'), row('nous', 'part', 'ons'), row('ils', 'part', 'ent')],
    },
    examples: [
      ['Ils **réfléchissent** à votre offre.', '2e groupe : **-issent**.', true],
      ['Je **sors** à midi.', '3e groupe : le **t** de sortir disparaît au singulier.', true],
      ['Elle **ouvre** la séance.', 'Ouvrir, offrir, cueillir se conjuguent comme des verbes en -er : -e, -es, -e.', true],
      ['Ils partissent demain.', 'Faute : partir est du 3e groupe, donc **ils partent**.', false],
    ],
    pitfalls: [
      '**Ouvrir, couvrir, offrir, souffrir, cueillir** prennent **-e, -es, -e** au singulier : j’ouvre, tu offres.',
      'Le radical perd sa consonne au singulier : dormir → je **dors**, servir → je **sers**, mentir → je **mens**.',
      '**Courir** garde son r : je cours, nous courons.',
    ],
    tip: 'Testez avec **« ils… »** : « ils finissent » mais « ils partent ». Le pluriel révèle le groupe.',
    deeper: ['« Haïr », le rebelle du 2e groupe', 'Curiosité', '« Haïr » appartient au 2e groupe (nous haïssons) mais perd son tréma au singulier du présent : je **hais**, tu **hais**, il **hait**, prononcés « è ». Le tréma revient ensuite : nous haïssons, ils haïssent.'],
    ex: [
      j('Compte rendu', 'Les équipes ___ les tâches entre elles.', 'répartir', 'présent', 'elles', 'répartissent', 'Exception : « répartir » se conjugue comme « finir », d’où **répartissent**.'),
      j('Réunion', 'Je ___ à 17 heures aujourd’hui.', 'partir', 'présent', 'je', 'pars', '3e groupe : le **t** disparaît au singulier, je pars.'),
      q('Courriel', 'Nous ___ notre analyse cette semaine.', ['finissons', 'finons', 'finisons', 'finnissons'], 'finissons', '2e groupe : **-issons**, avec deux **s**.'),
      t('Boutique', 'Le magasin ___ (ouvrir) ses portes à 9 heures.', 'ouvrir, au présent', 'ouvre', '« Ouvrir » prend **-e** à la 3e personne du singulier : il ouvre.'),
      c('Note', 'Les clients choisisent souvent cette option et ils dorment sur place.', 'Les clients choisissent souvent cette option et ils dorment sur place.', '« Choisir » est du 2e groupe : ils choisi**ss**ent, avec deux **s**.'),
      r('Courriel', 'Je pars plus tôt car je finis mon truc.', ['quitte', 'achève', 'dossier'], ['truc'], 'Je quitte le bureau plus tôt car j’achève mon dossier.', '« Truc » est familier. « Quitter le bureau » et « achever un dossier » sont plus précis.'),
    ],
  }),

  lesson({
    id: 'present-etre-avoir-aller',
    hook: ['Les plus fréquents, les plus fautifs', '« Vous êtes, vous faites, vous dites »', 'Trois verbes qui refusent la terminaison -ez. Et ils ne sont pas les seuls à avoir leur caractère.'],
    rule: 'Être, avoir et aller sont **irréguliers** : leurs formes s’apprennent par cœur. **Être** : je suis, tu es, il est, nous sommes, vous êtes, ils sont. **Avoir** : j’ai, tu as, il a, nous avons, vous avez, ils ont. **Aller** : je vais, tu vas, il va, nous allons, vous allez, ils vont.',
    why: 'Ces trois verbes servent d’auxiliaires et de semi-auxiliaires : ils apparaissent dans presque chaque phrase. Une faute sur eux est donc très visible. Leur irrégularité vient du latin, où ils mêlaient déjà plusieurs racines.',
    table: {
      title: 'Les trois incontournables',
      rows: [row('je', '', 'suis · ai · vais'), row('tu', '', 'es · as · vas'), row('il, elle', '', 'est · a · va'), row('nous', '', 'sommes · avons · allons'), row('vous', '', 'êtes · avez · allez'), row('ils, elles', '', 'sont · ont · vont')],
    },
    examples: [
      ['Vous **êtes** attendu.', 'Jamais « vous étez ».', true],
      ['Tu **vas** bien ?', 'Avec « tu », **vas** prend un **s**.', true],
      ['Ils **vont** signer.', 'Aller sert à former le futur proche.', true],
      ['Tu a raison.', 'Faute : avec « tu », le verbe avoir s’écrit **as**.', false],
    ],
    pitfalls: [
      'À l’impératif, **va** perd son s, sauf devant **y** : va au bureau, mais **vas-y**.',
      '**Tu as** prend toujours un **s**, **il a** jamais.',
      '« J’ai » s’élide toujours : jamais « je ai ».',
    ],
    tip: 'Pour **tu**, pensez au **s** : tu es, tu as, tu vas. Pour **il**, jamais de s.',
    deeper: ['Trois racines pour un verbe', 'Étymologie', 'Le verbe « aller » est un patchwork : **je vais** vient du latin **vadere**, **nous allons** de **ambulare** (marcher), **j’irai** de **ire**. Trois verbes latins se sont fondus en un seul, d’où ces formes sans air de famille.'],
    ex: [
      j('Accueil', 'Vous ___ le bienvenu.', 'être', 'présent', 'vous', 'êtes', 'Forme irrégulière : **vous êtes**, avec un accent circonflexe.'),
      j('Message', 'Tu ___ déjà reçu la convocation ?', 'avoir', 'présent', 'tu', 'as', 'Avec « tu », le verbe avoir prend un **s** : tu as.'),
      q('Planning', 'Ils ___ présenter le projet demain.', ['vont', 'vonts', 'allent', 'vons'], 'vont', 'Aller à la 3e personne du pluriel : **ils vont**.'),
      t('Consigne', 'Le dossier est prêt : ___-y, je t’attends.', 'aller, à l’impératif', 'vas', 'Devant **y**, l’impératif « va » reprend un **s** : vas-y.'),
      c('Message', 'Tu a vu ? Nous somme en retard et ils son déjà là.', 'Tu as vu ? Nous sommes en retard et ils sont déjà là.', '« Tu as », « nous sommes », « ils sont » : formes irrégulières à connaître.'),
      r('Courriel', 'On va être en retard, on a un souci.', ['serons', 'rencontrons', 'difficulté'], ['souci', 'on'], 'Nous serons en retard car nous rencontrons une difficulté.', '« Souci » au sens de problème est familier. Le futur « serons » remplace « on va être ».'),
    ],
  }),

  lesson({
    id: 'present-faire-pouvoir',
    hook: ['Une faute qu’on entend partout', '« Vous faisez erreur. »', 'Le bon réflexe des terminaisons en -ez trahit ici : faire, dire et être ont leur propre forme.'],
    rule: '**Faire** : je fais, tu fais, il fait, nous faisons, vous **faites**, ils **font**. **Dire** : vous **dites**. **Pouvoir** : je **peux**, tu **peux**, il **peut**, nous pouvons, vous pouvez, ils **peuvent**. **Vouloir** : je **veux**, tu **veux**, il **veut**, nous voulons, vous voulez, ils **veulent**.',
    why: '**Pouvoir** et **vouloir** sont les seuls verbes avec **valoir** à prendre un **x** à « je » et « tu ». Quant à **faites** et **dites**, ce sont des formes très anciennes que l’usage n’a jamais régularisées.',
    table: {
      title: 'Pouvoir et vouloir',
      rows: [row('je', 'peu', 'x', 'x, pas s'), row('tu', 'peu', 'x'), row('il', 'peu', 't'), row('je', 'veu', 'x'), row('vous', 'voul', 'ez'), row('ils', 'veul', 'ent')],
    },
    examples: [
      ['Vous **faites** fausse route.', 'Jamais « vous faisez ».', true],
      ['Je **peux** vous aider ?', '**x** à la 1re personne.', true],
      ['**Puis-je** entrer ?', 'Dans l’interrogation inversée soutenue, « je peux » devient **puis-je**.', true],
      ['Vous disez vrai.', 'Faute : **vous dites**.', false],
    ],
    pitfalls: [
      'Les composés de dire ne suivent pas tous : vous **contredisez**, vous **interdisez**, vous **prédisez** ; mais vous **redites**.',
      '**Puis-je** est la seule forme correcte pour l’inversion : jamais « peux-je ».',
      'À l’impératif de vouloir, la forme de politesse est **veuillez** : veuillez patienter.',
    ],
    tip: 'Trois verbes seulement font **-tes** avec vous : **êtes, faites, dites**. Tous les autres font **-ez**.',
    deeper: ['« Veuillez » : un impératif de politesse', 'Usage épistolaire', '« Veuillez » est la forme d’impératif de vouloir réservée à la politesse : « Veuillez agréer mes salutations ». L’impératif ordinaire « voulez » n’existe plus que dans quelques tournures figées comme « ne m’en voulez pas ».'],
    ex: [
      j('Réclamation', 'Vous ___ erreur sur le montant.', 'faire', 'présent', 'vous', 'faites', 'Forme irrégulière : **vous faites**, jamais « faisez ».'),
      j('Accueil', 'Je ___ vous renseigner ?', 'pouvoir', 'présent', 'je', 'peux', '**x** à la 1re personne du singulier : je peux.'),
      q('Courriel', 'Ils ___ obtenir un rendez-vous rapidement.', ['veulent', 'veullent', 'voulent', 'veulents'], 'veulent', '3e personne du pluriel de vouloir : **ils veulent**.'),
      t('Formulaire', '___ remplir ce formulaire en majuscules.', 'vouloir, impératif de politesse', 'Veuillez', 'Impératif de politesse de vouloir : **veuillez**.'),
      c('Réunion', 'Que disez-vous ? Vous pouvez répéter ce que vous faisez ?', 'Que dites-vous ? Vous pouvez répéter ce que vous faites ?', '**Dites** et **faites** sont irréguliers avec « vous ».'),
      r('Courriel', 'Je peux venir ? Vous voulez que je ramène quoi ?', ['puis-je', 'souhaitez', 'apporte'], ['ramène', 'quoi'], 'Puis-je venir ? Que souhaitez-vous que j’apporte ?', '**Puis-je** est l’inversion soutenue de « je peux ». « Ramener » se dit d’une personne qu’on reconduit ; pour un objet, on **apporte**.'),
    ],
  }),

  lesson({
    id: 'accord-sujet-verbe',
    hook: ['Le casse-tête du collectif', '« Une foule de curieux s’est rassemblée » ou « se sont rassemblés » ?', 'Les deux sont admis. Mais certaines règles d’accord ne laissent aucun choix.'],
    rule: 'Le verbe s’accorde en **personne** et en **nombre** avec son sujet. Plusieurs sujets au singulier donnent un verbe au **pluriel** (Paul et Marie **viennent**). Si les sujets sont de personnes différentes, la 1re l’emporte sur la 2e, la 2e sur la 3e (toi et moi **sommes**, toi et lui **êtes**).',
    why: 'L’accord paraît évident, mais les sujets composés, les collectifs (la majorité, une foule de) et les sujets éloignés du verbe le compliquent. L’oreille n’aide pas : « il mange » et « ils mangent » sonnent pareil.',
    examples: [
      ['Le directeur et son adjoint **sont** absents.', 'Deux sujets singuliers : pluriel.', true],
      ['Ni lui ni elle n’**est** venu(e).', 'Avec **ni… ni**, le singulier est admis si un seul peut faire l’action ; le pluriel l’est aussi.', true],
      ['Toi et moi **partirons** ensemble.', 'La 1re personne l’emporte : nous.', true],
      ['Mon frère et moi est d’accord.', 'Faute : « mon frère et moi » équivaut à « nous » : **sommes**.', false],
    ],
    pitfalls: [
      'Avec un collectif suivi d’un complément (une foule de, la plupart de), l’accord se fait selon le sens : le plus souvent au pluriel quand on pense aux individus.',
      'Avec **chacun** ou **aucun**, le verbe reste au singulier : chacun **fait** ce qu’il veut.',
      'Des sujets synonymes ou en gradation peuvent garder le singulier : son courage, son audace **force** l’admiration.',
    ],
    tip: 'Remplacez les sujets par le pronom qui les résume : « Paul et moi » = **nous**, « toi et Léa » = **vous**, « Paul et Léa » = **ils**.',
    deeper: ['L’accord de proximité', 'Histoire de la grammaire', 'Jusqu’au XVIIe siècle, on pouvait accorder avec le sujet le plus proche : « le cœur et les yeux **sont** » mais aussi « les yeux et le cœur **est** ». Les grammairiens classiques ont imposé le pluriel systématique. L’accord de proximité refait parfois surface dans les débats sur l’écriture inclusive.'],
    ex: [
      j('Compte rendu', 'Le chef de projet et moi ___ le planning.', 'valider', 'présent', 'nous', 'validons', '« Le chef de projet et moi » équivaut à « nous » : **validons**.'),
      q('Courriel', 'Chacun des participants ___ recevoir une attestation.', ['va', 'vont', 'vas', 'allons'], 'va', '« Chacun » est singulier : **va**.'),
      t('Message', 'Toi et ton collègue ___ (être) invités.', 'être, au présent', 'êtes', '« Toi et ton collègue » équivaut à « vous » : **êtes**.'),
      q('Rapport', 'La direction et les syndicats ___ trouvé un accord.', ['ont', 'a', 'avons', 'as'], 'ont', 'Deux sujets coordonnés : le verbe se met au pluriel.'),
      c('Note', 'Le prix et la qualité est importants pour nos clients.', 'Le prix et la qualité sont importants pour nos clients.', 'Deux sujets : pluriel, **sont**, et l’adjectif au masculin pluriel.'),
      r('Courriel', 'Mon chef et moi, on est ok pour la date.', ['sommes', 'favorables', 'proposée'], ['ok', 'on'], 'Mon responsable et moi sommes favorables à la date proposée.', '« Ok » est familier ; « mon responsable et moi » commande la 1re personne du pluriel : **sommes**.'),
    ],
  }),

  lesson({
    id: 'sujet-inverse',
    hook: ['Dans un rapport', '« Les erreurs que contiennent ce document… »', 'Qu’est-ce qui contient ? Le document, au singulier. Le sujet s’est caché après le verbe.'],
    rule: 'Le sujet peut être placé **après le verbe** (sujet inversé) ou **loin du verbe** (sujet éloigné). Le verbe s’accorde toujours avec son vrai sujet, quelle que soit sa place. L’inversion est fréquente après **que, où, ainsi, peut-être**, dans les questions et les incises (dit-il).',
    why: 'Quand le sujet suit le verbe, on a tendance à accorder avec le mot qui précède. Quand il en est éloigné par une relative ou un complément, on accorde avec le nom le plus proche. Dans les deux cas, l’accord est faux.',
    examples: [
      ['Voici les documents que **demande** le client.', 'Qui demande ? Le client : singulier.', true],
      ['Où **sont** passés **les dossiers** ?', 'Le sujet « les dossiers » suit le verbe.', true],
      ['**Les clients**, satisfaits de notre service, **reviennent**.', 'Sujet éloigné par une apposition.', true],
      ['Les pièces qu’exigent l’administration sont prêtes.', 'Faute : c’est l’administration qui exige : **qu’exige**.', false],
    ],
    pitfalls: [
      'Après **que** relatif, cherchez le sujet après le verbe : le livre que **lisent** mes enfants.',
      'Dans les incises, le sujet est inversé : « J’arrive », **dit-elle**.',
      'Le pronom complément placé avant le verbe n’est jamais le sujet : les dossiers, je **les** transmets.',
    ],
    tip: 'Remettez la phrase dans l’ordre sujet-verbe : « l’administration exige les pièces ». Le bon accord saute aux yeux.',
    deeper: ['L’inversion, marque du style soutenu', 'Stylistique', 'Le français parlé évite l’inversion (« tu viens ? »), mais l’écrit soutenu l’emploie volontiers : « Peut-être viendra-t-il », « Ainsi s’achève la séance ». Après **peut-être**, **sans doute** et **ainsi** en tête de phrase, elle est même attendue.'],
    ex: [
      q('Rapport', 'Voici les chiffres que ___ le service financier.', ['communique', 'communiquent', 'communiques', 'communiquons'], 'communique', 'Qui communique ? Le service financier : singulier.'),
      t('Courriel', 'Où ___ (se trouver) les clés de la salle ?', 'se trouver, au présent', 'se trouvent', 'Le sujet « les clés » est placé après le verbe : pluriel.'),
      q('Compte rendu', 'Les solutions qu’___ notre équipe sont nombreuses.', ['envisage', 'envisagent', 'envisages', 'envisageons'], 'envisage', 'Qui envisage ? Notre équipe : singulier.'),
      c('Note', 'Peut-être viendront-il demain.', 'Peut-être viendra-t-il demain.', 'Le sujet « il » est singulier ; entre deux voyelles, on ajoute un **-t-** euphonique.'),
      c('Lettre', 'Les difficultés que rencontre nos clients doivent être traitées.', 'Les difficultés que rencontrent nos clients doivent être traitées.', 'Qui rencontre ? Nos clients : pluriel, **rencontrent**.'),
      r('Rapport', 'Il y a peut-être un problème avec les chiffres.', ['peut-être', 'existe-t-il', 'anomalie'], ['problème', 'il y a'], 'Peut-être existe-t-il une anomalie dans les chiffres.', 'Après « peut-être » en tête de phrase, l’inversion est de mise : **existe-t-il**. « Anomalie » est plus précis que « problème ».'),
    ],
  }),
];
