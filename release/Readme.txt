DEADSHIRE    /    THE LONG ROAD HOME
West Mercia    •    31 October 1993    •    Version 0.7
Single player    •    Graphic violence, flashing lights and loud sounds

PLAY OFFLINE

Extract the ZIP and open Deadshire.html in Chrome or Edge on your PC. You can
also play the HTML file on its own. It needs WebGL 2 and hardware acceleration.
No installer, server, online account or separate soundtrack is required.

Press Enter to begin and Enter again to put the car phone down. Click in the
game to capture the mouse. If capture is blocked, hold and drag to look around.
F11 switches full screen. Press P to save and pause. Choose Picture to cycle
between Enhanced 360p (the default: sharper, with soft shadowing in corners
and under bodies, a glow round lights and a vignette), the original PS1 240p
with cast shadows, and a lighter 200p mode. Your choice is remembered. The Sound levels menu
controls music, weather, footsteps, the dead and effects independently.

GET HOME

You hit one of the dead on the B-road a kilometre north of Blackthorn and the
car went into the verge. You climb out hurt. Your wife Kate and your children
Tom and Ellie are at Woodbine Cottage, about 4.1 km away by road. Follow the
gold marker or walk south. The road is quiet at first. The dead get thicker
the closer you get to town, and Blackthorn is as crowded as ever. The wreck
and the cars near it will not start. Inside Blackthorn the parked cars do:
several stand in the side streets just inside the north edge, and one waits
on the main road at the centre, facing south. Walk to the side of one and
press E. Go south through Blackthorn and past Greenacre Dairy. Slow down before the Waterworks junction.
Turn left to head east along Barrow Road. Stay left past the parked cars.
Drive past RAF Barrow. The cottage is on your right. Brake, get out and go in.

The centre of the HUD gives road directions. The gold diamond shows the
straight-line distance. Press M for the map. North is up. You can switch
between town and county views and click to place a pin.

Press J to pick any available radio job or free roam. G tracks home again.
There are 24 optional jobs and a final broadcast. You can do them before
or after the family story. You can drive or walk off the main route at will.
Look for ALIVE signs to meet 16 locals with supplies to spare. A few radio
jobs also involve escorting a passenger. They follow you and join you in a car.
For freight jobs park within 11 m of the entrance. Use the radio inside,
then take that same vehicle to the destination. Stay inside during broadcasts.

SURVIVE THE NIGHT

Green SALVAGE cases contain boards, food and sometimes first aid. Search with E.
Each case can be searched once. Talk to locals with E for their one-time gifts.
Eat with T to restore energy and a little health. Low energy slows recovery.
Hold Shift to run. Running and repeated swings use stamina.

Most buildings have a staircase to a first floor: a bedroom, a children's
room, a bathroom, a box room or a study. About one in three has first aid or
a tonic on the landing. The dead follow you up, so
the first floor is not a hiding place. Boarding is done from the ground floor.

Every building has a ground-floor entrance. Stand just inside the front door
or by either front window. Press B to add a board and V to take one down.
Each opening takes up to three. Watch the bars for damage. Only undamaged
boards can be reclaimed. The dead can smash windows and force their way in.
Remove all boards on the front door to walk back out.

Cover all three openings of a regular house or shop and clear the room.
Return to its centre and press E to spend a tin, rest for four hours and set
your return point. Marked shelters also have a rest box for a six-hour rest.

At Woodbine, speak to Kate. Cover the door and both windows from inside,
then speak to her again when ready. Keep the dead out of the back room for
three waves. Listen for breaking boards. Repair or fight at the openings.
Watch both your own health and the family meter. You get more supplies between
waves. Meeting locals before the siege earns you extra timber. If you fail,
retry from the start of the night. The county remains open after the ending.

CONTROLS

W A S D             Move or drive
Mouse               Look around on foot
Arrow keys          Forward, reverse and turn
Shift               Sprint
Left click / Space  Attack on foot. Hold for repeated swings.
1   Cricket bat     2   Crowbar     3   Machete
4   Fire axe        5   Sledgehammer
6                   Shotgun when found and loaded
Q                   Cycle available weapons
E                   Talk, use, search, rest, enter or leave a car
B / V               Board / remove from inside
H / T               First aid / eat
F                   Torch
Space in car        Brake
C in car            Toggle rear view
R in car            Realign a stopped vehicle
M / J / G           Map / radio jobs / track home
P or Escape         Pause and save

SAVING AND UPDATING

There is one local save slot. Use the same browser, profile and file location
to continue. A 0.2 save in the same slot loads with the family story active.
A 0.3 or 0.4 save loads where you left off, skipping the crash, with the county
at full numbers and the new outer map open.
Keeping the old file path matters. A renamed download or a different folder
may get separate storage. Private browsing, clearing data or blocked browser
storage can erase progress. The game saves on pause, periodically and at key
events. During the siege, loading restarts wave one with your starting stock.
Wandering enemies, temporary effects and timed job encounters reset on reload.

SCOPE AND SOURCE

The map is about 4.74 km per side. The 494 buildings include the named radio
sites, four outlying hamlets and Woodbine. Buildings use repeated furnished
layouts. First floors use five layouts that repeat across the county. The church, the
mill, Woodbine and low buildings have no upstairs. Small props can be walked
through. Cars use arcade
handling. There is no civilian traffic. Within about 40 m of you the dead
route round buildings, walls and parked cars to reach you, so a building
is no longer a safe wall to hide behind. Further out they head straight
for you and can still snag. The family and most survivors stay at their sites.
The radio messages are text with sound cues. Keyboard and mouse are recommended.
Touch controls are experimental.

The optional Deadshire_Audio.mp3 is a listening sample. The score and most
effects are synthesised; recorded effects from SoundBible and Pixabay are built in for
the dead's voices, weapons, weather, doors, fires and more (credits in
assets/audio/sfx/CREDITS.md in the repository). If your browser cannot play
them, the synthesised versions are used instead. The source is in the project repository: src holds
the editable JavaScript and the HTML template. To rebuild, install a recent
Node.js LTS, open a terminal in the repository root, run npm ci and then
npm run build. The build writes release/Deadshire.html. It embeds Three.js,
the fonts and their licence notices. npm test runs the automated checks
(they need Playwright with Chromium installed).

WHAT CHANGED IN 0.7

A sharper, slightly more realistic picture and better animation, keeping the
PS1 look. The new Enhanced picture draws at 360p instead of 240p and shades
the places light does not reach: room corners, under furniture, where the
dead stand on the road. Street lamps and lit windows glow faintly in the fog.

The dead no longer tip over stiff as planks. Their knees give, they sag, and
they fall the way the blow drove them, backwards if you hit them from the
front and face down from behind, arms thrown up, landing with a small bounce.

Blood is a spray of fine drops thrown away from the blow, streaking as it
flies and spotting the ground where it lands, instead of red cubes. The pool
under a body spreads over several seconds, and blood darkens as it dries.

Your weapon has weight: it trails behind when you turn and swings back, the
heavy tools more than the light ones, bobs with your stride, and droops as you
tire, with your breathing quickening.

WHAT CHANGED IN 0.6.2

Your footsteps are recorded now: boards in houses and the pub, hard heels on
roads and shop tiles, soft steps on grass and through the woods, and a
quicker running step on hard ground. Each step picks one of several real
footfalls and never the same one twice in a row. The dead's shuffling is
still synthesised, so you can tell their feet from yours.

WHAT CHANGED IN 0.6.1

Melee sounds properly now. The bat lands with deep thuds, the crowbar with a
hard punch, the machete and the axe cut, and the sledgehammer comes down with
a heavy thud. A wet slap of flesh sits under every blow, and the old
synthesised whack is gone wherever the recordings can play. Taking a head
off tears, and the body hits the ground a moment later, from whichever side
it fell. Outdoors, the uneasy music bed is a new horror atmosphere; indoors
it is still the old one, and the two cross-fade at the door.

WHAT CHANGED IN 0.6

Recorded sound. The dead groan and moan with real voices, and a low crowd
murmur swells the more of them there are around you. The shotgun, melee hits,
bites, breaking boards and smashed windows, keys in the ignition, eating,
the torch, menu buttons and dying all have recorded sounds. Rain, thunder,
crickets on dry country nights, light rain with crickets, fires crackling in
hearths, and front doors creaking as you pass through. A slow, uneasy music
bed sits under the score, louder at night, indoors and when you are hurt.
Now and then a car passes somewhere out in the fog. During the siege the
siren at RAF Barrow sounds as each wave comes. All of it follows the Sound
levels menu.

WHAT CHANGED IN 0.5.1

First floors have five layouts instead of one: bedroom, children's room,
bathroom, box room and study. Upstairs floors no longer flicker where the
floorboards met the building's structure, and the boards run on without a
visible join.

WHAT CHANGED IN 0.5

The picture looks like a 1990s console game: 240-line resolution, wobbling
vertices, warping textures, 15-bit colour with dithering and close fog. A new
opening starts you at a car crash a kilometre north of town, with few dead on
the road and more as you near Blackthorn. The map is wider, with four hamlets
past the old edge: Hollin End to the north, Kestrel Green to the east,
Fenwick to the south and Salter's Cross to the west. You can go upstairs in
most buildings.

WHAT CHANGED IN 0.4

The dead find their way round obstacles. Version 0.3 sent each one straight
at you and, when it hit a wall, sidestepped in a random direction. In a test
of 60 chases at equal pace where a building blocked the straight line, 30
reached the player within 45 seconds in 0.3 and 57 in 0.4; the other 3 were
still on their way. Expect more of them at the door when you rest, and fewer
stuck behind the house next door.
