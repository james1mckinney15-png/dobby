/* data-extra.js — stretches and beginner moves written for this app, with original step panels
   (drawn by figure.js from the poses below). Text and poses are original to this app. */
(function () {
  var STAND = { torso: 180, legN: [0, 0], legF: [0, 0], armN: [4, 0], armF: [-4, 0] };
  var STANDF = { view: 'front', torso: 180, legN: [4, 0], legF: [4, 0], armN: [8, 2], armF: [8, 2] };
  var QUAD = { torso: 100, legN: [0, -90, -90], legF: [0, -90, -90], armN: [0, 0], armF: [0, 0], ground: ['kneeN', 'handN'] };
  var SUPINE_BENT = { torso: -90, legN: [140, 30, 90], legF: [140, 30, 90], armN: [90, 90], armF: [90, 90] };
  var KNEEL = { torso: 180, legN: [0, -90, -92], legF: [0, -90, -92], armN: [2, 0], armF: [-2, 0], ground: ['kneeN', 'toeN'] };
  function P(base, over) { var o = {}; var k; for (k in base) o[k] = base[k]; for (k in over) o[k] = over[k]; return o; }

  var S = [];
  function stretch(o) { o.kind = 'stretch'; o.load = 'hold'; o.hold = o.hold || [20, 40]; o.src = 'own'; S.push(o); }
  function move(o) { o.kind = 'workout'; o.src = 'own'; S.push(o); }

  stretch({ id: 'st-quad', name: 'Standing Quad Stretch', primary: ['quads'], secondary: ['hip-flexors'], equip: 'body', sides: true,
    primer: 'Stretches the front of the thigh.',
    steps: ['Stand tall facing a wall and rest one hand on it for balance.', 'Bend one knee and hold that ankle behind you.', 'Keep your knees side by side and gently push your hips forward until you feel the front of the thigh.', 'Hold, breathing slowly, then switch legs.'],
    tips: ['If you cannot reach your ankle, loop a towel around it.'],
    fig: { anchor: 'ankleF', frames: [
      { cap: 'Stand tall, one hand on the wall.', pose: P(STAND, { armF: [82, 88], ground: ['ankleF', 'toeF'], props: { wall: 'handF', wallGap: 3 } }) },
      { cap: 'Hold your ankle behind you. Hips forward.', pose: P(STAND, { legN: [-10, 190, 230], armN: [-25, -8], armF: [82, 88], ground: ['ankleF', 'toeF'], props: { wall: 'handF', wallGap: 3 }, arrow: { at: 'hip', dir: 90, len: 16, off: [14, 0] } }) }] } });

  stretch({ id: 'st-fold', name: 'Seated Forward Fold', primary: ['hamstrings'], secondary: ['lower-back', 'calves'], equip: 'body',
    primer: 'Stretches the backs of the legs and the low back.',
    steps: ['Sit tall with both legs straight out in front of you.', 'Hinge forward from your hips, keeping your chest long.', 'Reach toward your shins or toes and stop at a gentle pull.', 'Hold and breathe. Come up slowly.'],
    tips: ['Bend your knees a little if your low back rounds a lot.'],
    fig: { anchor: 'hip', frames: [
      { cap: 'Sit tall, legs straight.', pose: { torso: 180, legN: [90, 90, 180], legF: [90, 90, 180], armN: [8, 8], armF: [12, 8] } },
      { cap: 'Hinge forward and reach.', pose: { torso: 125, curve: 0.15, head: 8, legN: [90, 90, 180], legF: [90, 90, 180], armN: [64, 60], armF: [66, 62], arrow: { at: 'handN', dir: 90, len: 14, off: [6, 4] } } }] } });

  stretch({ id: 'st-ham-towel', name: 'Lying Hamstring Stretch with Towel', primary: ['hamstrings'], secondary: ['calves'], equip: 'body', sides: true,
    primer: 'A gentle way to stretch the back of the thigh without straining your back.',
    steps: ['Lie on your back with both knees bent and feet flat.', 'Loop a towel or strap around one foot and hold the ends.', 'Straighten that leg toward the ceiling.', 'Pull gently until you feel the back of the thigh. Hold, then switch legs.'],
    tips: ['Keep your head and shoulders relaxed on the floor.'],
    fig: { anchor: 'hip', frames: [
      { cap: 'Towel around one foot, knee bent.', pose: P(SUPINE_BENT, { legN: [180, 90, 180], armN: [150, 160], armF: [148, 162], props: { strap: ['handN', 'ankleN'], mat: [-85, 75] } }) },
      { cap: 'Straighten the leg up and pull gently.', pose: P(SUPINE_BENT, { legN: [168, 168], armN: [150, 160], armF: [148, 162], props: { strap: ['handN', 'toeN'], mat: [-85, 75] }, arrow: { at: 'kneeN', dir: -60, len: 14, off: [-6, 0] } }) }] } });

  stretch({ id: 'st-hipflexor', name: 'Half-Kneeling Hip Flexor Stretch', primary: ['hip-flexors'], secondary: ['quads'], equip: 'body', sides: true,
    primer: 'Stretches the front of the hip, which gets tight from sitting.',
    steps: ['Kneel on one knee with the other foot flat in front of you. Put a pillow under the knee if needed.', 'Stand tall and gently tuck your tailbone under.', 'Shift your hips forward until you feel the front of the back hip.', 'For more, reach the arm on the kneeling side overhead. Hold, then switch.'],
    tips: ['Keep your front knee over your ankle, not past your toes.'],
    fig: { anchor: 'ankleF', frames: [
      { cap: 'Kneel on one knee, tall.', pose: { torso: 180, legF: [90, 0], legN: [-5, -90, -95], armN: [-30, 60], armF: [-30, 60], ground: ['kneeN', 'ankleF', 'toeF'] } },
      { cap: 'Shift hips forward, reach up.', pose: { torso: 180, legF: [93, 8], legN: [-27, -90, -95], armN: [172, 178], armF: [-30, 60], ground: ['kneeN', 'ankleF', 'toeF'], arrow: { at: 'hip', dir: 90, len: 16, off: [16, 0] } } }] } });

  stretch({ id: 'st-calf-wall', name: 'Wall Calf Stretch', primary: ['calves'], secondary: ['achilles'], equip: 'body', sides: true,
    primer: 'Stretches the upper calf.',
    steps: ['Face a wall with your hands on it at shoulder height.', 'Step one foot back. Keep that leg straight and the heel on the floor.', 'Bend the front knee and lean toward the wall until you feel the back calf.', 'Hold, then switch legs.'],
    tips: ['Point both feet straight ahead.'],
    fig: { anchor: 'handN', frames: [
      { cap: 'Hands on the wall.', pose: { torso: 172, legN: [-6, -6], legF: [-6, -6], armN: [95, 90], armF: [95, 90], ground: ['toeN', 'ankleN', 'toeF', 'ankleF'], props: { wall: 'handN', wallGap: 3 } } },
      { cap: 'Step back, heel down, lean in.', pose: { torso: 165, legN: [-28, -28, 90], legF: [35, -20, 90], armN: [95, 92], armF: [95, 92], ground: ['toeN', 'ankleN', 'toeF', 'ankleF'], props: { wall: 'handN', wallGap: 3 }, arrow: { at: 'hip', dir: 90, len: 14, off: [16, 0] } } }] } });

  stretch({ id: 'st-calf-bent', name: 'Bent-Knee Calf Stretch', primary: ['calves'], secondary: ['achilles'], equip: 'body', sides: true,
    primer: 'Stretches the lower calf and the Achilles tendon.',
    steps: ['Start as in the wall calf stretch, one foot back.', 'Bend the back knee a little while keeping that heel down.', 'Lean in until you feel it low in the calf, near the heel.', 'Hold, then switch legs.'],
    tips: ['This one is subtle. A small bend is enough.'],
    fig: { anchor: 'handN', frames: [
      { cap: 'Back leg straight, heel down.', pose: { torso: 165, legN: [-28, -28, 90], legF: [35, -20, 90], armN: [95, 92], armF: [95, 92], ground: ['toeN', 'ankleN', 'toeF', 'ankleF'], props: { wall: 'handN', wallGap: 3 } } },
      { cap: 'Bend the back knee, keep the heel down.', pose: { torso: 168, legN: [-5, -30, 90], legF: [30, -15, 90], armN: [95, 92], armF: [95, 92], ground: ['toeN', 'ankleN', 'toeF', 'ankleF'], props: { wall: 'handN', wallGap: 3 }, arrow: { at: 'kneeN', dir: 10, len: 12, off: [-12, 0] } } }] } });

  stretch({ id: 'st-butterfly', name: 'Butterfly Stretch', primary: ['adductors'], secondary: ['glutes'], equip: 'body',
    primer: 'Stretches the inner thighs and hips.',
    steps: ['Sit tall and press the soles of your feet together.', 'Hold your feet or ankles.', 'Let your knees lower toward the floor. Do not push them down hard.', 'Hold and breathe.'],
    tips: ['Move your feet farther from your body if your knees feel strained.'],
    fig: { view: 'front', anchor: 'hip', frames: [
      { cap: 'Soles together, sit tall.', pose: { view: 'front', legsFront: true, torso: [180, 0.9], legN: [[70, 0.95], [-98, 0.95], [0, 0.4]], legF: [[70, 0.95], [-98, 0.95], [0, 0.4]], armN: [-8, -20], armF: [-8, -20] } },
      { cap: 'Let your knees lower.', pose: { view: 'front', legsFront: true, torso: [180, 0.85], legN: [[82, 0.95], [-97, 0.98], [0, 0.4]], legF: [[82, 0.95], [-97, 0.98], [0, 0.4]], armN: [-8, -20], armF: [-8, -20], arrow: [{ at: 'kneeN', dir: 0, len: 12, off: [0, 14] }, { at: 'kneeF', dir: 0, len: 12, off: [0, 14] }] } }] } });

  stretch({ id: 'st-straddle', name: 'Seated Straddle Stretch', primary: ['adductors'], secondary: ['hamstrings'], equip: 'body',
    primer: 'Stretches the inner thighs and the backs of the legs.',
    steps: ['Sit tall with your legs spread wide, toes pointing up.', 'Place your hands on the floor in front of you.', 'Walk your hands forward, leaning from your hips with a long back.', 'Stop at a gentle pull and hold.'],
    tips: ['Only go as wide as feels comfortable.'],
    fig: { view: 'front', anchor: 'hip', frames: [
      { cap: 'Legs wide, sit tall.', pose: { view: 'front', torso: 180, legN: [[92, 0.95], [92, 0.95], [180, 0.5]], legF: [[92, 0.95], [92, 0.95], [180, 0.5]], armN: [-8, -6], armF: [-8, -6] } },
      { cap: 'Walk your hands forward.', pose: { view: 'front', torso: [180, 0.72], head: 0, legN: [[92, 0.95], [92, 0.95], [180, 0.5]], legF: [[92, 0.95], [92, 0.95], [180, 0.5]], armN: [[-6, 0.65], [-4, 0.6]], armF: [[-6, 0.65], [-4, 0.6]] } }] } });

  stretch({ id: 'st-fig4', name: 'Figure-Four Stretch', primary: ['glutes'], secondary: ['it-band'], equip: 'body', sides: true,
    primer: 'Stretches the buttock and outer hip.',
    steps: ['Lie on your back with both knees bent.', 'Cross one ankle over the other knee.', 'Lift the bottom foot and hold behind that thigh.', 'Pull gently toward you until you feel the crossed side. Hold, then switch.'],
    tips: ['Keep your head down and shoulders relaxed.'],
    fig: { anchor: 'shoulder', frames: [
      { cap: 'Cross one ankle over the other knee.', pose: P(SUPINE_BENT, { legN: [[120, 0.7], [178, 0.45], [90, 0.6]], props: { mat: [-85, 75] } }) },
      { cap: 'Pull the bottom thigh toward you.', pose: P(SUPINE_BENT, { legF: [165, 95, 185], legN: [[135, 0.7], [206, 0.53], [120, 0.6]], armN: [120, 100], armF: [118, 98], props: { mat: [-85, 75] }, arrow: { at: 'kneeF', dir: -60, len: 12, off: [-4, 8] } }) }] } });

  stretch({ id: 'st-knee-chest', name: 'Knee-to-Chest Stretch', primary: ['lower-back'], secondary: ['glutes'], equip: 'body', sides: true,
    primer: 'Eases the low back and stretches the buttock.',
    steps: ['Lie on your back with both knees bent and feet flat.', 'Bring one knee toward your chest.', 'Hold just below the knee and hug it in gently.', 'Hold, then switch. You can also hug both knees.'],
    tips: ['Let your low back stay heavy on the floor.'],
    fig: { anchor: 'shoulder', frames: [
      { cap: 'On your back, knees bent.', pose: P(SUPINE_BENT, { props: { mat: [-85, 75] } }) },
      { cap: 'Hug one knee in.', pose: P(SUPINE_BENT, { legN: [215, 120, 210], armN: [139, 139], armF: [139, 139], props: { mat: [-85, 75] }, arrow: { at: 'kneeN', dir: -100, len: 12, off: [-4, 10] } }) }] } });

  stretch({ id: 'st-child', name: "Child's Pose", primary: ['lower-back', 'lats'], secondary: ['shoulders'], equip: 'body',
    primer: 'A resting stretch for the back, hips and shoulders.',
    steps: ['Kneel with your big toes together and knees apart.', 'Sit your hips back toward your heels.', 'Walk your hands forward and rest your forehead on the floor or a pillow.', 'Breathe slowly into your back.'],
    tips: ['Put a pillow between your heels and hips if they do not reach.'],
    fig: { anchor: 'kneeN', frames: [
      { cap: 'Kneel tall.', pose: KNEEL },
      { cap: 'Sit back and reach forward.', pose: { torso: 66, curve: 0.45, head: 4, legN: [60, -90, -92], legF: [60, -90, -92], armN: [94, 90], armF: [96, 91], ground: ['kneeN', 'toeN', 'handN'], arrow: { at: 'hip', dir: -90, len: 12, off: [-10, 10] } } }] } });

  stretch({ id: 'st-catcow', name: 'Cat-Cow', primary: ['lower-back'], secondary: ['abs', 'neck'], equip: 'body', hold: [8, 10], holdUnit: 'rounds',
    primer: 'Gently moves the whole spine. A good warm-up.',
    steps: ['Start on hands and knees, hands under shoulders and knees under hips.', 'Cat: round your back toward the ceiling and tuck your chin.', 'Cow: let your belly drop, lift your chest and look forward.', 'Move slowly between the two with your breath.'],
    tips: ['Move only as far as is comfortable.'],
    fig: { anchor: 'kneeN', frames: [
      { cap: 'Hands and knees.', pose: QUAD },
      { cap: 'Cat: round your back up.', pose: P(QUAD, { curve: 1, head: 30, arrow: { at: 'hip', dir: 180, len: 12, off: [24, 16] } }) },
      { cap: 'Cow: belly down, chest up.', pose: P(QUAD, { curve: -0.8, head: -22 }) }] } });

  stretch({ id: 'st-cobra', name: 'Cobra Stretch', primary: ['abs'], secondary: ['hip-flexors'], equip: 'body',
    primer: 'Stretches the front of the body and the belly.',
    steps: ['Lie face down with your hands under your shoulders.', 'Press through your hands to lift your chest.', 'Keep your hips on the floor and your shoulders away from your ears.', 'Lift only as high as feels good. Lower slowly.'],
    tips: ['Stay on your forearms for a gentler version.'],
    fig: { anchor: 'hip', frames: [
      { cap: 'Face down, hands under shoulders.', pose: { torso: 90, legN: [-90, -90, -92], legF: [-90, -90, -92], armN: [-165, 15], armF: [-160, 18], props: { mat: [-95, 70] } } },
      { cap: 'Press up and lift your chest.', pose: { torso: 138, curve: -0.5, head: -15, legN: [-90, -90, -92], legF: [-90, -90, -92], armN: [6, 22], armF: [8, 22], props: { mat: [-95, 70] }, ground: ['kneeN', 'handN'], arrow: { at: 'shoulder', dir: 160, len: 14, off: [4, 12] } } }] } });

  stretch({ id: 'st-chest-wall', name: 'Wall Chest Stretch', primary: ['chest'], secondary: ['shoulders', 'biceps'], equip: 'body', sides: true,
    primer: 'Opens up the chest and the front of the shoulder.',
    steps: ['Stand side-on to a wall.', 'Place your palm on the wall behind you at shoulder height, arm straight.', 'Step forward with the outside foot and slowly turn your chest away from the wall.', 'Stop at a gentle stretch and hold. Switch sides.'],
    tips: ['A lower hand stretches the biceps more; a higher hand stretches the chest more.'],
    fig: { anchor: 'handN', frames: [
      { cap: 'Palm on the wall behind you.', pose: P(STAND, { armN: [-90, -92], ground: ['ankleN', 'toeN'], props: { wall: 'handN', wallGap: -13 } }) },
      { cap: 'Step forward and turn away.', pose: P(STAND, { torso: 176, legF: [22, -5], legN: [-8, -8], armN: [-96, -98], ground: ['ankleN', 'toeN'], props: { wall: 'handN', wallGap: -13 }, arrow: { at: 'shoulder', dir: 90, len: 14, off: [16, 0] } }) }] } });

  stretch({ id: 'st-chest-clasp', name: 'Hands-Behind-Back Chest Opener', primary: ['chest'], secondary: ['shoulders'], equip: 'body',
    primer: 'Opens the chest and helps undo slouching.',
    steps: ['Stand tall and clasp your hands behind your back.', 'Straighten your arms and lift your hands a little.', 'Squeeze your shoulder blades together and lift your chest.', 'Hold and breathe.'],
    tips: ['Hold a towel between your hands if they do not meet.'],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Clasp your hands behind you.', pose: P(STAND, { armN: [-14, -4], armF: [-16, -6] }) },
      { cap: 'Straighten and lift. Chest up.', pose: P(STAND, { armN: [-42, -42], armF: [-44, -44], head: -5, arrow: { at: 'handN', dir: -135, len: 12, off: [-4, 0] } }) }] } });

  stretch({ id: 'st-crossbody', name: 'Cross-Body Shoulder Stretch', primary: ['shoulders-rear'], secondary: ['rotator-cuff'], equip: 'body', sides: true,
    primer: 'Stretches the back of the shoulder.',
    steps: ['Stand or sit tall.', 'Bring one arm straight across your chest.', 'With the other hand, pull it gently toward your chest above the elbow.', 'Keep that shoulder down. Hold, then switch.'],
    tips: ['Pull above the elbow, not on the joint.'],
    fig: { view: 'front', anchor: 'hip', frames: [
      { cap: 'Arm across your chest.', pose: P(STANDF, { armN: [[-90, 0.9], [-90, 0.9]], armF: [-20, 166] }) },
      { cap: 'Pull it gently toward you.', pose: P(STANDF, { armN: [[-82, 0.8], [-96, 0.8]], armF: [-25, 160], arrow: { at: 'elbowN', dir: -90, len: 12, off: [-2, -10] } }) }] } });

  stretch({ id: 'st-triceps', name: 'Overhead Triceps Stretch', primary: ['triceps'], secondary: ['lats'], equip: 'body', sides: true,
    primer: 'Stretches the back of the upper arm.',
    steps: ['Raise one arm, bend the elbow and drop your hand behind your head.', 'Place your other hand on that elbow.', 'Press the elbow gently back and down.', 'Hold, then switch.'],
    tips: ['Keep your head up; do not push it forward.'],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Hand behind your head.', pose: P(STAND, { armN: [175, -12], armF: [120, -110] }) },
      { cap: 'Press the elbow back gently.', pose: P(STAND, { armN: [186, -8], armF: [116, -104], arrow: { at: 'elbowN', dir: -90, len: 12, off: [6, 6] } }) }] } });

  stretch({ id: 'st-sidebend', name: 'Standing Side Bend', primary: ['obliques'], secondary: ['lats'], equip: 'body', sides: true,
    primer: 'Stretches the sides of the waist and the back.',
    steps: ['Stand tall with feet hip-width apart.', 'Reach one arm overhead.', 'Lean to the opposite side, reaching up and over.', 'Keep both feet planted. Hold, then switch.'],
    tips: ['Think "up and over", not just "over".'],
    fig: { view: 'front', anchor: 'hip', frames: [
      { cap: 'Reach one arm up.', pose: P(STANDF, { armN: [176, 178] }) },
      { cap: 'Lean up and over.', pose: P(STANDF, { torso: 198, armN: [212, 222], armF: [12, 6], arrow: { at: 'handN', dir: 240, len: 14, off: [-4, 6] } }) }] } });

  stretch({ id: 'st-neck', name: 'Neck Side Stretch', primary: ['neck'], secondary: ['traps'], equip: 'body', sides: true,
    primer: 'Eases tension in the side of the neck and the top of the shoulder.',
    steps: ['Sit or stand tall with relaxed shoulders.', 'Tilt one ear toward your shoulder.', 'For a little more, rest your hand on your head and let its weight help. Do not pull.', 'Hold, then switch.'],
    tips: ['Keep the other shoulder down.'],
    fig: { view: 'front', anchor: 'hip', frames: [
      { cap: 'Sit or stand tall.', pose: STANDF },
      { cap: 'Tilt your ear to your shoulder.', pose: P(STANDF, { head: 25, armF: [150, -100] }) }] } });

  stretch({ id: 'st-upperback', name: 'Upper Back Stretch', primary: ['traps'], secondary: ['shoulders-rear', 'lats'], equip: 'body',
    primer: 'Stretches between the shoulder blades.',
    steps: ['Stand with soft knees and clasp your hands in front of you at chest height.', 'Push your hands forward and round your upper back.', 'Let your head drop gently.', 'Hold and breathe into your back.'],
    tips: ['Imagine hugging a big beach ball.'],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Hands clasped in front.', pose: P(STAND, { armN: [88, 96], armF: [90, 96] }) },
      { cap: 'Push forward, round your back.', pose: P(STAND, { torso: 172, curve: 0.8, head: 25, legN: [10, -5], legF: [10, -5], armN: [96, 92], armF: [98, 92], arrow: { at: 'handN', dir: 90, len: 12, off: [6, 0] } }) }] } });

  stretch({ id: 'st-wrist', name: 'Forearm and Wrist Stretch', primary: ['forearms'], secondary: [], equip: 'body', sides: true,
    primer: 'Stretches the inside of the forearm.',
    steps: ['Hold one arm straight out in front, palm up.', 'With the other hand, gently pull the fingers back and down.', 'Hold, then turn the palm down and press the back of the hand to stretch the other side.', 'Switch arms.'],
    tips: ['Keep it gentle; the wrist is small.'],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Arm out, palm up.', pose: P(STAND, { armN: [90, 90] }) },
      { cap: 'Pull the fingers back gently.', pose: P(STAND, { armN: [90, 90], armF: [80, 92], arrow: { at: 'handN', dir: 0, len: 10, off: [4, 4] } }) }] } });

  stretch({ id: 'st-shin', name: 'Kneeling Shin Stretch', primary: ['shins'], secondary: ['quads'], equip: 'body',
    primer: 'Stretches the front of the shins and ankles.',
    steps: ['Kneel with the tops of your feet flat on the floor.', 'Put your hands on the floor beside you.', 'Sit back slowly toward your heels.', 'Use your hands to control how much weight goes back. Hold.'],
    tips: ['Put a folded towel under your knees for comfort.'],
    fig: { anchor: 'kneeN', frames: [
      { cap: 'Kneel, tops of feet down.', pose: KNEEL },
      { cap: 'Sit back toward your heels.', pose: { torso: 175, legN: [76, -90, -92], legF: [76, -90, -92], armN: [5, 2], armF: [8, 2], ground: ['kneeN', 'toeN'], arrow: { at: 'hip', dir: 0, len: 10, off: [-12, 14] } } }] } });

  stretch({ id: 'st-itband', name: 'Standing Outer Hip Stretch', primary: ['it-band'], secondary: ['glutes', 'obliques'], equip: 'body', sides: true,
    primer: 'Stretches the outer hip and the side of the body.',
    steps: ['Stand tall and cross one leg behind the other.', 'Reach your arms overhead.', 'Push your hips out to the side of the back leg and lean your upper body the other way.', 'Hold, then switch.'],
    tips: ['Hold a wall for balance if needed.'],
    fig: { view: 'front', anchor: 'hip', frames: [
      { cap: 'Cross one leg behind.', pose: P(STANDF, { legN: [-10, -4], legF: [6, 0] }) },
      { cap: 'Hips out, lean the other way.', pose: P(STANDF, { torso: 196, legN: [-14, -6], legF: [12, 4], armN: [204, 214], armF: [160, 150], arrow: { at: 'hipN', dir: 90, len: 12, off: [10, 0] } }) }] } });

  stretch({ id: 'st-downdog', name: 'Downward Dog', primary: ['calves', 'hamstrings'], secondary: ['shoulders', 'lats'], equip: 'body',
    primer: 'Stretches the calves, the backs of the legs and the shoulders together.',
    steps: ['Start on hands and knees.', 'Tuck your toes and lift your hips up and back into an upside-down V.', 'Press your heels toward the floor; it is fine if they do not touch.', 'Bend your knees a little if your back rounds. Hold.'],
    tips: ['Spread your fingers and press the floor away.'],
    fig: { anchor: 'handN', frames: [
      { cap: 'Hands and knees.', pose: QUAD },
      { cap: 'Hips up and back.', pose: { torso: 45, legN: [-35, -35, 90], legF: [-35, -35, 90], armN: [48, 48], armF: [48, 48], head: 5, ground: ['toeN', 'handN'], arrow: { at: 'hip', dir: 220, len: 14, off: [-6, 12] } } }] } });

  // ---------- beginner moves with original panels ----------
  move({ id: 'mv-plank', name: 'Forearm Plank', primary: ['abs'], secondary: ['shoulders', 'glutes'], equip: 'body', load: 'time', reps: [15, 45],
    primer: 'Builds a strong, steady middle.',
    steps: ['Start on your forearms and knees, elbows under your shoulders.', 'Step your feet back so your body is a straight line from head to heels.', 'Squeeze your glutes and pull your belly button in. Breathe.', 'Hold, then rest on your knees.'],
    tips: ['Easier: keep your knees down.', 'Stop if your low back starts to sag.'],
    fig: { anchor: 'elbowN', frames: [
      { cap: 'Forearms and knees.', pose: { torso: 98, legN: [-44, -90, -100], legF: [-44, -90, -100], armN: [0, 90], armF: [0, 92], ground: ['kneeN', 'elbowN'] } },
      { cap: 'Legs back, body straight. Hold.', pose: { torso: 93, legN: [-75, -75, 0], legF: [-75, -75, 0], armN: [0, 90], armF: [0, 92], ground: ['toeN', 'elbowN'] } }] } });

  move({ id: 'mv-kneepushup', name: 'Knee Push-Up', primary: ['chest'], secondary: ['triceps', 'shoulders'], equip: 'body', load: 'reps', reps: [6, 15],
    primer: 'A push-up from the knees to build chest and arm strength.',
    steps: ['Start on your knees with your hands a little wider than your shoulders.', 'Walk your hands forward until your body is straight from head to knees.', 'Bend your elbows to lower your chest toward the floor.', 'Push back up. Keep your belly tight the whole time.'],
    tips: ['When 15 feel easy, try full push-ups.'],
    fig: { anchor: 'kneeN', frames: [
      { cap: 'Straight from head to knees.', pose: { torso: 130, legN: [-50, -90, -92], legF: [-50, -90, -92], armN: [0, 0], armF: [2, 0], ground: ['kneeN', 'handN'] } },
      { cap: 'Lower your chest.', pose: { torso: 105, legN: [-75, -90, -92], legF: [-75, -90, -92], armN: [-110, 0], armF: [-108, 2], ground: ['kneeN', 'handN'], arrow: { at: 'shoulder', dir: 0, len: 12, off: [0, 16] } } },
      { cap: 'Push back up.', pose: { torso: 130, legN: [-50, -90, -92], legF: [-50, -90, -92], armN: [0, 0], armF: [2, 0], ground: ['kneeN', 'handN'] } }] } });

  move({ id: 'mv-wallpushup', name: 'Wall Push-Up', primary: ['chest'], secondary: ['triceps', 'shoulders'], equip: 'body', load: 'reps', reps: [10, 20],
    primer: 'The gentlest push-up. A good place to start.',
    steps: ['Stand an arm\'s length from a wall with your hands on it at chest height.', 'Keep your body straight and bend your elbows to bring your chest toward the wall.', 'Push back to the start.', 'Step farther from the wall to make it harder.'],
    tips: [],
    fig: { anchor: 'handN', frames: [
      { cap: 'Hands on the wall.', pose: { torso: 164, legN: [-16, -16], legF: [-16, -16], armN: [100, 92], armF: [102, 92], ground: ['toeN', 'ankleN'], props: { wall: 'handN', wallGap: 3 } } },
      { cap: 'Chest toward the wall.', pose: { torso: 150, legN: [-30, -30, 75], legF: [-30, -30, 75], armN: [-60, 100], armF: [-58, 100], ground: ['toeN', 'ankleN'], props: { wall: 'handN', wallGap: 3 }, arrow: { at: 'shoulder', dir: 90, len: 12, off: [14, 0] } } }] } });

  move({ id: 'mv-squat', name: 'Bodyweight Squat', primary: ['quads', 'glutes'], secondary: ['hamstrings'], equip: 'body', load: 'reps', reps: [10, 20],
    primer: 'The basic squat. Builds the legs and glutes.',
    steps: ['Stand with your feet about shoulder-width apart.', 'Push your hips back and bend your knees as if sitting into a chair.', 'Keep your chest up and your knees in line with your toes.', 'Push through your whole foot to stand back up.'],
    tips: ['Squat to a chair and touch it lightly if you are unsure of depth.'],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Feet shoulder-width.', pose: STAND },
      { cap: 'Hips back, knees bend.', pose: { torso: 145, legN: [70, -25, 90], legF: [70, -25, 90], armN: [90, 90], armF: [92, 90], arrow: { at: 'hip', dir: -45, len: 12, off: [-12, 0] } } },
      { cap: 'Stand back up.', pose: STAND }] } });

  move({ id: 'mv-goblet', name: 'Goblet Squat with Dumbbell', primary: ['quads', 'glutes'], secondary: ['hamstrings', 'abs'], equip: 'dumbbell', load: 'weight', reps: [8, 12],
    primer: 'A squat holding one dumbbell at your chest. Easy to learn and kind to the back.',
    steps: ['Hold one dumbbell upright against your chest with both hands.', 'Stand with feet a little wider than your hips.', 'Sit down between your heels, elbows inside your knees, chest up.', 'Push through your whole foot to stand.'],
    tips: [],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Dumbbell at your chest.', pose: P(STAND, { armN: [20, 160], armF: [22, 160], props: { dumbbell: ['handN'] } }) },
      { cap: 'Sit down, chest up.', pose: { torso: 150, legN: [74, -28, 90], legF: [74, -28, 90], armN: [0, 135], armF: [2, 135], props: { dumbbell: ['handN'] }, arrow: { at: 'hip', dir: -40, len: 12, off: [-12, 0] } } }] } });

  move({ id: 'mv-hipthrust', name: 'Hip Thrust with Dumbbell', primary: ['glutes'], secondary: ['hamstrings', 'quads'], equip: 'dumbbell', load: 'weight', reps: [8, 15],
    primer: 'One of the best moves for the glutes.',
    steps: ['Sit on the floor with your upper back against a sturdy bench or couch. Hold a dumbbell on your hips.', 'Plant your feet flat, knees bent.', 'Drive through your heels to lift your hips until your body is flat from shoulders to knees.', 'Squeeze your glutes at the top, then lower slowly.'],
    tips: ['Tuck your chin a little and look forward, not at the ceiling.'],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Upper back on the bench.', pose: { torso: 243, legN: [110, 39, 90], legF: [110, 39, 90], armN: [70, 58], armF: [68, 58], ground: ['ankleN', 'toeN'], props: { box: { at: 'shoulder', h: 31.5, w: 40, side: 'left' }, dumbbell: ['handN'] } } },
      { cap: 'Drive your hips up. Squeeze.', pose: { torso: 270, legN: [90, 0, 90], legF: [90, 0, 90], armN: [96, 84], armF: [94, 84], ground: ['ankleN', 'toeN'], props: { box: { at: 'shoulder', h: 31.5, w: 40, side: 'left' }, dumbbell: ['handN'] }, arrow: { at: 'hip', dir: 180, len: 12, off: [0, 14] } } }] } });

  move({ id: 'mv-birddog', name: 'Bird Dog', primary: ['lower-back'], secondary: ['glutes', 'abs'], equip: 'body', load: 'reps', reps: [6, 12], sides: true,
    primer: 'Trains the back and middle to hold steady.',
    steps: ['Start on hands and knees.', 'Reach one arm forward and the opposite leg back until both are level with your body.', 'Keep your hips square and your back flat. Pause.', 'Return and switch sides.'],
    tips: ['Move slowly; balance is the point.'],
    fig: { anchor: 'kneeF', frames: [
      { cap: 'Hands and knees.', pose: P(QUAD, { ground: ['kneeF', 'handF'] }) },
      { cap: 'Opposite arm and leg out.', pose: P(QUAD, { armN: [172, 172], legN: [-98, -98, -10], ground: ['kneeF', 'handF'] }) }] } });

  move({ id: 'mv-deadbug', name: 'Dead Bug', primary: ['abs'], secondary: ['hip-flexors'], equip: 'body', load: 'reps', reps: [6, 12], zone: 'lower',
    primer: 'Strengthens the lower belly while keeping the back safe.',
    steps: ['Lie on your back with arms pointing to the ceiling and knees bent at 90 degrees over your hips.', 'Press your low back gently into the floor.', 'Slowly lower one arm overhead and the opposite leg toward the floor.', 'Return and switch sides. Stop before your back arches.'],
    tips: [],
    fig: { anchor: 'shoulder', frames: [
      { cap: 'Arms up, knees over hips.', pose: { torso: -90, armN: [180, 180], armF: [178, 178], legN: [180, 90, 180], legF: [180, 90, 180], ground: ['shoulder', 'hip'], props: { mat: [-85, 75] } } },
      { cap: 'Lower opposite arm and leg.', pose: { torso: -90, armN: [-84, -86], armF: [178, 178], legN: [180, 90, 180], legF: [96, 96, 180], ground: ['shoulder', 'hip'], props: { mat: [-85, 75] } } }] } });

  move({ id: 'mv-revcrunch', name: 'Reverse Crunch', primary: ['abs'], secondary: [], equip: 'body', load: 'reps', reps: [8, 15], zone: 'lower',
    primer: 'Works the lower belly by curling the hips up.',
    steps: ['Lie on your back, arms by your sides, knees bent above your hips.', 'Tighten your belly and curl your hips off the floor, bringing your knees toward your chest.', 'Lower slowly until your hips touch down.', 'Do not swing your legs.'],
    tips: [],
    fig: { anchor: 'shoulder', frames: [
      { cap: 'Knees over hips.', pose: { torso: -90, armN: [90, 90], armF: [90, 90], legN: [180, 90, 180], legF: [180, 90, 180], ground: ['shoulder', 'hip'], props: { mat: [-85, 75] } } },
      { cap: 'Curl your hips up.', pose: { torso: -78, armN: [88, 88], armF: [88, 88], legN: [212, 112, 200], legF: [212, 112, 200], ground: ['shoulder'], props: { mat: [-85, 75] }, arrow: { at: 'kneeN', dir: -60, len: 12, off: [0, 10] } } }] } });

  move({ id: 'mv-donkey', name: 'Donkey Kick', primary: ['glutes'], secondary: ['hamstrings'], equip: 'body', load: 'reps', reps: [10, 20], sides: true,
    primer: 'Works the glutes from hands and knees.',
    steps: ['Start on hands and knees.', 'Keeping the knee bent, lift one leg until the thigh is level with your back.', 'Squeeze the glute at the top. Do not arch your back.', 'Lower with control. Switch sides.'],
    tips: ['Add an ankle weight later to make it harder.'],
    fig: { anchor: 'kneeF', frames: [
      { cap: 'Hands and knees.', pose: P(QUAD, { ground: ['kneeF', 'handF'] }) },
      { cap: 'Lift one leg, knee bent.', pose: P(QUAD, { legN: [-102, 178, 268], ground: ['kneeF', 'handF'], arrow: { at: 'kneeN', dir: 180, len: 12, off: [0, 10] } }) }] } });

  move({ id: 'mv-wallsit', name: 'Wall Sit', primary: ['quads'], secondary: ['glutes'], equip: 'body', load: 'time', reps: [20, 60],
    primer: 'A still hold that builds the thighs.',
    steps: ['Stand with your back against a wall, feet about two small steps out.', 'Slide down until your knees are bent about 90 degrees, knees over ankles.', 'Keep your back flat on the wall and hold.', 'Slide up to finish.'],
    tips: ['Not as low at first is fine.'],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Back on the wall, feet out.', pose: { torso: 180, legN: [12, 12], legF: [12, 12], armN: [4, 0], armF: [-4, 0], props: { wall: 'shoulder', wallGap: -24 } } },
      { cap: 'Slide down and hold.', pose: { torso: 180, legN: [90, 0], legF: [90, 0], armN: [70, 92], armF: [72, 92], props: { wall: 'shoulder', wallGap: -24 }, arrow: { at: 'hip', dir: 0, len: 12, off: [-4, 14] } } }] } });

  move({ id: 'mv-abduction', name: 'Standing Side Leg Raise', primary: ['glutes'], secondary: ['it-band'], equip: 'body', load: 'reps', reps: [10, 20], sides: true,
    primer: 'Works the outer hip, which helps steady the knees.',
    steps: ['Stand tall, arms relaxed, holding a chair or wall for balance if needed.', 'Lift one leg out to the side, toes facing forward.', 'Do not lean your body to the other side.', 'Lower slowly. Switch sides.'],
    tips: ['Add a loop band above the knees to make it harder.'],
    fig: { view: 'front', anchor: 'ankleF', frames: [
      { cap: 'Stand tall.', pose: P(STANDF, { armN: [10, 4], armF: [10, 4], ground: ['ankleF'] }) },
      { cap: 'Lift one leg out to the side.', pose: P(STANDF, { armN: [10, 4], armF: [10, 4], legN: [32, 32], ground: ['ankleF'], arrow: { at: 'ankleN', dir: 120, len: 12, off: [8, 4] } }) }] } });

  move({ id: 'mv-row1', name: 'One-Arm Dumbbell Row', primary: ['lats'], secondary: ['biceps', 'shoulders-rear', 'traps'], equip: 'dumbbell', load: 'weight', reps: [8, 12], sides: true,
    primer: 'Builds the back and helps posture.',
    steps: ['Put one hand on a bench or sturdy chair, with your back flat and level.', 'Hold a dumbbell in the other hand, arm straight down.', 'Pull the dumbbell up toward your hip, elbow close to your side.', 'Lower slowly. Do all reps, then switch sides.'],
    tips: ['Think of pulling with your elbow, not your hand.'],
    fig: { anchor: 'ankleN', frames: [
      { cap: 'Hand on the bench, back flat.', pose: { torso: 100, legN: [-12, -12], legF: [24, -6], armN: [2, 0], armF: [0, 0], ground: ['ankleN', 'toeN'], props: { box: { at: 'handF', drop: 5, w: 40 }, dumbbell: ['handN'] } } },
      { cap: 'Pull the dumbbell to your hip.', pose: { torso: 100, legN: [-12, -12], legF: [24, -6], armN: [-128, 0], armF: [0, 0], ground: ['ankleN', 'toeN'], props: { box: { at: 'handF', drop: 5, w: 40 }, dumbbell: ['handN'] }, arrow: { at: 'elbowN', dir: 180, len: 12, off: [0, 8] } } }] } });

  window.EXTRA_EXERCISES = S;
})();
