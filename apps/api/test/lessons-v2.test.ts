import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CURRICULUM } from '../src/v2/curriculum.js';
import { grade, normalize } from '../src/v2/grading.js';
import { WRITTEN_LESSONS } from '../src/v2/lessons/index.js';

const ids = CURRICULUM.flatMap((a) => a.scenes.map((s) => s.id));

test('toutes les scènes du programme ont une leçon rédigée, sans doublon', () => {
  const written = WRITTEN_LESSONS.map((l) => l.id);
  assert.equal(new Set(written).size, written.length, 'leçon en double');
  for (const id of written) assert.ok(ids.includes(id), `${id} : hors programme`);
  const missing = ids.filter((id) => !written.includes(id));
  assert.deepEqual(missing, [], `leçons manquantes : ${missing.join(', ')}`);
});

test('chaque leçon est complète et ses exercices se corrigent avec leurs propres réponses', () => {
  for (const l of WRITTEN_LESSONS) {
    assert.ok(l.rule && l.why && l.tip && l.deeper.body, `${l.id} : bloc vide`);
    assert.ok(l.examples.length >= 3, `${l.id} : moins de 3 exemples`);
    assert.ok(l.pitfalls.length >= 2, `${l.id} : moins de 2 pièges`);
    assert.equal(l.exercises.length, 6, `${l.id} : il faut 6 exercices`);
    assert.equal(new Set(l.exercises.map((e) => e.id)).size, 6, `${l.id} : identifiants d'exercice en double`);
    for (const e of l.exercises) {
      const where = `${e.id}`;
      assert.ok(e.explanation.length > 10, `${where} : explication absente`);
      switch (e.type) {
        case 'qcm':
          assert.equal(e.sentence.split('___').length, 2, `${where} : un seul emplacement attendu`);
          assert.ok(e.options.includes(e.answer), `${where} : réponse absente des options`);
          assert.equal(new Set(e.options).size, e.options.length, `${where} : options en double`);
          assert.ok(grade(e, e.answer).correct, where);
          break;
        case 'trous':
        case 'conjugaison':
          assert.equal(e.sentence.split('___').length, 2, `${where} : un seul emplacement attendu`);
          for (const a of e.answers) assert.ok(grade(e, a).correct, `${where} : « ${a} » refusé`);
          break;
        case 'correction':
          assert.ok(!e.sentence.includes('___'), `${where} : pas d'emplacement dans une correction`);
          for (const a of e.answers) {
            assert.notEqual(normalize(a, e.strictCase), normalize(e.sentence, e.strictCase), `${where} : correction identique à la phrase`);
            assert.ok(grade(e, a).correct, where);
          }
          break;
        case 'reformulation':
          assert.ok(grade(e, e.model).correct, `${where} : le modèle ne passe pas la correction`);
          for (const f of e.forbidden) assert.ok(!normalize(e.model).split(/[^\p{L}'-]+/u).includes(normalize(f)), `${where} : mot interdit « ${f} » dans le modèle`);
          break;
      }
    }
  }
});
