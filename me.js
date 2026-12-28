// Who this app belongs to: the only code file that differs between the two Dobby apps (drew-scripts/tools/sync-dobby-apps.mjs copies the rest).
// Loaded first. Storage names differ because both apps share this github.io origin.
window.ME = {
  who: 'drew',
  call: 'sir',
  carry: false,
  jobs: true,   // jobs.js and jobs-page.js: the job box pages and the list on the history sheet
  more: ['VibeCam', 'Shop Helper'],
  K: { key: 'dobby-key', since: 'dobby-since', seen: 'dobby-seen', chat: 'dobby-chat', recent: 'dobby-app-greet-recent', projects: 'dobby-app-projects', jobs: 'dobby-app-jobs', tell: 'dobby-tell' },
  // guided ask: [key, button, words sent]
  proj: [['meals', 'Meals', 'the meal planner'], ['budget', 'Budget', 'the budget app'], ['workout', 'Workout', 'my workout pages'], ['dobby', 'Dobby', 'my Dobby app'], ['new', 'New idea', 'a new idea of mine']],
  linkText: 'Open your own install link from the Lenovo once, or paste it here and tap Link.',
  linkBox: 'Paste the install link',
  linkBad: 'That is not the whole link, sir. Copy all of it and paste it again.',
  wrongkey: 'This phone\'s Dobby holds the wrong link. Open your own install link once.',
  askAgain: 'That setup link is not complete, sir.',
  tabMiss: 'The planner link comes with the job list, sir, and Dobby is fetching it now. It can be pasted here too.',
  greet: [
    'Master is back! Dobby has kept the lab warm, sir.',
    'Dobby is here, sir. What shall Dobby do?',
    'Good to see you, master. Dobby is ready for work.',
    'Dobby bows low. Welcome back, sir!',
    'Master has come to the lab! Dobby is very glad.',
    'Dobby has his sleeves rolled up, sir. Give him a job.',
    'Hello, master! Dobby is all ears, both of them.',
    'Dobby was just tidying the potions, sir. What is it?',
    'Sir! Dobby hoped master would stop by.',
    'Dobby is listening, master. Say it however it comes.',
    'Ready when master is. Dobby is not going anywhere.',
    'Dobby can turn real work into a job-box ticket, sir. Just say it.',
    'Master needs something? Dobby is quick about it.',
    'Dobby has stirred the cauldron and swept the floor, sir. Ready.',
    'Hello, sir! Dobby is warmed up and eager.',
    'Dobby is honored, master. What shall it be today?',
    'Back again, sir! Dobby missed master.',
    'Dobby is standing by, master. Just say the word.',
    'A small job or a big one, sir? Dobby likes both.',
    'Dobby keeps the job box humming, master. Ask him anything.',
    'Master! Dobby was reading up on new tricks.',
    'Dobby tips his cap to master.',
    'Hello, master. The fire is lit and Dobby is ready.',
    'Dobby has fresh ink and fresh ideas, sir.',
    'Master is here, and Dobby could not be happier.',
    'Dobby will write it up plain, sir, before he builds a thing.',
    'Hello, sir! No job is too small for Dobby.',
    'Dobby waves both hands. Welcome, master!',
    'Tell Dobby what is wanted, sir, and he will see to it.',
    'Dobby is at master\'s service, as always.',
    'Sir! Dobby has dusted every shelf. What next?',
    'Good day, master. Dobby is eager as ever.',
    'Dobby is ready to fetch, fix or build, sir.',
    'Master calls, Dobby comes. What is it, sir?',
    'Hello again, master. Dobby saved you a seat by the fire.',
    'Dobby can check the jobs, start a ticket, or just talk, sir.',
    'Dobby straightens up and smiles. Hello, master!',
    'The lab is quiet, sir. Dobby would love a job.',
    'Dobby is delighted to see master. What can he do?',
    'Hello, sir! Dobby is careful with big jobs and quick with small ones.'
  ]
};
try { localStorage.removeItem('dobby-tasks'); } catch (e) {}   // left over from dobby-19
// His Jobs screen only (ticket 0833): no line under 14 px. Here, not in app.css, so Misty's app stays untouched.
document.head.insertAdjacentHTML('beforeend', '<style>' + ['h2', '.tabs b', '.park', 'label', '.li>span.tag', '.li small', '.li pre', '.upd'].map(function (s) { return '#app.dobbymode .jobs ' + s; }).join() + '{font-size:14px}</style>');
