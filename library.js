/* library.js: the exercise library the Health screens use. It runs after data-exercises.js and data-extra.js and,
   from the categories those files already carry, gives every move a type (lifting, cardio or stretch) and ONLY the
   numbers that type is tracked by. It also fills the few missing descriptions and adds the cardio moves. */
(function () {
  'use strict';
  var EK = window.EK_EXERCISES || [], EXTRA = window.EXTRA_EXERCISES || [];

  // Descriptions the source files lack (drafted by a free model from the names alone, checked by hand).
  var PRIMER = {
    ek0122: 'Strengthens the thighs, seat and hamstrings.',
    ek0274: 'Builds the calf muscles of the lower leg.',
    ek0291: 'Strengthens the front abdominal muscles.',
    ek0234: 'Isolates and strengthens the biceps.',
    ek0215: 'Isolates the biceps using an incline bench.',
    ek0237: 'Works the biceps one arm at a time.',
    ek0245: 'Isolates the biceps through a long range of motion.',
    ek0248: 'Works the biceps one arm at a time over an incline bench.'
  };
  // Stretches where how far she gets can be named by a landmark on the leg.
  var REACH = /hamstring|forward (fold|bend)|toe touch|seated (fold|reach)|sit and reach|straddle|child/i;

  // --- Cardio, with original drawn panels (figure.js). met: [moderate, hard], 2024 Adult Compendium.
  function move(id, name, primer, steps, muscles, met, anchor, a, b, caps) {
    return { id: id, name: name, kind: 'cardio', load: 'cardio', equip: met.equip || 'machine', primary: muscles, secondary: [],
      primer: primer, steps: steps, tips: [], met: [met[0], met[1]], src: 'own',
      fig: { anchor: anchor, frames: [{ cap: caps[0], pose: a }, { cap: caps[1], pose: b }] } };
  }
  function met(mod, hard, equip) { var m = [mod, hard]; m.equip = equip; return m; }
  var CARDIO = [
    move('cd-walk', 'Walking', 'Easy on the joints; works the heart and legs.',
      ['Stand tall and look ahead.', 'Step heel first and swing your arms.', 'Keep a pace where you can still talk.'],
      ['quads', 'calves'], met(3.8, 4.8, 'body'), 'hip',
      { torso: 178, legN: [28, 8], legF: [-22, -34], armN: [-20, -5], armF: [20, 45] },
      { torso: 178, legN: [-22, -34], legF: [28, 8], armN: [20, 45], armF: [-20, -5] }, ['Step forward.', 'Swap legs and arms.']),
    move('cd-run', 'Running', 'Builds heart and lung endurance and leg strength.',
      ['Start at an easy jog.', 'Land softly under your hips.', 'Swing bent arms and breathe steadily.'],
      ['quads', 'hamstrings', 'calves'], met(7.5, 9.3, 'body'), 'hip',
      { torso: 170, legN: [55, -10], legF: [-25, -85], armN: [-35, 45], armF: [45, 120], lift: 4 },
      { torso: 170, legN: [-25, -85], legF: [55, -10], armN: [45, 120], armF: [-35, 45], lift: 4 }, ['Push off.', 'Land and swap.']),
    move('cd-ellip', 'Elliptical', 'Low impact cardio for legs and arms together.',
      ['Step onto the pedals and hold the moving handles.', 'Glide in a smooth oval, heels down.', 'Set the level you can keep up.'],
      ['quads', 'glutes'], met(5.0, 9.0), 'hip',
      { torso: 176, legN: [35, 5], legF: [-5, -30], armN: [55, 100], armF: [35, 80], lift: 12, props: { mat: [-60, 60] } },
      { torso: 176, legN: [-5, -30], legF: [35, 5], armN: [35, 80], armF: [55, 100], lift: 12, props: { mat: [-60, 60] } }, ['Glide one foot forward.', 'Then the other.']),
    move('cd-rower', 'Rowing machine', 'Full body cardio that leans on the legs and back.',
      ['Sit with knees bent, hands on the handle.', 'Push with your legs, then lean back and pull to your ribs.', 'Arms out first, then bend your knees to return.'],
      ['lats', 'quads'], met(5.0, 7.5), 'ankleN',
      { torso: 165, legN: [125, 20, 100], legF: [125, 20, 100], armN: [85, 90], armF: [85, 90], lift: 14, props: { box: { at: 'hip', w: 40, h: 12 } } },
      { torso: 200, legN: [95, 85, 140], legF: [95, 85, 140], armN: [-25, 100], armF: [-25, 100], lift: 14, props: { box: { at: 'hip', w: 40, h: 12 } } }, ['Start: knees bent, arms long.', 'Finish: legs out, handle to ribs.']),
    move('cd-stair', 'Stair machine', 'Hard climbing cardio for legs and seat.',
      ['Hold the rails lightly and stand tall.', 'Step all the way onto each stair.', 'Keep your weight over your feet, not your hands.'],
      ['glutes', 'quads'], met(7.0, 9.3), 'hip',
      { torso: 172, legN: [75, -5], legF: [0, -5], armN: [25, 60], armF: [15, 50], lift: 14, props: { box: { at: 'ankleF', w: 56 } } },
      { torso: 172, legN: [0, -5], legF: [75, -5], armN: [15, 50], armF: [25, 60], lift: 14, props: { box: { at: 'ankleN', w: 56 } } }, ['Step up.', 'Swap legs.']),
    move('cd-bike', 'Stationary bike', 'Seated cardio that is gentle on the knees.',
      ['Set the seat so your knee stays a little bent at the bottom.', 'Pedal smoothly and keep your back long.', 'Set the level you can keep up.'],
      ['quads', 'calves'], met(6.0, 8.0), 'hip',
      { torso: 150, legN: [80, 0], legF: [45, -25], armN: [65, 80], armF: [65, 80], lift: 20, props: { chair: true } },
      { torso: 150, legN: [45, -25], legF: [80, 0], armN: [65, 80], armF: [65, 80], lift: 20, props: { chair: true } }, ['Push one pedal down.', 'Then the other.'])
  ];

  function typeOf(e) {
    if (e.kind === 'cardio') return 'cardio';
    // Timed holds (planks, wall sit) are holds, not lifts: no lifting move ever asks for a duration.
    return e.kind === 'stretch' || e.load === 'time' || e.load === 'hold' ? 'stretch' : 'lifting';
  }
  function metricsOf(e) {
    var t = typeOf(e);
    if (t === 'cardio') return ['time', 'level'];
    if (t === 'stretch') return e.kind === 'stretch' && REACH.test(e.name) ? ['hold', 'reach'] : ['hold'];
    return e.load === 'weight' ? ['weight', 'sets', 'reps'] : e.load === 'band' ? ['band', 'sets', 'reps'] : ['sets', 'reps'];
  }

  CARDIO.forEach(function (e) { if (!EXTRA.some(function (x) { return x.id === e.id; })) EXTRA.push(e); });
  EK.concat(EXTRA).forEach(function (e) {
    if (!e.primer && PRIMER[e.id]) e.primer = PRIMER[e.id];
    // Some source entries open with a bare "Steps" line.
    if (e.steps) e.steps = e.steps.filter(function (s) { return !/^\s*steps\s*:?\s*$/i.test(s); });
    e.type = typeOf(e);
    e.metrics = metricsOf(e);
  });
  window.EXTRA_EXERCISES = EXTRA;
  window.Library = { all: function () { return EK.concat(EXTRA); }, typeOf: typeOf, metricsOf: metricsOf, reaches: ['knee', 'shin', 'ankle', 'toes', 'past toes'] };
})();
