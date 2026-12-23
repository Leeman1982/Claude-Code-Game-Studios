// PROTOTYPE - NOT FOR PRODUCTION
// The active cast: 50 wrestlers (5 per territory) and 12 managers who have hand-finished sprite
// sheets in assets/sprites/. gimmicks.js still holds everybody else; to bring a wrestler back,
// add his id here and run art/build.py for him.
'use strict';
window.CAST = ['hammerstone', 'bigmuddy', 'mamagrizzly', 'gatorgaston', 'crawdad', 'halvorsen', 'kodiak', 'kuroikage', 'pollyplastic', 'cheesecurd',
  'velvetvic', 'manhattanmauler', 'lumpylou', 'bumpybob', 'bagelbarry', 'hellcat', 'outlaworville', 'fantasma', 'tinytex', 'jolenetucker',
  'lancelot', 'theogre', 'barrelbryant', 'boardwalk', 'chipdobbs', 'jukebox', 'maddenmaurice', 'chromecooley', 'mamamarlene', 'bluesbobby',
  'capnliberty', 'oldglory', 'moneybags', 'dixiedee', 'kudzukyle', 'colossus', 'brimstone', 'lightninglamar', 'ritacalloway', 'tidewatertroy',
  'bigrig', 'hardhat', 'missourimauler', 'wallywolfe', 'wheatfieldwade', 'tahoetommy', 'highwayhal', 'daigoro', 'axel', 'driftwooddylan'].map(s => 'w_' + s);
window.CAST_MANAGERS = ['colonelcash', 'commissarpetrov', 'gentlegus', 'flashfreddie', 'ladylavinia', 'bigdaddybarlow', 'dollyduncan', 'fixerfrank', 'generalgrimes', 'whisperingwalt', 'saltyseymour', 'lordluther'].map(s => 'm_' + s);
if (window.ROSTER) {
  window.ROSTER_ALL = ROSTER; window.MANAGERS_ALL = MANAGERS;
  window.ROSTER = CAST.map(id => ROSTER_ALL.find(r => r.id === id));
  window.MANAGERS = CAST_MANAGERS.map(id => MANAGERS_ALL.find(m => m.id === id));
  window.TAGTEAMS = TAGTEAMS.filter(t => t.members.every(id => CAST.includes(id)));
  // costume fixes: gear that matched the skin tone read as bare skin in pixel form
  const DRESS = { w_daigoro: { pattern: null }, w_boardwalk: { gearColor: '#20a0c0', gearColor2: '#ff8030' }, w_cheesecurd: { gearColor: '#f0d020', gearColor2: '#c02020' }, w_bigrig: { gearColor: '#c02020', gearColor2: '#f0c020' }, w_wallywolfe: { gearColor: '#7030b0', gearColor2: '#f0c020' } };
  ROSTER.forEach(r => { Object.assign(r.look, DRESS[r.id]); r.look.sheet = r.id; if (r.manager && !CAST_MANAGERS.includes(r.manager)) r.manager = null; });
  MANAGERS.forEach(m => { m.look.sheet = m.id; });
}
