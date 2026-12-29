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
document.head.insertAdjacentHTML('beforeend', '<style>' + ['h2', '.tabs b', '.park', 'label', '.li>span.tag', '.li small', '.li pre', '.jc pre', '.foc', '.upd'].map(function (s) { return '#app.dobbymode .jobs ' + s; }).join() + '{font-size:14px}</style>');
// His dark castle look (drew.css) and Back button and wheel (drew.js): Drew's own files, never synced to Misty's app.
document.documentElement.classList.add('drew');
document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="drew.css">');
[].forEach.call(document.querySelectorAll('meta[name=theme-color],meta[name=color-scheme]'), function (m) { m.content = m.name === 'theme-color' ? '#15121f' : 'dark'; });
// His elf: the handyman head and ears (tools/elf-handyman-v4.svg), wherever the green elf used to show.
ME.icon = '<svg viewBox="0 26 160 66" width="1.7em" height="0.7em" aria-hidden="true" shape-rendering="crispEdges" style="vertical-align:middle"><rect x="48" y="26" width="64" height="12" fill="#e8b896"/><rect x="44" y="36" width="72" height="56" fill="#e8b896"/><rect x="56" y="30" width="14" height="4" fill="#f4cdb0"/><polygon points="44,46 0,30 12,58 44,66" fill="#e8b896"/><polygon points="116,46 160,30 148,58 116,66" fill="#e8b896"/><polygon points="40,48 14,40 20,54 40,58" fill="#d49a7c"/><polygon points="120,48 146,40 140,54 120,58" fill="#d49a7c"/><rect x="58" y="50" width="16" height="14" fill="#ffffff"/><rect x="86" y="50" width="16" height="14" fill="#ffffff"/><rect x="64" y="54" width="8" height="10" fill="#3a2a5a"/><rect x="92" y="54" width="8" height="10" fill="#3a2a5a"/><rect x="56" y="46" width="20" height="4" fill="#b88866"/><rect x="84" y="46" width="20" height="4" fill="#b88866"/><rect x="76" y="66" width="8" height="8" fill="#d49a7c"/><rect x="68" y="80" width="24" height="4" fill="#8a5a46"/></svg>';
