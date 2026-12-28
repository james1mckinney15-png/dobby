// Muscle and tendon groups: plain descriptions written for this app (general fitness info, not medical advice).
// type: muscle | tendon | connective.  related: other groups whose exercises also work this area.
window.BODY_GROUPS = {
  'neck':         {name:'Neck', type:'muscle', desc:'Muscles that hold your head up and let you nod, tilt and turn it. They work hard all day when you sit at a desk or look down at a phone.'},
  'traps':        {name:'Traps (upper back and neck)', type:'muscle', desc:'A wide muscle from the base of your skull across your shoulders and down the middle of your back. It shrugs and pulls your shoulder blades together and back.'},
  'shoulders':    {name:'Front and side shoulders', type:'muscle', desc:'The front and side parts of the deltoid, the cap of your shoulder. They lift your arm forward and out to the side, for pressing and reaching overhead.'},
  'shoulders-rear':{name:'Rear shoulders', type:'muscle', desc:'The back part of the deltoid. It pulls your arm back and helps hold your shoulders in a good position, which balances out all the pushing and reaching we do.'},
  'rotator-cuff': {name:'Rotator cuff', type:'tendon', related:['shoulders-rear','shoulders'], desc:'Four small muscles and their tendons that wrap around the shoulder joint and keep the ball of the arm centered in its socket. They steady the shoulder whenever you lift or reach. Light weights and slow control suit them best.'},
  'chest':        {name:'Chest', type:'muscle', desc:'The pectoral muscles. They push your arms forward and bring them across your body, as in a push-up, a chest press or hugging.'},
  'biceps':       {name:'Biceps', type:'muscle', desc:'The muscle on the front of your upper arm. It bends your elbow and turns your palm up, used for lifting and carrying.'},
  'triceps':      {name:'Triceps', type:'muscle', desc:'The muscle on the back of your upper arm. It straightens your elbow, used for pushing things away and pushing yourself up.'},
  'forearms':     {name:'Forearms', type:'muscle', desc:'Muscles between your elbow and wrist. They control your grip and wrist, so they work in almost every lift and in carrying bags.'},
  'abs':          {name:'Abs (stomach)', type:'muscle', desc:'The rectus abdominis, the long muscle down the front of your stomach. It curls your ribs toward your hips and keeps your middle firm when you lift. "Upper" and "lower" abs are one muscle; crunch-type moves stress the top more and leg-raise moves the bottom more.'},
  'obliques':     {name:'Obliques (sides)', type:'muscle', desc:'Muscles along the sides of your waist. They twist and bend your body sideways and help keep your middle steady.'},
  'lats':         {name:'Lats and upper back', type:'muscle', desc:'The large muscles across the middle and sides of your back. They pull your arms down and back, as in a row or a pull-down, and help your posture.'},
  'lower-back':   {name:'Lower back', type:'muscle', desc:'The muscles running along both sides of your spine low in your back. They hold you upright and straighten you up after bending.'},
  'glutes':       {name:'Glutes and outer hip', type:'muscle', desc:'The muscles of your buttocks and the side of your hip. They straighten the hip, move the leg out to the side and keep your pelvis level when you walk, climb stairs or squat.'},
  'hip-flexors':  {name:'Hip flexors', type:'muscle', desc:'Muscles at the front of your hip that lift your knee toward your chest. They often feel tight after a lot of sitting.'},
  'adductors':    {name:'Inner thigh', type:'muscle', desc:'The adductor muscles on the inside of your thigh. They pull your legs together and help steady your hips and knees.'},
  'quads':        {name:'Quads (front of thigh)', type:'muscle', desc:'Four muscles on the front of your thigh. They straighten your knee, for standing up, squatting and climbing stairs.'},
  'patellar':     {name:'Kneecap tendon', type:'tendon', related:['quads'], desc:'The patellar tendon runs from your kneecap to your shin bone. It carries the pull of your quads to straighten the knee. Strong quads and smooth, controlled movement are good for it.'},
  'it-band':      {name:'IT band', type:'connective', related:['glutes'], desc:'A long, tough band of tissue down the outside of your thigh from hip to knee. It helps steady the knee. It does not stretch much itself, so stretches for it mostly loosen the hip and outer thigh muscles around it.'},
  'hamstrings':   {name:'Hamstrings (back of thigh)', type:'muscle', desc:'Three muscles on the back of your thigh. They bend your knee and help straighten your hip, used for walking, running and bending over.'},
  'calves':       {name:'Calves', type:'muscle', desc:'The muscles on the back of your lower leg. They point your foot and push you up onto your toes for walking, running and jumping.'},
  'achilles':     {name:'Achilles tendon', type:'tendon', related:['calves'], desc:'The strong tendon at the back of your ankle that joins your calf muscles to your heel. It takes a lot of force every step. Calf raises done slowly, and calf stretches, both help it.'},
  'shins':        {name:'Shins', type:'muscle', related:['calves'], desc:'The muscle on the front of your lower leg (tibialis anterior). It lifts your toes and helps you land softly when you walk.'}
};
// Quick select areas: groups that make up each general area.
window.QUICK_AREAS = [
  {id:'upper-abs', name:'Upper abs', groups:['abs'], zone:'upper'},
  {id:'lower-abs', name:'Lower abs', groups:['abs','hip-flexors'], zone:'lower'},
  {id:'sides',     name:'Sides', groups:['obliques']},
  {id:'chest',     name:'Chest', groups:['chest']},
  {id:'back',      name:'Back', groups:['lats','traps','lower-back']},
  {id:'shoulders', name:'Shoulders and neck', groups:['shoulders','shoulders-rear','rotator-cuff','neck']},
  {id:'arms',      name:'Arms', groups:['biceps','triceps','forearms']},
  {id:'hips',      name:'Hips and glutes', groups:['glutes','hip-flexors','adductors','it-band']},
  {id:'legs',      name:'Legs', groups:['quads','hamstrings','calves','shins','patellar','achilles']}
];
