DEADSHIRE    /    THE LONG ROAD HOME
West Mercia    •    31 October 1993    •    Version 0.4
Single player    •    Graphic violence, flashing lights and loud sounds

PLAY OFFLINE

Extract the ZIP and open Deadshire.html in Chrome or Edge on your PC. You can
also play the HTML file on its own. It needs WebGL 2 and hardware acceleration.
No installer, server, online account or separate soundtrack is required.

Press Enter to begin and Enter again to put the answerphone down. Click in the
game to capture the mouse. If capture is blocked, hold and drag to look around.
F11 switches full screen. Press P to save and pause. Choose Picture to switch
between 486p with cast shadows and a lighter 300p mode. The Sound levels menu
controls music, weather, footsteps, the dead and effects independently.

GET HOME

Your wife Kate and your children Tom and Ellie are at Woodbine Cottage. Follow
the gold marker or take the road for about 2.85 km. The first car is ahead on
your left, facing south. Walk to the side of it and press E. Go south through
Blackthorn and past Greenacre Dairy. Slow down before the Waterworks junction.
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
Keeping the old file path matters. A renamed download or a different folder
may get separate storage. Private browsing, clearing data or blocked browser
storage can erase progress. The game saves on pause, periodically and at key
events. During the siege, loading restarts wave one with your starting stock.
Wandering enemies, temporary effects and timed job encounters reset on reload.

SCOPE AND SOURCE

The map is about 3.46 km per side. The 455 buildings include 26 named radio
sites and Woodbine. Buildings use repeated furnished ground-floor layouts.
Upper storeys are scenery. Small props can be walked through. Cars use arcade
handling. There is no civilian traffic. Within about 40 m of you the dead
route round buildings, walls and parked cars to reach you, so a building
is no longer a safe wall to hide behind. Further out they head straight
for you and can still snag. The family and most survivors stay at their sites.
The radio messages are text with sound cues. Keyboard and mouse are recommended.
Touch controls are experimental.

The optional Deadshire_Audio.mp3 is a listening sample. The game synthesises
its own score and effects. The source is in the project repository: src holds
the editable JavaScript and the HTML template. To rebuild, install a recent
Node.js LTS, open a terminal in the repository root, run npm ci and then
npm run build. The build writes release/Deadshire.html. It embeds Three.js,
the fonts and their licence notices. npm test runs the automated checks
(they need Playwright with Chromium installed).

WHAT CHANGED IN 0.4

The dead find their way round obstacles. Version 0.3 sent each one straight
at you and, when it hit a wall, sidestepped in a random direction. In a test
of 60 chases at equal pace where a building blocked the straight line, 30
reached the player within 45 seconds in 0.3 and 57 in 0.4; the other 3 were
still on their way. Expect more of them at the door when you rest, and fewer
stuck behind the house next door.
