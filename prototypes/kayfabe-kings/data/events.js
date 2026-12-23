// PROTOTYPE - NOT FOR PRODUCTION
/*
 * Kayfabe Kings -- EVENTS (random events). Fictional. Effect keys are ONLY those in CONTRACT.md:
 * cash, rep, scandal, heat, pop, morale, loyalty, stat, injure, miss, fire, quit, turn, fans, locker, chance/then/else, flag, log.
 * when.tier = [min,max] of the promotion's current top venue tier. when.need = list of requirements.
 * v2 appended events also use legal, mob, vice, loan, die, retire, jail, chain, npc, money, push (see CONTRACT2.md).
 * Optional extensions (safe to ignore): when.years:[from,to] and when.reqFlag:'name'.
 * Placeholders: {w} {w2} {promo} {region} {town} {rival} {owner} {year}.
 */
window.EVENTS = [

  // ===================== ROAD =====================
  { id: 'dui', title: 'Busted on the Interstate', weight: 3,
    when: { minDay: 0, tier: [0, 5], need: ['vice:drink'] },
    text: 'State troopers pulled {w} over doing 95 outside {town} with a cooler full of "iced tea" that was not tea. The trooper recognized the face from TV and is very much looking forward to arresting a heel.',
    choices: [
      { label: 'Bail him out ($800)', fx: [{ cash: -800 }, { morale: 'w', amt: 5 }, { loyalty: 'w', amt: 10 }] },
      { label: 'Let him rot', fx: [{ miss: 'w', days: 7 }, { morale: 'w', amt: -15 }, { scandal: 5 }] },
      { label: 'Spin it as an angle', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 15 }], else: [{ scandal: 10 }, { rep: -5 }] }] }
    ] },

  { id: 'station_wagon_wreck', title: 'Four Boys and a Telephone Pole', weight: 3,
    when: { minDay: 10, tier: [0, 3], need: ['wrestler'] },
    text: 'The wagon rolled twice on a wet county road at 3 a.m. coming home from {town}. {w} was driving and is fine; the passengers are scattered across a ditch and a very surprised cow.',
    choices: [
      { label: 'Pay the hospital ($400)', fx: [{ cash: -400 }, { injure: 'w', days: 5 }, { loyalty: 'w', amt: 12 }, { locker: 3 }] },
      { label: 'Stitch them up yourself', fx: [{ chance: 0.5, then: [{ injure: 'w', days: 14 }, { morale: 'w', amt: -10 }], else: [{ injure: 'w', days: 4 }, { loyalty: 'w', amt: 5 }] }] },
      { label: 'Tell them to hitchhike to the next date', fx: [{ miss: 'w', days: 5 }, { loyalty: 'w', amt: -15 }, { locker: -8 }] }
    ] },

  { id: 'speed_trap_convoy', title: 'Smokey Wants Autographs', weight: 3,
    when: { minDay: 0, tier: [0, 2], need: ['two'] },
    text: 'A deputy in {town} pulls over the two-car convoy and holds the line up for twenty minutes. Turns out his wife\'s sister loves {w2} and he has opinions about {w}.',
    choices: [
      { label: 'Pay the ticket ($120)', fx: [{ cash: -120 }] },
      { label: 'Give him ringside tickets', fx: [{ cash: -20 }, { rep: 1 }, { fans: 20 }] },
      { label: 'Let {w} talk his way out', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 6 }], else: [{ cash: -250 }, { scandal: 3 }] }] }
    ] },

  { id: 'motel_trashing', title: 'The Western Motor Court Sends a Bill', weight: 3,
    when: { minDay: 20, tier: [1, 4], need: ['wrestler', 'vice:party'] },
    text: 'The manager of the Western Motor Court in {town} calls with a list: one wall, two chairs, the pool, a mounted fish, and a Pontiac in the lobby. {w} remembers only that "the guys were in a good mood".',
    choices: [
      { label: 'Pay in full ($600)', fx: [{ cash: -600 }, { loyalty: 'w', amt: 8 }] },
      { label: 'Make {w} pay it from his envelope', fx: [{ morale: 'w', amt: -12 }, { loyalty: 'w', amt: -10 }, { locker: -4 }] },
      { label: 'Offer free tickets and a ringside seat to the owner', fx: [{ cash: -200 }, { rep: 2 }, { fans: 30 }] },
      { label: 'Skip town at dawn', fx: [{ scandal: 12 }, { rep: -4 }] }
    ] },

  { id: 'overnight_drive', title: '600 Miles Before Noon', weight: 4,
    when: { minDay: 30, tier: [2, 5], need: ['wrestler'] },
    text: 'The cards are in {town} tonight and {region} tomorrow at noon, with nine hours of two-lane blacktop between them. Everyone is hung over and nobody has slept.',
    choices: [
      { label: 'Push through. Coffee, cigarettes, glory', fx: [{ chance: 0.35, then: [{ injure: 'w', days: 6 }, { cash: -300 }], else: [{ locker: -3 }] }] },
      { label: 'Book rooms ($240)', fx: [{ cash: -240 }, { locker: 5 }] },
      { label: 'Cancel the noon show', fx: [{ rep: -6 }, { fans: -60 }, { cash: -150 }] }
    ] },

  { id: 'ring_truck_breakdown', title: 'The Ring Truck Dies', weight: 3,
    when: { minDay: 20, tier: [1, 5], need: [] },
    text: 'The ring truck blows a head gasket forty miles from {town} with six hundred paying customers waiting. The driver offers three solutions and none of them involve a mechanic.',
    choices: [
      { label: 'Rent a flatbed ($350)', fx: [{ cash: -350 }] },
      { label: 'Borrow a farmer\'s trailer, ring crooked', fx: [{ cash: -80 }, { rep: -2 }, { chance: 0.3, then: [{ injure: 'w', days: 3 }], else: [] }] },
      { label: 'Cancel the show, refund the house', fx: [{ cash: -500 }, { rep: -8 }, { fans: -80 }] },
      { label: 'Work the show without the ring (a parking-lot brawl)', fx: [{ chance: 0.6, then: [{ heat: 'w', amt: 10 }, { rep: 3 }], else: [{ scandal: 8 }, { rep: -5 }] }] }
    ] },

  { id: 'blizzard', title: 'Blizzard on the Interstate', weight: 2,
    when: { minDay: 0, tier: [0, 4], need: [] },
    text: 'A winter storm closes the highway between {town} and the next date. The boys are stuck in a truck-stop diner arguing over who gets the last pecan pie.',
    choices: [
      { label: 'Put them up at a motel ($300)', fx: [{ cash: -300 }, { locker: 6 }] },
      { label: 'Run the show in the diner parking lot', fx: [{ chance: 0.5, then: [{ rep: 6 }, { fans: 50 }], else: [{ injure: 'w', days: 5 }, { rep: -3 }] }] },
      { label: 'Eat the loss and sleep in the cars', fx: [{ cash: -100 }, { locker: -6 }] }
    ] },

  { id: 'deer_in_road', title: 'Deer vs. Station Wagon', weight: 2,
    when: { minDay: 0, tier: [0, 3], need: ['wrestler'] },
    text: 'A buck the size of a small ring hits the grille outside {town}. {w} climbs out, looks at the deer, looks at the car, and says only: "That is a heel move."',
    choices: [
      { label: 'Fix the car ($350)', fx: [{ cash: -350 }, { morale: 'w', amt: 3 }] },
      { label: 'Haul the deer to the next show as a gimmick', fx: [{ chance: 0.5, then: [{ pop: 'w', amt: 6 }, { fans: 20 }], else: [{ scandal: 5 }, { rep: -2 }] }] },
      { label: 'Charge the repair to the boys\' pool', fx: [{ locker: -5 }] }
    ] },

  { id: 'plane_charter', title: 'The Cheap Charter', weight: 2,
    when: { minDay: 90, tier: [3, 5], need: ['wrestler'] },
    text: 'To make two arena dates in two days, a pilot with a "cousin\'s Cessna" promises to fly the stars. He also promises he has "mostly" slept.',
    choices: [
      { label: 'Take a proper airline ($1,400)', fx: [{ cash: -1400 }, { locker: 6 }] },
      { label: 'Fly the Cessna', fx: [{ chance: 0.15, then: [{ injure: 'w', days: 28 }, { scandal: 10 }, { rep: -6 }], else: [{ cash: 300 }, { pop: 'w', amt: 3 }] }] },
      { label: 'Skip the second date', fx: [{ rep: -8 }, { fans: -300 }] }
    ] },

  { id: 'rat_in_the_wagon', title: 'The Rats Followed the Wagon', weight: 2,
    when: { minDay: 20, tier: [1, 4], need: ['vice:party'] },
    text: 'Two young women in a Camaro have tailed the wrestlers from {town} to the next motel. {w} insists they only want autographs. The motel manager has seen this movie.',
    choices: [
      { label: 'Tell {w} to cool it', fx: [{ morale: 'w', amt: -6 }, { scandal: -2 }] },
      { label: 'Let the boys be boys', fx: [{ chance: 0.4, then: [{ scandal: 8 }, { rep: -3 }], else: [{ morale: 'w', amt: 8 }] }] },
      { label: 'Pay a night manager to look away ($100)', fx: [{ cash: -100 }, { scandal: 2 }] }
    ] },

  { id: 'bus_breakdown', title: 'The Touring Bus Quits', weight: 2,
    when: { minDay: 120, tier: [3, 5], need: [] },
    text: 'The rented touring coach loses a wheel between {town} and the next big town. Fifteen men, a ring crew and a mascot are sitting on the shoulder at midnight.',
    choices: [
      { label: 'Charter replacements ($900)', fx: [{ cash: -900 }, { locker: 3 }] },
      { label: 'Cram into cars and run the show late', fx: [{ rep: -3 }, { locker: -6 }, { cash: 200 }] },
      { label: 'Call it a night and refund', fx: [{ cash: -1500 }, { rep: -10 }, { fans: -150 }] }
    ] },

  { id: 'stolen_trailer', title: 'Somebody Stole the Gear', weight: 2,
    when: { minDay: 40, tier: [1, 4], need: [] },
    text: 'The ring ropes, turnbuckles and two ring-bell hammers vanish from a motel lot in {town}. Local kids are suspected. The sheriff is suspected of suspecting the wrong kids.',
    choices: [
      { label: 'Replace them ($500)', fx: [{ cash: -500 }] },
      { label: 'Offer a reward on TV', fx: [{ chance: 0.5, then: [{ rep: 4 }, { fans: 40 }], else: [{ cash: -150 }, { rep: -2 }] }] },
      { label: 'Run the show with duct tape and prayers', fx: [{ rep: -4 }, { chance: 0.25, then: [{ injure: 'w', days: 7 }], else: [] }] }
    ] },

  // ===================== VICES =====================
  { id: 'pills_in_the_ring', title: 'Loopy', weight: 3,
    when: { minDay: 20, tier: [0, 5], need: ['wrestler', 'vice:drugs'] },
    text: '{w} stumbles to the ring on two kinds of prescriptions and a gas-station energy tablet. He forgot the finish, then forgot his own name, then called the referee "Ma".',
    choices: [
      { label: 'Pull him from the card', fx: [{ miss: 'w', days: 3 }, { morale: 'w', amt: -10 }, { rep: -2 }] },
      { label: 'Work around it', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 5 }], else: [{ injure: 'w', days: 10 }, { scandal: 6 }] }] },
      { label: 'Send him to the doctor ($250)', fx: [{ cash: -250 }, { loyalty: 'w', amt: 10 }, { morale: 'w', amt: -3 }] }
    ] },

  { id: 'coke_in_the_dressing_room', title: 'Cocaine in the Dressing Room', weight: 3,
    when: { minDay: 120, tier: [3, 5], need: ['wrestler', 'vice:drugs'], years: [1982, 1989] },
    text: 'A security guard finds a mirror, a rolled twenty and a trace of white powder in the dressing room of {town}. The box office says it belongs to a "visiting wrestler". {w} says it belongs to a shoe.',
    choices: [
      { label: 'Fire {w}', fx: [{ fire: 'w' }, { locker: -6 }, { scandal: -4 }] },
      { label: 'Warn the locker room', fx: [{ locker: -3 }, { scandal: 2 }] },
      { label: 'Cover it up ($500)', fx: [{ cash: -500 }, { chance: 0.4, then: [{ scandal: 15 }, { rep: -6 }], else: [] }] },
      { label: 'Send him to a clinic ($1,200)', fx: [{ cash: -1200 }, { miss: 'w', days: 21 }, { loyalty: 'w', amt: 18 }, { locker: 4 }] }
    ] },

  { id: 'poker_debt', title: 'The Card Game in Room 12', weight: 3,
    when: { minDay: 20, tier: [0, 4], need: ['wrestler', 'vice:gamble'] },
    text: '{w} lost his entire payoff and half of next week\'s to a local car dealer in a poker game that ended with the dealer\'s brother standing by the door. {w} wants an advance.',
    choices: [
      { label: 'Advance him $200', fx: [{ cash: -200 }, { loyalty: 'w', amt: 10 }, { morale: 'w', amt: 5 }] },
      { label: 'Refuse. Let him sweat', fx: [{ morale: 'w', amt: -12 }, { loyalty: 'w', amt: -8 }] },
      { label: 'Book the dealer into a match as a "celebrity"', fx: [{ chance: 0.5, then: [{ fans: 50 }, { rep: 3 }, { cash: 150 }], else: [{ scandal: 5 }, { rep: -3 }] }] }
    ] },

  { id: 'ring_rat_husband', title: 'The Husband in the Parking Lot', weight: 2,
    when: { minDay: 30, tier: [0, 4], need: ['wrestler', 'vice:party'] },
    text: 'A big man in a feed-store cap is waiting by the ring truck and asking for {w} by his full name. His wife says she was only "interviewing for a book". {w} is hiding in the trunk of a Buick.',
    choices: [
      { label: 'Send security (the ref and the ring boy)', fx: [{ chance: 0.5, then: [{ morale: 'w', amt: 4 }], else: [{ injure: 'w', days: 5 }, { scandal: 6 }] }] },
      { label: 'Put the husband in the ring', fx: [{ chance: 0.4, then: [{ fans: 40 }, { rep: 4 }, { heat: 'w', amt: 12 }], else: [{ scandal: 10 }, { injure: 'w', days: 14 }] }] },
      { label: 'Pay the man off ($150)', fx: [{ cash: -150 }, { loyalty: 'w', amt: 6 }] }
    ] },

  { id: 'bar_fight', title: 'The Roughnecks Don\'t Like the Hair', weight: 3,
    when: { minDay: 20, tier: [0, 4], need: ['wrestler', 'vice:drink'] },
    text: '{w} walks into a {town} bar after the show to "relax". Four oilfield hands at the pool table have opinions about his trunks, his hair and his mother. It does not end with a handshake.',
    choices: [
      { label: 'Bail out {w}, pay damages ($350)', fx: [{ cash: -350 }, { loyalty: 'w', amt: 8 }, { scandal: 2 }] },
      { label: 'Let the sheriff handle it', fx: [{ miss: 'w', days: 5 }, { scandal: 6 }, { loyalty: 'w', amt: -8 }] },
      { label: 'Put the roughnecks in a tag match Friday', fx: [{ chance: 0.5, then: [{ fans: 100 }, { rep: 5 }], else: [{ injure: 'w', days: 7 }, { scandal: 8 }] }] }
    ] },

  { id: 'motel_bathtub', title: 'Found in the Motel Bathtub', weight: 2,
    when: { minDay: 60, tier: [1, 5], need: ['wrestler', 'vice:drugs'] },
    text: 'The ring boy finds {w} unresponsive in the tub at the Starlite Motor Inn, bottles on the sink. He is breathing, barely. Nobody wants to call an ambulance before the show, but nobody wants to be the guy who did not.',
    choices: [
      { label: 'Call the ambulance now ($300)', fx: [{ cash: -300 }, { miss: 'w', days: 14 }, { loyalty: 'w', amt: 18 }, { scandal: 5 }, { locker: 5 }] },
      { label: 'Walk him around, coffee, ice', fx: [{ chance: 0.5, then: [{ morale: 'w', amt: -5 }], else: [{ injure: 'w', days: 30 }, { scandal: 18 }, { rep: -8 }] }] },
      { label: 'Ship him home and say he has the flu', fx: [{ miss: 'w', days: 14 }, { loyalty: 'w', amt: -5 }, { scandal: 2 }] }
    ] },

  { id: 'wants_to_dry_out', title: 'The Man Wants to Dry Out', weight: 2,
    when: { minDay: 120, tier: [1, 5], need: ['wrestler', 'vice:drink'] },
    text: '{w} comes to your office sober for the first time in months and asks for two weeks. He cries. The two weeks will cost money, and he will be better afterward, maybe.',
    choices: [
      { label: 'Pay for a clinic ($900)', fx: [{ cash: -900 }, { miss: 'w', days: 14 }, { loyalty: 'w', amt: 25 }, { morale: 'w', amt: 10 }, { locker: 4 }] },
      { label: 'Give him two weeks, unpaid', fx: [{ miss: 'w', days: 14 }, { loyalty: 'w', amt: 10 }] },
      { label: 'Tell him to tough it out', fx: [{ morale: 'w', amt: -18 }, { loyalty: 'w', amt: -12 }, { chance: 0.3, then: [{ quit: 'w' }], else: [] }] }
    ] },

  { id: 'paternity_rumor', title: 'A Lady in Tupelo Says...', weight: 2,
    when: { minDay: 90, tier: [2, 5], need: ['wrestler', 'vice:party'] },
    text: 'A woman with a baby and a lawyer shows up at the {town} arena claiming {w} owes her more than he owes you. The lawyer says "a quiet settlement" and "the newspapers" in the same breath.',
    choices: [
      { label: 'Cover the settlement ($1,000)', fx: [{ cash: -1000 }, { loyalty: 'w', amt: 15 }, { scandal: -3 }] },
      { label: 'Make {w} handle it himself', fx: [{ morale: 'w', amt: -8 }, { scandal: 8 }] },
      { label: 'Fire him before the paper calls', fx: [{ fire: 'w' }, { locker: -5 }, { scandal: 3 }] }
    ] },

  { id: 'racetrack_tip', title: 'A Tip From a Guy at the Track', weight: 2,
    when: { minDay: 30, tier: [0, 5], need: ['vice:gamble'] },
    text: 'A man in a loud blazer in the box-office line says he has "a lock" in the fifth at the dog track tonight. He needs a loan of a few hundred, and he will give you double back by morning. He has the same confident grin as every man who has ever owed you money.',
    choices: [
      { label: 'Put $300 on it', fx: [{ chance: 0.35, then: [{ cash: 900 }], else: [{ cash: -300 }, { morale: 'w', amt: -2 }] }] },
      { label: 'Laugh him off', fx: [{ rep: 1 }] },
      { label: 'Use the gate money. What could go wrong?', fx: [{ chance: 0.3, then: [{ cash: 2000 }], else: [{ cash: -1200 }, { locker: -6 }, { scandal: 5 }] }] }
    ] },

  { id: 'steroid_doctor', title: 'A Doctor with a Vitamin Shot', weight: 2,
    when: { minDay: 240, tier: [2, 5], need: ['wrestler'], years: [1984, 1989] },
    text: 'A smiling "sports physician" with a rolling suitcase offers the boys "pharmacological pep" at $75 a shot. {w} says he has never felt better. His neck says otherwise.',
    choices: [
      { label: 'Ban it', fx: [{ stat: 'w', key: 'str', amt: -4 }, { morale: 'w', amt: -6 }, { locker: -3 }, { scandal: -3 }] },
      { label: 'Look the other way', fx: [{ stat: 'w', key: 'str', amt: 6 }, { chance: 0.25, then: [{ injure: 'w', days: 20 }, { scandal: 10 }], else: [] }] },
      { label: 'Send the doctor packing, pay for blood tests ($400)', fx: [{ cash: -400 }, { loyalty: 'w', amt: 6 }, { scandal: -4 }] }
    ] },

  { id: 'pink_slip_hangover', title: 'The Hangover Heard Round the Territory', weight: 2,
    when: { minDay: 20, tier: [0, 4], need: ['wrestler', 'vice:drink'] },
    text: '{w} shows up forty minutes before bell time, green as a ring apron. He throws up on the ring announcer\'s shoes, then asks you what town it is.',
    choices: [
      { label: 'Put him on first and make it short', fx: [{ morale: 'w', amt: -5 }, { heat: 'w', amt: -4 }] },
      { label: 'Work a "ref bump" to cover for him', fx: [{ chance: 0.6, then: [{ pop: 'w', amt: 4 }], else: [{ rep: -3 }] }] },
      { label: 'Sit him down for the week', fx: [{ miss: 'w', days: 7 }, { loyalty: 'w', amt: -4 }, { locker: 3 }] }
    ] },

  // ===================== BACKSTAGE =====================
  { id: 'wont_job', title: 'He Won\'t Lose to the Kid', weight: 3,
    when: { minDay: 20, tier: [0, 5], need: ['wrestler', 'ego'] },
    text: '{w} reads tonight\'s finish and tears the card in half. "I don\'t lose to a rookie in {town}. I made this territory." The rookie is standing three feet away, looking at his boots.',
    choices: [
      { label: 'Give him the win', fx: [{ morale: 'w', amt: 10 }, { loyalty: 'w', amt: 5 }, { locker: -6 }] },
      { label: 'Make him do the job', fx: [{ chance: 0.5, then: [{ morale: 'w', amt: -15 }, { locker: 4 }], else: [{ quit: 'w' }, { locker: -4 }] }] },
      { label: 'Book a double-count-out', fx: [{ heat: 'w', amt: 3 }, { heat: 'w2', amt: 3 }, { rep: -1 }] }
    ] },

  { id: 'sandbag', title: 'He Won\'t Sell a Thing', weight: 3,
    when: { minDay: 30, tier: [0, 5], need: ['two', 'ego'] },
    text: 'Twenty minutes into the match {w} just stands there, arms crossed, and no-sells every move from {w2}. The crowd starts murmuring. The ref looks at you for guidance.',
    choices: [
      { label: 'Call an audible. Send {w2} to chop him hard', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 10 }, { morale: 'w', amt: -8 }], else: [{ injure: 'w2', days: 10 }, { scandal: 6 }] }] },
      { label: 'End the match with a DQ', fx: [{ rep: -4 }, { heat: 'w', amt: -4 }, { fans: -30 }] },
      { label: 'Talk to him after, quietly', fx: [{ morale: 'w', amt: -3 }, { loyalty: 'w', amt: 6 }] }
    ] },

  { id: 'shoot_in_ring', title: 'It Turned Into a Shoot', weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['two', 'vice:temper'] },
    text: 'Halfway through the match {w} throws a punch that is not in the script, and {w2} throws a better one. Now there are two men rolling on the mat with no holds barred and a referee with no idea what to count.',
    choices: [
      { label: 'Ring the bell, call a no-contest', fx: [{ rep: -3 }, { scandal: 3 }, { morale: 'w', amt: -4 }, { morale: 'w2', amt: -4 }] },
      { label: 'Let them go. The crowd loves it', fx: [{ chance: 0.5, then: [{ pop: 'w', amt: 10 }, { pop: 'w2', amt: 10 }, { injure: 'w2', days: 7 }], else: [{ injure: 'w', days: 14 }, { injure: 'w2', days: 14 }, { scandal: 12 }] }] },
      { label: 'Send a run-in to separate them', fx: [{ rep: 1 }, { heat: 'w', amt: 5 }, { locker: -2 }] }
    ] },

  { id: 'rib_gone_wrong', title: 'The Rib That Went Too Far', weight: 3,
    when: { minDay: 20, tier: [0, 4], need: ['wrestler'] },
    text: 'Somebody filled {w}\'s boots with cement dust, tied his trunks to the bumper, and told the whole locker room it was his birthday. He is not laughing, and the dust turns out to burn.',
    choices: [
      { label: 'Find the culprit and fine him ($50)', fx: [{ cash: 50 }, { locker: -2 }, { morale: 'w', amt: 5 }] },
      { label: 'Laugh it off, buy beer for the room ($80)', fx: [{ cash: -80 }, { locker: 6 }] },
      { label: 'Let {w} get his receipt', fx: [{ chance: 0.4, then: [{ locker: 4 }, { morale: 'w', amt: 8 }], else: [{ injure: 'w', days: 5 }, { locker: -6 }] }] }
    ] },

  { id: 'kayfabe_break_diner', title: 'Face and Heel Share a Booth', weight: 3,
    when: { minDay: 20, tier: [0, 4], need: ['two'] },
    text: 'A fan spots {w} and {w2} splitting a plate of pancakes at the {town} diner, laughing like old friends. Phone lines at the office light up. In {region} this is practically a scandal.',
    choices: [
      { label: 'Deny it on TV ("Look-alikes!")', fx: [{ chance: 0.6, then: [{ rep: 1 }], else: [{ rep: -4 }, { fans: -40 }] }] },
      { label: 'Book a "betrayal" angle around it', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 12 }, { heat: 'w2', amt: 12 }, { fans: 60 }], else: [{ rep: -2 }] }] },
      { label: 'Fine them both ($100)', fx: [{ cash: 200 }, { morale: 'w', amt: -6 }, { morale: 'w2', amt: -6 }, { locker: -3 }] }
    ] },

  { id: 'fan_stabs_heel', title: 'A Fan with a Pocketknife', weight: 2,
    when: { minDay: 40, tier: [1, 4], need: ['heel'] },
    text: 'During a post-match brawl in {town}, a grandmother, two teenagers and a retired Marine surge over the barricade. One of them has a pocketknife. {w} is bleeding on the real, uncomfortable side of the line.',
    choices: [
      { label: 'Get {w} to the hospital ($500)', fx: [{ cash: -500 }, { injure: 'w', days: 14 }, { loyalty: 'w', amt: 15 }, { heat: 'w', amt: 18 }, { scandal: 6 }] },
      { label: 'Milk it. Book a revenge angle', fx: [{ chance: 0.6, then: [{ heat: 'w', amt: 22 }, { fans: 150 }, { rep: 5 }], else: [{ scandal: 14 }, { rep: -6 }] }] },
      { label: 'Press charges, hire security ($600)', fx: [{ cash: -600 }, { scandal: 4 }, { rep: 2 }, { locker: 5 }] }
    ] },

  { id: 'riot_after_screwjob', title: 'The Crowd Wants the Referee', weight: 3,
    when: { minDay: 40, tier: [1, 5], need: [] },
    text: 'The finish was supposed to be a clean count. Instead the referee goes into the wrong corner and the crowd decides he belongs to the other side. Chairs fly; the ring announcer retreats to the box office.',
    choices: [
      { label: 'Refund the whole house ($800)', fx: [{ cash: -800 }, { rep: 4 }, { fans: 40 }] },
      { label: 'Call the cops, run for the trucks', fx: [{ scandal: 12 }, { rep: -6 }, { fans: -100 }] },
      { label: 'Announce a rematch. Free for ticket holders', fx: [{ chance: 0.6, then: [{ fans: 160 }, { rep: 6 }], else: [{ cash: -400 }, { scandal: 8 }] }] }
    ] },

  { id: 'real_heat', title: 'Real Heat in the Dressing Room', weight: 3,
    when: { minDay: 30, tier: [0, 5], need: ['two', 'vice:temper'] },
    text: '{w} and {w2} are not speaking after an argument about a woman, a loan, or an elbow that landed in the wrong place. The locker room has quietly drawn up sides, like a middle-school cafeteria.',
    choices: [
      { label: 'Book them in a program', fx: [{ chance: 0.55, then: [{ heat: 'w', amt: 15 }, { heat: 'w2', amt: 15 }, { fans: 80 }], else: [{ injure: 'w2', days: 14 }, { scandal: 8 }] }] },
      { label: 'Split them across territories for a month', fx: [{ miss: 'w', days: 14 }, { morale: 'w', amt: -5 }] },
      { label: 'Lock them in a room until it passes', fx: [{ locker: 3 }, { morale: 'w', amt: -3 }, { morale: 'w2', amt: -3 }] }
    ] },

  { id: 'champ_wont_drop_belt', title: 'The Champ and the Belt', weight: 2,
    when: { minDay: 120, tier: [2, 5], need: ['champ', 'ego'] },
    text: '{w} is supposed to put the title on the new kid next Friday. He has hinted that the belt "may need to be repaired" and that his lawyer cousin knows how long a contract is. He is taking the belt home.',
    choices: [
      { label: 'Pay him a bonus to drop it ($1,000)', fx: [{ cash: -1000 }, { loyalty: 'w', amt: 8 }, { morale: 'w', amt: 5 }] },
      { label: 'Strip him on TV', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 10 }, { fans: 90 }], else: [{ quit: 'w' }, { rep: -5 }] }] },
      { label: 'Let him keep it another month', fx: [{ morale: 'w', amt: 8 }, { locker: -5 }, { fans: -30 }] }
    ] },

  { id: 'cheap_heat_backlash', title: 'Cheap Heat, Expensive Result', weight: 3,
    when: { minDay: 30, tier: [1, 5], need: ['heel'] },
    text: 'In his promo {w} calls the {town} high-school football team "a bunch of rubber-neck cheerleaders". The gym is already booed; the principal has called; somebody is taking a baseball bat to the ring truck.',
    choices: [
      { label: 'Apologize on TV', fx: [{ heat: 'w', amt: -10 }, { rep: 2 }, { fans: 30 }] },
      { label: 'Double down', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 25 }, { fans: 120 }], else: [{ scandal: 10 }, { rep: -6 }] }] },
      { label: 'Hire two off-duty cops ($150)', fx: [{ cash: -150 }, { heat: 'w', amt: 10 }] }
    ] },

  { id: 'blade_job_deep', title: 'A Blade Job Gone Deep', weight: 2,
    when: { minDay: 20, tier: [0, 5], need: ['wrestler'] },
    text: '{w} cuts a little too enthusiastically and the red stuff will not stop. The front row is getting the full spray. The ringside doctor, who has been asleep, wakes up.',
    choices: [
      { label: 'End the match, doctor stitches him ($150)', fx: [{ cash: -150 }, { injure: 'w', days: 5 }, { pop: 'w', amt: 6 }, { scandal: 3 }] },
      { label: 'Keep going, wrap it in a towel', fx: [{ chance: 0.5, then: [{ pop: 'w', amt: 10 }, { heat: 'w', amt: 6 }], else: [{ injure: 'w', days: 21 }, { scandal: 10 }] }] },
      { label: 'Blame the opponent on mic', fx: [{ heat: 'w2', amt: 12 }, { scandal: 2 }] }
    ] },

  { id: 'ref_blows_count', title: 'The Referee Blows the Count', weight: 3,
    when: { minDay: 20, tier: [0, 5], need: [] },
    text: 'The referee, who has been paid in beer, counts to three on the wrong shoulder, then forgets who won. Both wrestlers stand frozen in the ring as the crowd begins to chant "Hey, ref!"',
    choices: [
      { label: 'Ring the bell and declare a winner', fx: [{ rep: -2 }, { chance: 0.5, then: [{ fans: 30 }], else: [{ fans: -20 }] }] },
      { label: 'Book a run-in and make it a no-contest', fx: [{ rep: 1 }, { heat: 'w', amt: 4 }] },
      { label: 'Fire the ref', fx: [{ cash: -30 }, { locker: 2 }, { morale: 'w', amt: 2 }] }
    ] },

  { id: 'manager_steals_show', title: 'The Manager Hogs the Mic', weight: 2,
    when: { minDay: 60, tier: [1, 5], need: ['heel', 'ego'] },
    text: '{w}\'s manager has found an audience: every night he talks for ten minutes before the bell, then talks through the match, then talks to the camera. {w} has stopped speaking to him, which is the first sensible thing he has done all year.',
    choices: [
      { label: 'Limit the manager to two minutes', fx: [{ heat: 'w', amt: 6 }, { morale: 'w', amt: 5 }] },
      { label: 'Let the manager be the star', fx: [{ chance: 0.5, then: [{ fans: 100 }, { rep: 3 }], else: [{ heat: 'w', amt: -8 }, { morale: 'w', amt: -10 }] }] },
      { label: 'Have {w} turn on him', fx: [{ turn: 'w' }, { heat: 'w', amt: 15 }] }
    ] },

  { id: 'hidden_injury', title: 'He Is Wrestling on a Broken Rib', weight: 3,
    when: { minDay: 30, tier: [0, 5], need: ['wrestler'] },
    text: '{w} hasn\'t told you about the rib he cracked in {town}. He tapes it up, smiles for the camera and flinches every time the ref touches him. You can see it from the cheap seats.',
    choices: [
      { label: 'Sit him down two weeks', fx: [{ miss: 'w', days: 14 }, { loyalty: 'w', amt: 10 }, { morale: 'w', amt: -5 }] },
      { label: 'Use it. Book the injury angle', fx: [{ chance: 0.6, then: [{ pop: 'w', amt: 8 }, { heat: 'w2', amt: 10 }], else: [{ injure: 'w', days: 21 }] }] },
      { label: 'Say nothing, he\'s tough', fx: [{ chance: 0.3, then: [{ injure: 'w', days: 30 }, { locker: -5 }], else: [{ morale: 'w', amt: 3 }] }] }
    ] },

  { id: 'dressing_room_theft', title: 'Somebody Is Stealing Wallets', weight: 2,
    when: { minDay: 20, tier: [0, 3], need: [] },
    text: 'Four wallets and a championship belt strap vanish during the main event at {town}. Everyone stares at the new kid. The new kid stares at the floor.',
    choices: [
      { label: 'Search everyone', fx: [{ locker: -6 }, { chance: 0.5, then: [{ cash: 100 }], else: [{ morale: 'w', amt: -5 }] }] },
      { label: 'Pay everybody back ($120)', fx: [{ cash: -120 }, { locker: 5 }] },
      { label: 'Say nothing, post a sign', fx: [{ locker: -3 }, { chance: 0.4, then: [{ locker: 4 }], else: [] }] }
    ] },

  { id: 'tag_partner_no_show', title: 'Tag Partner Skips Town', weight: 3,
    when: { minDay: 20, tier: [0, 4], need: ['two'] },
    text: '{w2} is not in {town}. His wife is not saying where. {w} stands alone at the ring and has three minutes to decide whether to wrestle a handicap match.',
    choices: [
      { label: 'Send in a masked "mystery partner"', fx: [{ chance: 0.5, then: [{ fans: 60 }, { pop: 'w', amt: 5 }], else: [{ rep: -3 }] }] },
      { label: 'Work the handicap', fx: [{ heat: 'w', amt: 8 }, { injure: 'w', days: 3 }] },
      { label: 'Fine {w2} when he shows ($100)', fx: [{ cash: 100 }, { morale: 'w2', amt: -8 }, { loyalty: 'w2', amt: -6 }] }
    ] },

  { id: 'promo_off_script', title: 'Off-Script on the Mic', weight: 3,
    when: { minDay: 30, tier: [0, 5], need: ['wrestler', 'ego'] },
    text: 'On live TV {w} wanders from his promo and calls the station manager "a fat potato in a bad toupee". The control room goes silent, then somebody laughs, then the phones ring.',
    choices: [
      { label: 'Apologize to the station ($200)', fx: [{ cash: -200 }, { rep: 1 }, { heat: 'w', amt: -3 }] },
      { label: 'Let it ride', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 18 }, { fans: 100 }], else: [{ rep: -6 }, { scandal: 5 }] }] },
      { label: 'Suspend {w} one week', fx: [{ miss: 'w', days: 7 }, { morale: 'w', amt: -8 }, { loyalty: 'w', amt: -4 }] }
    ] },

  { id: 'rookie_tryout', title: 'A Kid Hangs Around the Ring', weight: 3,
    when: { minDay: 0, tier: [0, 3], need: [] },
    text: 'A big, quiet farm kid from outside {town} has helped set up the ring four nights running and wants to know if you "have anything for him". He is strong, scared, and cheaper than anyone you know.',
    choices: [
      { label: 'Give him a tryout ($30)', fx: [{ cash: -30 }, { chance: 0.5, then: [{ locker: 3 }, { fans: 20 }], else: [{ injure: 'w', days: 3 }] }] },
      { label: 'Use him as a jobber', fx: [{ locker: 2 }, { cash: -20 }] },
      { label: 'Send him home', fx: [{ rep: -1 }] }
    ] },

  { id: 'vet_policeman', title: 'The Old Pro Polices the Room', weight: 2,
    when: { minDay: 60, tier: [0, 4], need: ['wrestler'] },
    text: 'A grizzled veteran has appointed himself dressing-room sheriff and is punching newcomers who talk during other men\'s matches. The locker room is more respectful and less fun. {w} wants to know if he can hit back.',
    choices: [
      { label: 'Back the vet', fx: [{ locker: 5 }, { morale: 'w', amt: -4 }] },
      { label: 'Tell him to calm down', fx: [{ locker: -2 }, { loyalty: 'w', amt: 5 }] },
      { label: 'Let them settle it in the ring', fx: [{ chance: 0.5, then: [{ fans: 70 }], else: [{ injure: 'w', days: 8 }, { scandal: 5 }] }] }
    ] },

  { id: 'gimmick_change', title: 'He Wants to Be a Cowboy', weight: 2,
    when: { minDay: 60, tier: [0, 5], need: ['wrestler', 'ego'] },
    text: '{w} has decided, over a six-pack, that the crowd is bored of him and needs a new character. The new character is a cowboy. He already bought the hat.',
    choices: [
      { label: 'Let him reinvent', fx: [{ chance: 0.5, then: [{ pop: 'w', amt: 10 }, { stat: 'w', key: 'charisma', amt: 3 }], else: [{ pop: 'w', amt: -8 }] }] },
      { label: 'Say no, protect the brand', fx: [{ morale: 'w', amt: -6 }, { loyalty: 'w', amt: -3 }] },
      { label: 'Make him do it as a heel', fx: [{ turn: 'w' }, { heat: 'w', amt: 10 }] }
    ] },

  // ===================== BUSINESS =====================
  { id: 'payoff_cheat_found', title: 'The Boys Compare Envelopes', weight: 3,
    when: { minDay: 40, tier: [0, 5], need: ['wrestler'] },
    text: '{w} counted his payoff twice, then borrowed a calculator from the box office. The result differs from yours by thirty-seven dollars. Within the hour three men have written the same figure on a motel napkin.',
    choices: [
      { label: 'Make it up and apologize ($300)', fx: [{ cash: -300 }, { locker: 6 }, { loyalty: 'w', amt: 8 }] },
      { label: 'Claim "expenses"', fx: [{ chance: 0.5, then: [{ locker: -2 }], else: [{ locker: -12 }, { quit: 'w' }, { rep: -4 }] }] },
      { label: 'Fire the one who counted', fx: [{ fire: 'w' }, { locker: -10 }, { scandal: 5 }] }
    ] },

  { id: 'commission_inspector', title: 'The Commission Man Cometh', weight: 4,
    when: { minDay: 90, tier: [2, 5], need: [] },
    text: 'A man with a clipboard and a green plastic badge from the state athletic commission sits ringside in {town}, counting licences and blood. He asks to see the ring doctor, who is across the street at a bar.',
    choices: [
      { label: 'Pay the fine ($400)', fx: [{ cash: -400 }, { scandal: -4 }] },
      { label: 'Slip him $200', fx: [{ cash: -200 }, { chance: 0.5, then: [{ scandal: -2 }], else: [{ scandal: 14 }, { rep: -6 }] }] },
      { label: 'Argue it as a "show"', fx: [{ scandal: 8 }, { rep: 2 }] },
      { label: 'Clean up: ring doctor, licences, no blood', fx: [{ cash: -250 }, { scandal: -8 }, { locker: -3 }] }
    ] },

  { id: 'tv_station_cancels', title: 'The Station Cancels Your Show', weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['tv'] },
    text: 'The station manager says the wrestling show was fine, but the local car-lot advertiser wants a rodeo instead. You have two weeks to fill the slot or lose your only way to advertise house shows.',
    choices: [
      { label: 'Buy the slot ($600)', fx: [{ cash: -600 }, { rep: 2 }] },
      { label: 'Move to a cheaper station', fx: [{ rep: -5 }, { fans: -60 }, { cash: -150 }] },
      { label: 'Go off the air and push house shows', fx: [{ rep: -8 }, { fans: -150 }, { locker: -4 }] }
    ] },

  { id: 'rival_papers_house', title: 'The Rival Papers the House', weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['rival'] },
    text: '{rival} is giving away free tickets to {town} for tonight\'s card. His show is half the price of yours and his arena is full of men who have never paid for a seat. Your paid crowd shrinks as if it were being vacuumed.',
    choices: [
      { label: 'Paper your own house too', fx: [{ cash: -300 }, { fans: 40 }, { rep: 1 }] },
      { label: 'Cut ticket prices for a night', fx: [{ cash: -450 }, { fans: 80 }] },
      { label: 'Ride it out', fx: [{ fans: -60 }, { rep: -3 }] }
    ] },

  { id: 'rival_opposition', title: 'Opposition on Your Date', weight: 3,
    when: { minDay: 90, tier: [2, 5], need: ['rival'] },
    text: '{rival} announces he is running {town} the same night as you with "the champion" and a lineup you cannot match. His posters are up, and one has your name misspelled.',
    choices: [
      { label: 'Move your date', fx: [{ cash: -250 }, { rep: -3 }, { fans: -40 }] },
      { label: 'Go head-to-head', fx: [{ chance: 0.5, then: [{ rep: 6 }, { fans: 120 }, { cash: 500 }], else: [{ rep: -6 }, { fans: -120 }, { cash: -300 }] }] },
      { label: 'Call him on TV and challenge him', fx: [{ scandal: 3 }, { chance: 0.5, then: [{ heat: 'w', amt: 10 }], else: [{ rep: -2 }] }] }
    ] },

  { id: 'raise_demand', title: 'He Wants a Raise', weight: 4,
    when: { minDay: 60, tier: [0, 5], need: ['wrestler', 'ego'] },
    text: '{w} read in a magazine that a man with half his talent is making twice his payoff. He is holding the magazine like a subpoena.',
    choices: [
      { label: 'Give him the raise ($100/week)', fx: [{ cash: -100 }, { morale: 'w', amt: 15 }, { loyalty: 'w', amt: 10 }, { locker: -3 }] },
      { label: 'Promise a push instead', fx: [{ chance: 0.5, then: [{ morale: 'w', amt: 8 }, { loyalty: 'w', amt: 4 }], else: [{ morale: 'w', amt: -10 }, { loyalty: 'w', amt: -8 }] }] },
      { label: 'Call his bluff', fx: [{ chance: 0.5, then: [{ morale: 'w', amt: -5 }], else: [{ quit: 'w' }, { locker: -4 }] }] }
    ] },

  { id: 'star_available', title: 'A Big Name Passes Through', weight: 3,
    when: { minDay: 120, tier: [2, 5], need: [] },
    text: 'A big star from another territory has a sore wallet and a two-week break. His agent offers a short run at a generous percentage. The crowd in {town} will go bananas. The locals will grumble.',
    choices: [
      { label: 'Book him ($800 + 10% gate)', fx: [{ cash: -800 }, { fans: 160 }, { rep: 6 }, { locker: -3 }] },
      { label: 'Book him for one night only', fx: [{ cash: -400 }, { fans: 70 }, { rep: 2 }] },
      { label: 'Pass', fx: [{ locker: 2 }] }
    ] },

  { id: 'double_booked', title: 'The Building Is Double-Booked', weight: 3,
    when: { minDay: 60, tier: [2, 5], need: [] },
    text: 'You arrive at {town} to find the roller derby, a gun show and a funeral all expecting the same floor. The building manager says "we can fix this" with the tone of a man who will not.',
    choices: [
      { label: 'Pay the roller derby to leave ($300)', fx: [{ cash: -300 }] },
      { label: 'Move to the high school next door', fx: [{ cash: -200 }, { rep: -4 }, { fans: -40 }] },
      { label: 'Sue the city', fx: [{ cash: -700 }, { chance: 0.3, then: [{ cash: 2000 }], else: [{ rep: -3 }] }] }
    ] },

  { id: 'irs_letter', title: 'A Letter from the IRS', weight: 3,
    when: { minDay: 300, tier: [3, 5], need: [] },
    text: 'The Internal Revenue Service sends a polite, friendly, registered letter. It asks how "cash gate receipts" are reconciled against deposits. Your bookkeeper laughs, and then goes pale.',
    choices: [
      { label: 'Hire a lawyer and pay what is owed ($3,000)', fx: [{ cash: -3000 }, { scandal: -4 }] },
      { label: 'Reconstruct the books yourself', fx: [{ chance: 0.5, then: [{ cash: -800 }], else: [{ cash: -5000 }, { scandal: 12 }, { rep: -6 }] }] },
      { label: 'Skip town for a month', fx: [{ scandal: 15 }, { locker: -8 }, { rep: -8 }] }
    ] },

  { id: 'mob_cut', title: 'A Man Wants a Piece of the Gate', weight: 2,
    when: { minDay: 200, tier: [3, 5], need: [] },
    text: 'Two men with matching jackets and a very heavy briefcase attend the {town} show, sit ringside, and say they would like to be "protective partners". One of them brings candy for the ring boys.',
    choices: [
      { label: 'Pay them 5% ($500 per show)', fx: [{ cash: -500 }, { scandal: 6 }, { rep: 1 }] },
      { label: 'Refuse politely', fx: [{ chance: 0.5, then: [{ scandal: 3 }], else: [{ cash: -1500 }, { scandal: 10 }, { rep: -6 }] }] },
      { label: 'Tell the commission', fx: [{ scandal: 4 }, { rep: 4 }, { chance: 0.3, then: [{ cash: -2500 }, { injure: 'w', days: 7 }], else: [] }] }
    ] },

  { id: 'sheriff_comps', title: 'The Sheriff Wants His Seats', weight: 3,
    when: { minDay: 0, tier: [0, 3], need: [] },
    text: 'The county sheriff politely requests fourteen free tickets, ringside, for himself, his wife, his wife\'s sisters and "some people from church". His signature on your permit would be much more polite than his signature on your fine.',
    choices: [
      { label: 'Give them ($70)', fx: [{ cash: -70 }, { rep: 2 }, { scandal: -2 }] },
      { label: 'Give half and call it "seating limits"', fx: [{ cash: -35 }, { scandal: 2 }] },
      { label: 'Refuse. You\'re a businessman', fx: [{ chance: 0.5, then: [{ rep: 1 }], else: [{ scandal: 8 }, { cash: -200 }] }] }
    ] },

  { id: 'rent_doubling', title: 'The Legion Doubles the Rent', weight: 3,
    when: { minDay: 40, tier: [1, 3], need: [] },
    text: 'The Legion Post manager, who watched your last show from the bar, says your shows "make a mess" and the hall is now twice as expensive. The beer bill looks suspiciously like his idea of a deposit.',
    choices: [
      { label: 'Pay it', fx: [{ cash: -150 }] },
      { label: 'Move to a barn', fx: [{ cash: -50 }, { rep: -2 }, { fans: -30 }] },
      { label: 'Offer him a cut of the beer', fx: [{ cash: -70 }, { rep: 1 }] }
    ] },

  { id: 'counterfeit_tickets', title: 'Counterfeit Tickets', weight: 2,
    when: { minDay: 90, tier: [3, 5], need: [] },
    text: 'The ticket-taker at {town} spots three hundred fake stubs from a print shop in the next county. The crowd is already outside the gate with homemade tickets and genuine confidence.',
    choices: [
      { label: 'Honor them ($1,500)', fx: [{ cash: -1500 }, { rep: 3 }, { fans: 60 }] },
      { label: 'Turn them away', fx: [{ rep: -6 }, { fans: -200 }, { scandal: 4 }] },
      { label: 'Charge a "late fee" at the door ($4 each)', fx: [{ cash: 600 }, { rep: -3 }, { fans: -40 }] }
    ] },

  { id: 'ticket_seller_skims', title: 'The Box Office Math Doesn\'t Add Up', weight: 3,
    when: { minDay: 60, tier: [1, 4], need: [] },
    text: 'Your ticket seller in {town} was supposed to deliver 400 paid and delivered 330. The stubs are short and her new boyfriend\'s Trans Am is very shiny.',
    choices: [
      { label: 'Fire her, no questions', fx: [{ cash: -100 }, { locker: 2 }] },
      { label: 'Call the police', fx: [{ scandal: 3 }, { rep: 2 }, { cash: -150 }] },
      { label: 'Skim the skimmer. Take a cut of the Trans Am', fx: [{ cash: 400 }, { scandal: 5 }] }
    ] },

  { id: 'fire_marshal', title: 'The Fire Marshal Counts Heads', weight: 3,
    when: { minDay: 40, tier: [1, 4], need: [] },
    text: 'The fire marshal at {town} counts 640 people in a hall rated for 500. He\'s polite about it. He is also holding a pen and a citation book.',
    choices: [
      { label: 'Send 140 home with rain checks', fx: [{ cash: -450 }, { rep: -2 }, { scandal: -2 }] },
      { label: 'Look the other way ($200)', fx: [{ cash: -200 }, { chance: 0.4, then: [{ scandal: 12 }, { rep: -6 }], else: [{ cash: 500 }] }] },
      { label: 'Open the doors for a standing-room crowd', fx: [{ cash: 400 }, { scandal: 8 }] }
    ] },

  { id: 'church_protest', title: 'The Church Ladies Picket', weight: 2,
    when: { minDay: 20, tier: [0, 3], need: [] },
    text: 'A group of ladies from the First Baptist hold hand-painted signs outside {town}. "Wrestling is the Devil\'s Pageant," reads one. The local paper takes pictures and spells your name wrong, which helps.',
    choices: [
      { label: 'Invite them to a show', fx: [{ chance: 0.5, then: [{ fans: 60 }, { rep: 3 }], else: [{ scandal: 4 }] }] },
      { label: 'Book a heel preacher as an angle', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 18 }, { fans: 90 }], else: [{ scandal: 8 }, { rep: -4 }] }] },
      { label: 'Ignore it', fx: [{ rep: -1 }, { fans: -10 }] }
    ] },

  { id: 'fan_injured_lawsuit', title: 'A Fan Gets Hurt', weight: 2,
    when: { minDay: 90, tier: [2, 5], need: [] },
    text: 'A chair sails over the barricade in {town} and lands on a man\'s knee. The man has a cast, a wife, and a lawyer who has "never seen a wrestling case before, but how hard could it be".',
    choices: [
      { label: 'Settle quickly ($1,200)', fx: [{ cash: -1200 }, { scandal: -2 }] },
      { label: 'Fight it', fx: [{ chance: 0.5, then: [{ rep: 4 }], else: [{ cash: -4500 }, { scandal: 10 }] }] },
      { label: 'Give him a ringside seat and a title shot as "Mr. Kneecap"', fx: [{ chance: 0.5, then: [{ fans: 100 }, { rep: 3 }], else: [{ scandal: 8 }, { cash: -500 }] }] }
    ] },

  { id: 'barn_rent_due', title: 'The Barn Owner Wants Rent', weight: 3,
    when: { minDay: 0, tier: [0, 1], need: [] },
    text: 'The farmer who loans you the barn says his cows are "off their feed". His rent was fine until he learned about the ticket price. He is holding a pitchfork like a legal document.',
    choices: [
      { label: 'Pay him $40', fx: [{ cash: -40 }] },
      { label: 'Promise him ringside tickets for life', fx: [{ rep: 1 }, { fans: 10 }] },
      { label: 'Move the show to a different barn', fx: [{ cash: -20 }, { fans: -30 }] }
    ] },

  { id: 'union_stagehands', title: 'Union Stagehands Want Their Cut', weight: 2,
    when: { minDay: 240, tier: [4, 5], need: [] },
    text: 'The stagehands\' local reminds you that "a sixty-man crew" is required for the {town} civic center. You have six. They have agreed to take a payment instead, so long as it comes with a steak dinner.',
    choices: [
      { label: 'Pay the crew ($1,800)', fx: [{ cash: -1800 }] },
      { label: 'Hire a smaller crew, bring your own', fx: [{ cash: -700 }, { scandal: 5 }, { rep: -2 }] },
      { label: 'Let the wrestlers set up the ring', fx: [{ locker: -6 }, { cash: -200 }, { chance: 0.25, then: [{ injure: 'w', days: 7 }], else: [] }] }
    ] },

  { id: 'sponsor_wants_kayfabe_break', title: 'The Sponsor Wants a Photo', weight: 2,
    when: { minDay: 60, tier: [1, 4], need: ['two'] },
    text: 'Your local furniture-store sponsor demands a photo of {w} and {w2} smiling together on a couch. "It\'s a great ad," he says, and "no one will notice".',
    choices: [
      { label: 'Do it, pay the boys ($100)', fx: [{ cash: 400 }, { cash: -100 }, { chance: 0.5, then: [], else: [{ rep: -4 }, { fans: -50 }] }] },
      { label: 'Refuse, protect kayfabe', fx: [{ rep: 2 }, { cash: -150 }] },
      { label: 'Shoot the photo with masks on', fx: [{ cash: 250 }, { rep: 1 }] }
    ] },

  // ===================== OPPORTUNITIES =====================
  { id: 'tv_slot_offer', title: 'A TV Station Offers a Slot', weight: 3,
    when: { minDay: 30, tier: [0, 4], need: [] },
    text: 'The general manager of a UHF station in {town} calls. He needs something to fill Saturday afternoon between the farm report and a bowling show. Wrestling is cheap, loud and "the kids eat it up".',
    choices: [
      { label: 'Buy a weekly slot ($250/week)', fx: [{ cash: -250 }, { rep: 5 }, { fans: 150 }] },
      { label: 'Trade ad time for studio time', fx: [{ cash: -80 }, { rep: 3 }, { fans: 90 }] },
      { label: 'Decline', fx: [{ rep: -1 }] }
    ] },

  { id: 'car_dealer_sponsor', title: 'A Car Dealer Wants a Sponsor Deal', weight: 3,
    when: { minDay: 40, tier: [0, 4], need: [] },
    text: 'A local car-dealer owner, six feet three, with a hairpiece and a megaphone, offers $300 a week for his name on the ring apron. In return, one of your heels must drive one of his cars into the arena.',
    choices: [
      { label: 'Take the deal', fx: [{ cash: 300 }, { rep: -1 }, { chance: 0.25, then: [{ injure: 'w', days: 5 }], else: [] }] },
      { label: 'Counter for a bigger split', fx: [{ chance: 0.5, then: [{ cash: 600 }], else: [{ rep: -1 }] }] },
      { label: 'Turn it down', fx: [{ rep: 1 }] }
    ] },

  { id: 'celebrity_appearance', title: 'A Celebrity Wants a Cameo', weight: 2,
    when: { minDay: 300, tier: [3, 5], need: [], years: [1982, 1989] },
    text: 'A washed-up TV actor with excellent hair says he\'d love to be a special referee at {town}. His agent says "mention the sitcom". The crowd will either cheer the cameo or throw things at it.',
    choices: [
      { label: 'Book him ($2,000)', fx: [{ cash: -2000 }, { chance: 0.6, then: [{ fans: 400 }, { rep: 8 }], else: [{ rep: -4 }, { scandal: 3 }] }] },
      { label: 'Book him as a heel', fx: [{ cash: -1500 }, { fans: 250 }, { heat: 'w', amt: 6 }] },
      { label: 'Pass', fx: [{ rep: 0 }] }
    ] },

  { id: 'newspaper_expose', title: 'A Newspaper Says It\'s Fake', weight: 3,
    when: { minDay: 60, tier: [1, 5], need: [] },
    text: 'A newspaper reporter has found a retired wrestler in a bar who says everything is planned. The headline reads: "Is Wrestling Fake? Local Ex-Grappler Says Yes." The phone is ringing.',
    choices: [
      { label: 'Deny everything', fx: [{ chance: 0.5, then: [{ rep: 2 }], else: [{ rep: -5 }, { scandal: 5 }] }] },
      { label: 'Book the reporter in a match', fx: [{ chance: 0.5, then: [{ fans: 100 }, { rep: 5 }, { heat: 'w', amt: 8 }], else: [{ scandal: 8 }, { rep: -4 }] }] },
      { label: 'Sue the retired wrestler', fx: [{ cash: -300 }, { scandal: 4 }, { locker: -3 }] }
    ] },

  { id: 'newsmagazine_slap', title: 'The Newsman Gets Slapped', weight: 2,
    when: { minDay: 300, tier: [3, 5], need: ['heel'], years: [1984, 1989] },
    text: 'A network newsman asks {w} in the dressing room if it\'s all a fake, with the camera rolling. {w}\'s hand moves faster than his mouth. The tape is being played in {region} bars by six o\'clock.',
    choices: [
      { label: 'Fire {w} publicly', fx: [{ fire: 'w' }, { scandal: -6 }, { locker: -6 }, { rep: 2 }] },
      { label: 'Suspend him and pay the settlement ($2,500)', fx: [{ cash: -2500 }, { miss: 'w', days: 14 }, { scandal: -3 }] },
      { label: 'Play it up: "The Man Who Told the Truth"', fx: [{ chance: 0.4, then: [{ heat: 'w', amt: 25 }, { fans: 300 }, { rep: 6 }], else: [{ scandal: 20 }, { rep: -10 }] }] }
    ] },

  { id: 'rock_star_crossover', title: 'A Rock Star in the Corner', weight: 2,
    when: { minDay: 400, tier: [4, 5], need: [], years: [1984, 1989] },
    text: 'A rock star with a skunk-striped hairdo wants a ringside seat, a guitar solo, and a manager\'s jacket. The music magazine has called. Her record label wants the posters. Your heels want her number.',
    choices: [
      { label: 'Make her a manager ($3,000)', fx: [{ cash: -3000 }, { fans: 600 }, { rep: 10 }, { heat: 'w', amt: 10 }] },
      { label: 'Book a concert before the show', fx: [{ cash: -1500 }, { fans: 300 }, { rep: 5 }] },
      { label: 'Let her sit in the front row', fx: [{ cash: -200 }, { fans: 60 }] }
    ] },

  { id: 'amateur_champ_pro', title: 'An Amateur Champion Wants to Turn Pro', weight: 2,
    when: { minDay: 60, tier: [1, 4], need: [] },
    text: 'A college wrestling champion from near {town} walks into your office in a letter jacket. He has never lost a match he did not choose to. He has never heard of "the finish".',
    choices: [
      { label: 'Sign him ($300 signing)', fx: [{ cash: -300 }, { chance: 0.5, then: [{ fans: 100 }, { rep: 4 }, { locker: 2 }], else: [{ locker: -4 }, { scandal: 3 }] }] },
      { label: 'Use him as a heel\'s victim', fx: [{ fans: 40 }, { locker: -2 }] },
      { label: 'Pass', fx: [{ rep: -1 }] }
    ] },

  { id: 'masked_import', title: 'A Masked Man from Mexico', weight: 2,
    when: { minDay: 90, tier: [1, 5], need: [] },
    text: 'A masked flyer from the other side of the border knocks on your door with a duffel bag, a smile and an extremely well-made mask. He does things on the top rope that nobody in {region} has ever seen.',
    choices: [
      { label: 'Book him ($200/week)', fx: [{ cash: -200 }, { fans: 120 }, { rep: 5 }, { locker: -2 }] },
      { label: 'Hold him back as a surprise', fx: [{ cash: -100 }, { fans: 60 }] },
      { label: 'Pass, too risky', fx: [{ rep: -1 }] }
    ] },

  { id: 'japan_tour_offer', title: 'A Tour of Japan', weight: 2,
    when: { minDay: 200, tier: [2, 5], need: ['wrestler'], years: [1982, 1989] },
    text: 'A Tokyo promoter offers {w} a six-week tour at triple his payoff. He will come back with an accent in his bowing and a suitcase of sake. You would lose him from the card.',
    choices: [
      { label: 'Let him go', fx: [{ miss: 'w', days: 42 }, { cash: 800 }, { pop: 'w', amt: 10 }, { loyalty: 'w', amt: 10 }] },
      { label: 'Refuse', fx: [{ morale: 'w', amt: -10 }, { loyalty: 'w', amt: -6 }] },
      { label: 'Negotiate a two-week tour', fx: [{ miss: 'w', days: 14 }, { cash: 300 }, { pop: 'w', amt: 5 }] }
    ] },

  { id: 'magazine_spread', title: 'A Magazine Wants Photos', weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['wrestler'] },
    text: 'The editor of "Grunt & Groan Monthly" wants {w} for a cover: he will be greased, tanned, and posed next to a motorcycle he doesn\'t own. The cover reads "BRUTE OF THE WEEK".',
    choices: [
      { label: 'Do the shoot ($200)', fx: [{ cash: -200 }, { pop: 'w', amt: 8 }, { fans: 60 }] },
      { label: 'Sell the editor ringside photos instead', fx: [{ cash: 100 }, { fans: 30 }] },
      { label: 'Decline, protect kayfabe', fx: [{ rep: 0 }] }
    ] },

  { id: 'radio_dj_angle', title: 'The Morning DJ Wants In', weight: 3,
    when: { minDay: 20, tier: [0, 3], need: [] },
    text: 'A drive-time radio DJ in {town} offers to plug your shows daily if you let him "slap a heel on air". He claims to have a black belt. He has a sticker.',
    choices: [
      { label: 'Do the angle', fx: [{ chance: 0.5, then: [{ fans: 100 }, { heat: 'w', amt: 10 }], else: [{ injure: 'w', days: 3 }, { scandal: 3 }] }] },
      { label: 'Trade ads for radio time ($50)', fx: [{ cash: -50 }, { fans: 60 }] },
      { label: 'Pass', fx: [{ rep: 0 }] }
    ] },

  { id: 'action_figure_deal', title: 'A Toy Company Calls', weight: 2,
    when: { minDay: 500, tier: [4, 5], need: ['champ'], years: [1985, 1989] },
    text: 'A toy company wants rubber action figures of {w}, with "kung-fu grip". Royalties would be small, but the checks will keep arriving. The figure\'s head looks suspiciously like a watermelon.',
    choices: [
      { label: 'Sign the licensing deal', fx: [{ cash: 2500 }, { fans: 200 }, { pop: 'w', amt: 8 }] },
      { label: 'Haggle for a bigger cut', fx: [{ chance: 0.5, then: [{ cash: 5000 }], else: [{ cash: 500 }] }] },
      { label: 'Pass', fx: [{ rep: 0 }] }
    ] },

  { id: 'charity_show', title: 'A Charity Wants a Benefit Show', weight: 2,
    when: { minDay: 40, tier: [1, 4], need: [] },
    text: 'The Lions Club wants a benefit show for the volunteer fire department. They have a hall, a bake sale, and a mayor who will "referee" if there is a robe in his size.',
    choices: [
      { label: 'Donate the show', fx: [{ cash: -300 }, { rep: 6 }, { fans: 100 }, { scandal: -4 }] },
      { label: 'Run it for a split', fx: [{ cash: 150 }, { rep: 2 }, { fans: 40 }] },
      { label: 'Decline', fx: [{ rep: -2 }] }
    ] },

  { id: 'politician_photo', title: 'A Politician Wants a Photo-Op', weight: 2,
    when: { minDay: 90, tier: [2, 5], need: [] },
    text: 'The state senator, who is two points down in the polls, requests ringside seats and a photo with the champion. He promises "a good word with the commission" if you throw in a belt for his campaign manager.',
    choices: [
      { label: 'Give him the seats', fx: [{ cash: -100 }, { scandal: -5 }, { rep: 2 }] },
      { label: 'Book him as a special referee', fx: [{ chance: 0.5, then: [{ fans: 150 }, { rep: 5 }, { scandal: -6 }], else: [{ rep: -4 }, { scandal: 6 }] }] },
      { label: 'Say no', fx: [{ rep: 0 }, { chance: 0.3, then: [{ scandal: 5 }], else: [] }] }
    ] },

  { id: 'video_deal', title: 'Videotape Distribution', weight: 2,
    when: { minDay: 300, tier: [2, 5], need: ['tv'], years: [1983, 1989] },
    text: 'A man from a video distribution company in a canary-yellow suit offers $2,500 for the rights to your best matches on VHS. "Wrestling fans love tape," he says, and sneezes into his mustache.',
    choices: [
      { label: 'Take the money', fx: [{ cash: 2500 }, { fans: 50 }] },
      { label: 'Split the profits', fx: [{ chance: 0.5, then: [{ cash: 5000 }, { fans: 100 }], else: [{ cash: 500 }] }] },
      { label: 'Pass, protect the secrets', fx: [{ rep: 1 }] }
    ] },

  // ---- Invader-era and alliance events
  { id: 'invader_buyout', title: 'The Invader Makes an Offer', weight: 3,
    when: { minDay: 365, tier: [3, 5], need: [], years: [1984, 1989] },
    text: '{owner} calls from New York with a smooth voice and a very large number. He wants your TV slot, your tape library and "your best three boys". He will not say what happens if you refuse. He does not need to.',
    choices: [
      { label: 'Sell your TV slot ($8,000)', fx: [{ cash: 8000 }, { fans: -300 }, { rep: -6 }, { flag: 'soldTV' }] },
      { label: 'Refuse and fight', fx: [{ rep: 5 }, { fans: 100 }, { chance: 0.4, then: [{ cash: -3000 }], else: [] }] },
      { label: 'Negotiate a talent swap', fx: [{ chance: 0.5, then: [{ cash: 3000 }, { locker: -3 }], else: [{ rep: -3 }] }] }
    ] },

  { id: 'invader_raids_star', title: 'A Star Gets a Phone Call', weight: 4,
    when: { minDay: 365, tier: [2, 5], need: ['wrestler'], years: [1984, 1989] },
    text: 'The invader\'s recruiter, a polite man in a slim tie, has phoned {w} twice this week. He is offering a flat guarantee, a pension plan and a "national spotlight". {w} left the phone off the hook for you to find.',
    choices: [
      { label: 'Match the offer ($300/week)', fx: [{ cash: -300 }, { loyalty: 'w', amt: 12 }, { morale: 'w', amt: 8 }] },
      { label: 'Appeal to loyalty', fx: [{ chance: 0.4, then: [{ loyalty: 'w', amt: 15 }], else: [{ quit: 'w' }] }] },
      { label: 'Let him go and sell his contract', fx: [{ quit: 'w' }, { cash: 1500 }, { locker: -6 }] }
    ] },

  { id: 'invader_buys_tv', title: 'Your TV Slot Is Sold', weight: 3,
    when: { minDay: 365, tier: [2, 5], need: ['tv'], years: [1984, 1989] },
    text: 'The station manager calls: the invader offered double your fee to take the Saturday slot. You have thirty days to match or move to 7:30 a.m., between a cartoon and a farm report.',
    choices: [
      { label: 'Match the offer ($1,500)', fx: [{ cash: -1500 }, { rep: 4 }] },
      { label: 'Take the early slot', fx: [{ rep: -6 }, { fans: -150 }] },
      { label: 'Buy radio time instead', fx: [{ cash: -300 }, { fans: -60 }, { rep: -2 }] }
    ] },

  { id: 'alliance_champ_tour', title: 'The Champion Visits', weight: 3,
    when: { minDay: 90, tier: [2, 5], need: [] },
    text: 'The alliance champion rolls into {town} on a Greyhound, with a battered briefcase and a belt that costs more than his car. He demands a guarantee, a limousine and "a proper steak". The crowd loves him.',
    choices: [
      { label: 'Pay his guarantee ($1,500)', fx: [{ cash: -1500 }, { fans: 250 }, { rep: 6 }] },
      { label: 'Short his guarantee', fx: [{ cash: -800 }, { fans: 150 }, { scandal: 5 }, { rep: -2 }] },
      { label: 'Book a local hero to beat him by DQ', fx: [{ cash: -1000 }, { fans: 200 }, { rep: 8 }, { scandal: 3 }] }
    ] },

  { id: 'alliance_vote', title: 'The Alliance Meeting', weight: 2,
    when: { minDay: 120, tier: [2, 5], need: [] },
    text: 'The alliance holds its annual meeting in a motel conference room with a coffee urn and a rumor that someone is selling out. You are asked to vote on dues. Everyone is looking at the man with the big briefcase.',
    choices: [
      { label: 'Vote for higher dues', fx: [{ cash: -300 }, { rep: 4 }] },
      { label: 'Vote against, threaten to leave', fx: [{ rep: -2 }, { chance: 0.4, then: [{ scandal: 4 }], else: [] }] },
      { label: 'Skip it and go to the bar', fx: [{ rep: -4 }, { scandal: 2 }] }
    ] },

  { id: 'fans_trash_poster', title: 'The Poster Prints a Typo', weight: 3,
    when: { minDay: 0, tier: [0, 3], need: [] },
    text: 'The poster for {town} reads "Tonight: THE GREATEST WRESTLNG SHOW EVER" and spells your main-event star\'s name with two Ls too many. The print shop says they "can fix it next week".',
    choices: [
      { label: 'Reprint ($80)', fx: [{ cash: -80 }] },
      { label: 'Leave it and call it an angle', fx: [{ chance: 0.5, then: [{ fans: 40 }], else: [{ rep: -2 }, { fans: -20 }] }] },
      { label: 'Write the fix by hand', fx: [{ cash: -10 }, { rep: 1 }] }
    ] },

  { id: 'local_hero_cameo', title: 'The Hometown Hero Wants In', weight: 3,
    when: { minDay: 30, tier: [0, 3], need: [] },
    text: 'The high-school football star from {town}, a boy with a jaw like a gravestone, says he would like to "do one match" against a heel. His coach is watching from the bleachers with a stopwatch.',
    choices: [
      { label: 'Book it ($150)', fx: [{ cash: -150 }, { fans: 150 }, { rep: 3 }, { chance: 0.2, then: [{ injure: 'w', days: 5 }], else: [] }] },
      { label: 'Give him a manager role', fx: [{ cash: -50 }, { fans: 70 }] },
      { label: 'Turn him down', fx: [{ rep: -1 }] }
    ] },

  { id: 'heel_wants_babyface', title: 'He Wants to Turn Face', weight: 2,
    when: { minDay: 120, tier: [1, 5], need: ['heel'] },
    text: '{w} has noticed that kids ask for his autograph and mothers pull their sons away. He thinks it\'s time to be a hero. He has even practiced a smile.',
    choices: [
      { label: 'Let him turn', fx: [{ turn: 'w' }, { chance: 0.5, then: [{ pop: 'w', amt: 15 }], else: [{ heat: 'w', amt: -10 }] }] },
      { label: 'Keep him a heel', fx: [{ morale: 'w', amt: -8 }, { loyalty: 'w', amt: -5 }] },
      { label: 'Do it as a swerve on TV', fx: [{ turn: 'w' }, { fans: 90 }, { rep: 3 }] }
    ] },

  { id: 'crowd_throws_things', title: 'Beer Cans and Batteries', weight: 3,
    when: { minDay: 20, tier: [1, 4], need: ['heel'] },
    text: '{w} is so good at being hated that a rain of beer cans and a D-cell battery fall on the ring in {town}. One can hit the ref. One battery hits the manager. One can rolled back at the crowd.',
    choices: [
      { label: 'Stop the show and warn the crowd', fx: [{ rep: -2 }, { heat: 'w', amt: 8 }] },
      { label: 'Keep going and duck', fx: [{ heat: 'w', amt: 14 }, { chance: 0.2, then: [{ injure: 'w', days: 4 }], else: [] }] },
      { label: 'Hire security ($100)', fx: [{ cash: -100 }, { rep: 2 }] }
    ] },

  { id: 'ring_announcer_drunk', title: 'The Ring Announcer Is Hammered', weight: 2,
    when: { minDay: 20, tier: [0, 4], need: [] },
    text: 'The ring announcer introduces the main event as "{w2} versus the Reverend Louis Pasteur". He introduces the Reverend as "a very distinguished milk." The crowd loves it. Your lawyer does not.',
    choices: [
      { label: 'Fire him', fx: [{ cash: -20 }, { locker: -2 }] },
      { label: 'Keep him, he\'s a hit', fx: [{ fans: 40 }, { rep: 1 }] },
      { label: 'Replace him with a local radio guy', fx: [{ cash: -40 }, { fans: 20 }, { rep: 1 }] }
    ] },

  { id: 'big_gate_windfall', title: 'A Lucky Night', weight: 2,
    when: { minDay: 20, tier: [0, 5], need: [] },
    text: 'The weather is perfect, the rival is closed, the crowd is rowdy and the concession stand sells out of hot dogs in forty minutes. The gate is better than anyone has any right to expect.',
    choices: [
      { label: 'Pay the boys a bonus ($300)', fx: [{ cash: -300 }, { locker: 8 }, { morale: 'w', amt: 6 }] },
      { label: 'Bank it', fx: [{ cash: 600 }] },
      { label: 'Spend it on promotion ($400)', fx: [{ cash: -400 }, { fans: 120 }, { rep: 3 }] }
    ] },

  { id: 'weather_flood', title: 'The River Floods the Hall', weight: 2,
    when: { minDay: 40, tier: [1, 3], need: [] },
    text: 'A spring flood fills the basement of the {town} hall two feet deep. The ring is fine; the beer, the programs and the ring-boys\' lunch are floating toward the exit.',
    choices: [
      { label: 'Run the show anyway', fx: [{ cash: -150 }, { chance: 0.5, then: [{ rep: 5 }, { fans: 60 }], else: [{ injure: 'w', days: 4 }] }] },
      { label: 'Postpone', fx: [{ cash: -250 }, { rep: -2 }] },
      { label: 'Move to the high school', fx: [{ cash: -120 }, { fans: -20 }] }
    ] },

  { id: 'old_champ_comeback', title: 'The Old Champion Wants One More Night', weight: 2,
    when: { minDay: 60, tier: [1, 5], need: [] },
    text: 'A grey-haired former champion, paunchy, stiff and legendary, turns up at {town} asking for one more match. The old fans will weep. The new boys will wince. His knees make a noise like a screen door.',
    choices: [
      { label: 'Book the comeback ($400)', fx: [{ cash: -400 }, { fans: 200 }, { rep: 6 }, { chance: 0.25, then: [{ injure: 'w', days: 14 }], else: [] }] },
      { label: 'Give him a manager role', fx: [{ cash: -100 }, { fans: 70 }, { rep: 2 }] },
      { label: 'Pass', fx: [{ locker: 1 }] }
    ] },

  { id: 'secret_promoter_loan', title: 'A Banker Likes Your Numbers', weight: 2,
    when: { minDay: 60, tier: [1, 4], need: [] },
    text: 'The loan officer at {town}\'s First National says you have "an interesting cash flow". He offers $5,000 at an interest rate that has its own gravity. He asks for a ringside seat for his wife.',
    choices: [
      { label: 'Take the loan', fx: [{ cash: 5000 }, { flag: 'bankLoan' }, { scandal: 1 }] },
      { label: 'Take half', fx: [{ cash: 2500 }, { flag: 'bankLoan' }] },
      { label: 'Decline', fx: [{ rep: 1 }] }
    ] },

  { id: 'ad_campaign_flyers', title: 'Flyers on Every Windshield', weight: 3,
    when: { minDay: 0, tier: [0, 2], need: [] },
    text: 'A high-school kid offers to put flyers on every windshield in {town} for ten dollars and a ticket. He also offers to tell his friends. His friends have a lot of friends.',
    choices: [
      { label: 'Hire him', fx: [{ cash: -10 }, { fans: 40 }] },
      { label: 'Hire four of them', fx: [{ cash: -40 }, { fans: 120 }, { chance: 0.2, then: [{ scandal: 3 }], else: [] }] },
      { label: 'Do it yourself', fx: [{ fans: 15 }, { locker: -1 }] }
    ] },

  { id: 'wrestler_hitchhiker', title: 'A Wrestler Hitchhikes to the Show', weight: 2,
    when: { minDay: 30, tier: [0, 3], need: ['wrestler'] },
    text: '{w}\'s car broke down outside {town}. He arrives on the back of a tractor with a cooler of beer and a gimmick for the night: "The Hay-Bale Hustler". The crowd approves. The tractor owner wants a ticket.',
    choices: [
      { label: 'Run with it', fx: [{ pop: 'w', amt: 6 }, { fans: 40 }] },
      { label: 'Scold him for being late', fx: [{ morale: 'w', amt: -5 }] },
      { label: 'Pay for a new transmission ($300)', fx: [{ cash: -300 }, { loyalty: 'w', amt: 10 }] }
    ] },

  { id: 'locker_room_prayer', title: 'The Locker Room Gets Religion', weight: 2,
    when: { minDay: 60, tier: [0, 4], need: ['wrestler'] },
    text: '{w} has "found the Lord" after a close call on the interstate and now holds prayer circles before the show. Half the room loves it; the other half wants him to stop praying for their opponents.',
    choices: [
      { label: 'Let him lead the prayer', fx: [{ locker: 4 }, { morale: 'w', amt: 6 }] },
      { label: 'Ask him to keep it private', fx: [{ morale: 'w', amt: -6 }] },
      { label: 'Book him as a preacher gimmick', fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 15 }, { fans: 60 }], else: [{ scandal: 5 }, { rep: -3 }] }] }
    ] },

  { id: 'kid_sidekick', title: 'A Kid Wants to Be the Mascot', weight: 2,
    when: { minDay: 10, tier: [0, 3], need: ['face'] },
    text: 'A nine-year-old with a missing front tooth and a hand-made championship belt follows {w} from town to town. Kids love it, mothers love it, and the kid is lighter than the ring bell.',
    choices: [
      { label: 'Give him a bit part', fx: [{ pop: 'w', amt: 8 }, { fans: 60 }] },
      { label: 'Give him a job selling programs', fx: [{ cash: 20 }, { fans: 20 }] },
      { label: 'Send him home', fx: [{ rep: -1 }] }
    ] },

  // =====================================================================
  //  V2 EVENTS (appended). Underworld, national era, wrestler/manager seats.
  //  Effect keys: legal{press,commission,feds,irs} mob vice loan die retire jail chain npc money push (+ v1 keys).
  // =====================================================================

  // ===================== LOAN SHARK CHAIN =====================
  { id: 'shark_offer', title: `A Friendly Man With an Envelope`, weight: 3,
    when: { minDay: 20, tier: [0, 5], need: ['seat:promoter'] },
    text: `The box office is empty, the ring truck needs tires and the bank has stopped returning calls. A man who sells "pipe supplies" slides into your booth at the diner and says, quietly, that money is available. He says it like a wedding toast.`,
    choices: [
      { label: `Borrow $4,000 from {npc:dewey_tolliver} (3%/wk)`, fx: [{ cash: 4000 }, { loan: { lender: 'shark_dewey', amt: 4000 } }, { npc: 'dewey_tolliver', amt: 5 }, { flag: 'sharkDebt' }, { chain: 'shark_first_reminder', days: 21 }] },
      { label: `Borrow $12,000 from {npc:nicky_plumber} (5%/wk)`, fx: [{ cash: 12000 }, { loan: { lender: 'shark_nicky', amt: 12000 } }, { mob: 6 }, { flag: 'sharkDebt' }, { chain: 'shark_first_reminder', days: 21 }] },
      { label: `Try the bank first`, fx: [{ chance: 0.5, then: [{ cash: 3000 }, { loan: { lender: 'bank', amt: 3000 } }], else: [{ rep: -1 }] }] },
      { label: `Walk away`, fx: [{ locker: -1 }] }
    ] },

  { id: 'shark_first_reminder', title: `A Polite Reminder`, weight: 1,
    when: { minDay: 20, tier: [0, 6], need: ['loan'], reqFlag: 'sharkDebt' },
    text: `A nephew in a velour tracksuit buys a program, finds you in the dressing room and says, "Uncle wanted to say hello." He stays an hour, eats your sandwich, and counts every wrestler by name. Nobody is smiling who is not paid to.`,
    choices: [
      { label: `Pay a chunk now ($2,000)`, fx: [{ cash: -2000 }, { npc: 'dewey_tolliver', amt: 4 }, { mob: 3 }] },
      { label: `Ask for an extension`, fx: [{ chance: 0.5, then: [{ npc: 'dewey_tolliver', amt: -2 }], else: [{ flag: 'sharkMissed' }, { chain: 'shark_enforcers', days: 9 }] }] },
      { label: `Stall him with tickets`, fx: [{ cash: -80 }, { flag: 'sharkMissed' }, { chain: 'shark_enforcers', days: 12 }] }
    ] },

  { id: 'shark_enforcers', title: `The Legs Are the First Thing to Go`, weight: 1,
    when: { minDay: 20, tier: [0, 6], need: ['loan', 'wrestler'], reqFlag: 'sharkMissed' },
    text: `Two large men corner {w} in the parking lot behind {town} and explain, with a tire iron, that his boss owes money to a friend. They are very specific about {w}'s knees. The ring doctor later describes the swelling as "a Pontiac".`,
    choices: [
      { label: `Pay it all now ($3,500)`, fx: [{ cash: -3500 }, { injure: 'w', days: 14 }, { loyalty: 'w', amt: -4 }, { mob: 4 }] },
      { label: `Hide {w} for two weeks`, fx: [{ miss: 'w', days: 14 }, { injure: 'w', days: 21 }, { npc: 'dewey_tolliver', amt: -8 }, { flag: 'sharkWar' }, { chain: 'shark_arson', days: 14 }] },
      { label: `Call the sheriff`, fx: [{ chance: 0.4, then: [{ legal: { press: 5 } }, { npc: 'dewey_tolliver', amt: -10 }], else: [{ injure: 'w', days: 30 }, { scandal: 6 }, { flag: 'sharkWar' }, { chain: 'shark_arson', days: 10 }] }] }
    ] },

  { id: 'shark_arson', title: `The Office Burns at Night`, weight: 1,
    when: { minDay: 20, tier: [0, 6], reqFlag: 'sharkWar' },
    text: `You get the call at 3 a.m.: the booking office is on fire. The firemen salvage a safe, a lamp and the bar. A matchbook with a pipe-supply logo is found on the stairwell, and the fire marshal pretends not to see it.`,
    choices: [
      { label: `Rebuild and pay what is owed ($4,000)`, fx: [{ cash: -4000 }, { mob: 5 }, { legal: { irs: 4 } }] },
      { label: `File the insurance claim`, fx: [{ cash: 2500 }, { legal: { irs: 6, feds: 5 } }, { scandal: 4 }] },
      { label: `Burn something of his`, fx: [{ chance: 0.35, then: [{ mob: -15 }, { rep: 4 }, { npc: 'ray_calloway', amt: 5 }], else: [{ jail: 'w', days: 5 }, { scandal: 10 }, { mob: -25 }] }] }
    ] },

  { id: 'shark_pay_off_party', title: `The Loan Shark Throws You a Party`, weight: 2,
    when: { minDay: 90, tier: [0, 6], need: ['loan', 'seat:promoter'] },
    text: `You finally pay off the last of the book and Nicky invites you to a restaurant with no menu. He kisses both your cheeks and says, "You are a man of honor." He then says he'd like a favour someday, which is the first honest thing he has said all year.`,
    choices: [
      { label: `Accept the favour`, fx: [{ mob: 12 }, { npc: 'nicky_plumber', amt: 12 }, { flag: 'ownsFavour' }] },
      { label: `Pay a little extra to clear the slate ($1,000)`, fx: [{ cash: -1000 }, { mob: 4 }, { npc: 'nicky_plumber', amt: 3 }] },
      { label: `Leave at dessert`, fx: [{ npc: 'nicky_plumber', amt: -6 }, { mob: -4 }] }
    ] },

  { id: 'shark_wants_nephew_pushed', title: `Interest Forgiven, Nephew Included`, weight: 2,
    when: { minDay: 30, tier: [1, 5], need: ['loan', 'wrestler', 'seat:promoter'] },
    text: `{npc:nicky_plumber} offers to forgive two weeks of interest if you will book his nephew Anthony, 5'7" and 260 pounds, as the number-one contender. Anthony cannot do a pushup. He can do a very convincing eye-poke.`,
    choices: [
      { label: `Book the nephew`, fx: [{ loan: { lender: 'shark_nicky', amt: -2000 } }, { mob: 8 }, { rep: -4 }, { locker: -5 }] },
      { label: `Give him a job selling programs`, fx: [{ mob: 3 }, { cash: -50 }] },
      { label: `Refuse politely`, fx: [{ mob: -8 }, { npc: 'nicky_plumber', amt: -6 }] }
    ] },

  { id: 'shark_collects_gate', title: `Collector in the Box Office`, weight: 2,
    when: { minDay: 40, tier: [2, 5], need: ['loan', 'seat:promoter'] },
    text: `A very polite man sits next to your ticket seller all night with a clipboard. At closing he counts the cash, writes a figure, and takes exactly the amount on the paper. "Interest," he says. "Plus a service fee."`,
    choices: [
      { label: `Let it happen`, fx: [{ cash: -1500 }, { mob: 2 }] },
      { label: `Hide half the take`, fx: [{ chance: 0.5, then: [{ cash: 800 }, { legal: { irs: 4 } }], else: [{ cash: -2500 }, { injure: 'w', days: 7 }, { mob: -8 }] }] },
      { label: `Throw him out with the ushers`, fx: [{ scandal: 5 }, { mob: -12 }, { chain: 'shark_enforcers', days: 7 }, { flag: 'sharkMissed' }] }
    ] },

  { id: 'bank_loan_offer', title: `The Banker With a Frown`, weight: 3,
    when: { minDay: 30, tier: [1, 5], need: ['seat:promoter'] },
    text: `Mr. Pettibone, vice president of First Citizens Savings & Loan, has seen your TV show and, against all odds, enjoyed it. He will advance money at 1% a week if you promise there will be no scandals. He asks about your "reputation". You say it is excellent.`,
    choices: [
      { label: `Take $5,000 at 1%`, fx: [{ cash: 5000 }, { loan: { lender: 'bank', amt: 5000 } }] },
      { label: `Take $2,000 and look respectable`, fx: [{ cash: 2000 }, { loan: { lender: 'bank', amt: 2000 } }, { rep: 1 }] },
      { label: `Decline`, fx: [{ locker: 1 }] }
    ] },

  { id: 'credit_union_favor', title: `The Credit Union Wants a Word`, weight: 2,
    when: { minDay: 60, tier: [1, 5], need: ['seat:promoter'] },
    text: `Local 118's credit union will lend you money at 1.5% a week as a "friend of the local". All they want is a union stagehand quota at every show and a front-row table for the steward's family. You are not sure what a stagehand is for.`,
    choices: [
      { label: `Borrow $3,500`, fx: [{ cash: 3500 }, { loan: { lender: 'credit_union', amt: 3500 } }, { locker: -2 }] },
      { label: `Borrow $1,500`, fx: [{ cash: 1500 }, { loan: { lender: 'credit_union', amt: 1500 } }] },
      { label: `Decline`, fx: [{ legal: { commission: 1 } }] }
    ] },

  { id: 'loan_roll_over', title: `Roll It Over, Pal`, weight: 2,
    when: { minDay: 50, tier: [1, 6], need: ['loan'] },
    text: `{npc:miss_odessa} sends a ham, a card and an invitation to "consolidate". She would like to roll your debts into a single, lovely note at 4% a week with a cooler house on the title. You read the card. It says "Hope".`,
    choices: [
      { label: `Roll it into a new $6,000 note`, fx: [{ cash: 6000 }, { loan: { lender: 'shark_odessa', amt: 6000 } }, { npc: 'miss_odessa', amt: 4 }] },
      { label: `Pay down the old note ($1,500)`, fx: [{ cash: -1500 }, { npc: 'miss_odessa', amt: 3 }] },
      { label: `Burn the card`, fx: [{ npc: 'miss_odessa', amt: -6 }, { flag: 'sharkMissed' }] }
    ] },

  { id: 'wrestler_owes_shark', title: `{w} Owes a Man Money`, weight: 2,
    when: { minDay: 40, tier: [0, 5], need: ['wrestler', 'vice:gamble'] },
    text: `{w} lost a week's pay on a Tuesday-night football game and two more weeks on a Thursday-night comeback. Now a man from {npc:chico_ybarra}'s lot has been calling the dressing room. {w} wants an advance, a loan or a good hiding place.`,
    choices: [
      { label: `Advance him $800`, fx: [{ cash: -800 }, { loyalty: 'w', amt: 10 }, { vice: 'w', key: 'gamble', amt: 3 }] },
      { label: `Introduce him to the bank`, fx: [{ loan: { lender: 'bank', amt: 1000 } }, { cash: 1000 }, { loyalty: 'w', amt: 4 }] },
      { label: `Tell him to run`, fx: [{ miss: 'w', days: 14 }, { loyalty: 'w', amt: -12 }, { chain: 'shark_enforcers', days: 20 }, { flag: 'sharkMissed' }] }
    ] },

  { id: 'shark_wants_co_promoter', title: `A Silent Partner Wants In`, weight: 2,
    when: { minDay: 90, tier: [3, 6], need: ['loan', 'seat:promoter'], years: [1982, 1989] },
    text: `{npc:nicky_plumber} visits your office with a pastry box and a lawyer. He will cancel the entire note in exchange for twenty percent of the company. "A silent partner," says the lawyer. "A very quiet one," says Nicky. The pastry box is suspiciously heavy.`,
    choices: [
      { label: `Sign: cancel the debt`, fx: [{ loan: { lender: 'shark_nicky', amt: -10000 } }, { mob: 15 }, { npc: 'nicky_plumber', amt: 10 }, { flag: 'mobPartner' }] },
      { label: `Counter-offer: ten percent`, fx: [{ chance: 0.5, then: [{ loan: { lender: 'shark_nicky', amt: -5000 } }, { mob: 8 }], else: [{ mob: -10 }, { injure: 'w', days: 10 }] }] },
      { label: `Say no`, fx: [{ mob: -15 }, { flag: 'sharkWar' }, { chain: 'shark_arson', days: 12 }] }
    ] },

  { id: 'shark_gone_to_jail', title: `The Debt Collector Is Indicted`, weight: 1,
    when: { minDay: 90, tier: [2, 6], need: ['loan'], years: [1983, 1989] },
    text: `The morning paper says {npc:dewey_tolliver} was arrested at a diner and charged with every verb in the legal dictionary. His ledger has been "misplaced". Your note, at the moment, appears to belong to nobody. You stare at the headline and feel a sunshiny, dangerous joy.`,
    choices: [
      { label: `Stop paying`, fx: [{ chance: 0.6, then: [{ loan: { lender: 'shark_dewey', amt: -3000 } }, { mob: -3 }], else: [{ mob: -15 }, { injure: 'w', days: 14 }] }] },
      { label: `Keep paying, quietly`, fx: [{ cash: -500 }, { mob: 4 }] },
      { label: `Send flowers to the jail`, fx: [{ cash: -60 }, { npc: 'dewey_tolliver', amt: 6 }] }
    ] },

  // ===================== PILL DOCTOR / STEROIDS =====================
  { id: 'ring_doc_candy_man', title: `The Candy Man Opens His Bag`, weight: 3,
    when: { minDay: 30, tier: [0, 5], need: ['wrestler'] },
    text: `{npc:doc_voss} sets his black bag on the training table and the boys line up like kids at an ice-cream truck. Yellow pills for the drive, blue ones for sleeping, a white one for "the knee". He asks only for a small fee and a signed program.`,
    choices: [
      { label: `Put him on the payroll ($350/mo)`, fx: [{ npc: 'doc_voss', amt: 10 }, { cash: -350 }, { morale: 'w', amt: 6 }, { vice: 'w', key: 'pills', amt: 4 }] },
      { label: `Let the boys decide`, fx: [{ vice: 'w', key: 'pills', amt: 5 }, { locker: 2 }] },
      { label: `Throw him out`, fx: [{ npc: 'doc_voss', amt: -8 }, { locker: -4 }] }
    ] },

  { id: 'steroid_offer_before_push', title: `A Big Push Needs a Bigger Chest`, weight: 3,
    when: { minDay: 90, tier: [2, 5], need: ['wrestler'], years: [1983, 1989] },
    text: `You are planning to give {w} the main-event push, and the doctor sees the same thing you do: a good wrestler with a mediocre physique. "I have something for the shoulders," he whispers. It's a vial, a needle and a promise.`,
    choices: [
      { label: `Start the "vitamin program" ($220/wk)`, fx: [{ cash: -220 }, { vice: 'w', key: 'roids', amt: 8 }, { stat: 'w', key: 'looks', amt: 6 }, { npc: 'doc_esteban', amt: 8 }, { legal: { feds: 2 } }] },
      { label: `Tell him to lift and eat`, fx: [{ stat: 'w', key: 'str', amt: 2 }, { morale: 'w', amt: -3 }] },
      { label: `Give the push to someone bigger`, fx: [{ push: 'w', amt: -8 }, { loyalty: 'w', amt: -6 }] }
    ] },

  { id: 'roid_rage_dressing_room', title: `Roid Rage in the Dressing Room`, weight: 3,
    when: { minDay: 120, tier: [2, 5], need: ['wrestler', 'vice:roids'], years: [1984, 1989] },
    text: `{w} swallows a plate of bacon, throws it at a wall and then throws a small wrestler named Vern through a cooler. His eyes are the size of dinner plates and his forehead has a vein like a garden hose.`,
    choices: [
      { label: `Fine him $500`, fx: [{ cash: 500 }, { morale: 'w', amt: -8 }, { vice: 'w', key: 'temper', amt: 4 }] },
      { label: `Send him to cool off`, fx: [{ miss: 'w', days: 5 }, { loyalty: 'w', amt: -3 }, { locker: 2 }] },
      { label: `Book it as a shoot angle`, fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 20 }, { fans: 90 }], else: [{ scandal: 8 }, { legal: { commission: 3 } }] }] }
    ] },

  { id: 'motel_unresponsive', title: `Found in Room 114`, weight: 2,
    when: { minDay: 120, tier: [1, 5], need: ['wrestler', 'vice:pills'] },
    text: `The motel maid, a woman named Lurleen, cannot wake {w}. There are four orange bottles on the nightstand, half a bottle of rye, and a Gideon Bible open to Revelation. An ambulance siren howls. The press is already outside.`,
    choices: [
      { label: `Pay for the hospital ($1,800)`, fx: [{ cash: -1800 }, { injure: 'w', days: 21 }, { loyalty: 'w', amt: 18 }, { vice: 'w', key: 'pills', amt: -8 }] },
      { label: `Leave quietly before the cops arrive`, fx: [{ chance: 0.5, then: [{ die: 'w' }, { scandal: 18 }, { legal: { press: 10 } }], else: [{ injure: 'w', days: 14 }, { scandal: 8 }, { loyalty: 'w', amt: -15 }] }] },
      { label: `Call a friendly doctor`, fx: [{ npc: 'doc_voss', amt: 5 }, { cash: -900 }, { legal: { press: 3 } }] }
    ] },

  { id: 'pill_overdose_ring_bus', title: `A Long, Quiet Bus Ride`, weight: 2,
    when: { minDay: 150, tier: [1, 5], need: ['wrestler', 'vice:pills'], years: [1982, 1989] },
    text: `Somewhere between {town} and the next date, the whole bus realizes {w} is not snoring. The driver pulls over on the shoulder, a trucker comes running, and somebody finds a bottle labeled "for pain". The label has {npc:doc_voss}'s name in a very neat hand.`,
    choices: [
      { label: `Rush him to the ER ($1,200)`, fx: [{ cash: -1200 }, { injure: 'w', days: 14 }, { loyalty: 'w', amt: 16 }, { vice: 'w', key: 'pills', amt: -10 }] },
      { label: `Prop him up and drive on`, fx: [{ chance: 0.45, then: [{ die: 'w' }, { scandal: 20 }], else: [{ injure: 'w', days: 21 }, { loyalty: 'w', amt: -20 }, { locker: -6 }] }] },
      { label: `Call the doctor from a payphone`, fx: [{ npc: 'doc_voss', amt: 6 }, { cash: -600 }, { injure: 'w', days: 10 }] }
    ] },

  { id: 'steroid_subpoena', title: `A Federal Subpoena in the Mail`, weight: 3,
    when: { minDay: 200, tier: [2, 6], need: ['seat:promoter'], years: [1987, 1989] },
    text: `A woman in a gray suit hands you an envelope outside the arena. The envelope says "Grand Jury" and mentions {npc:doc_esteban} and a good many prescription records. She has the smile of a woman who has already read your payroll.`,
    choices: [
      { label: `Hire {npc:marvin_fishkind}`, fx: [{ cash: -2500 }, { npc: 'marvin_fishkind', amt: 8 }, { legal: { feds: -6 } }] },
      { label: `Cooperate (and name a few names)`, fx: [{ legal: { feds: -10, press: 4 } }, { locker: -10 }, { npc: 'fed_kessler', amt: 10 }] },
      { label: `Burn the files`, fx: [{ chance: 0.4, then: [{ legal: { feds: -4 } }], else: [{ legal: { feds: 18 } }, { scandal: 12 }] }] },
      { label: `Flee to the next territory`, fx: [{ rep: -6 }, { fans: -120 }, { legal: { feds: 6 } }] }
    ] },

  { id: 'doctor_arrested', title: `The Ringside Doctor Is Arrested`, weight: 2,
    when: { minDay: 180, tier: [2, 6], need: ['seat:promoter'], years: [1986, 1989] },
    text: `{npc:doc_penrod} is led out of an arena in handcuffs, still holding his stethoscope. A television crew catches it all. By midnight, every wrestler on the roster is a little hungrier and a good deal more worried.`,
    choices: [
      { label: `Distance yourself loudly`, fx: [{ scandal: -4 }, { npc: 'doc_penrod', amt: -15 }, { locker: -3 }] },
      { label: `Quietly pay his bail ($2,000)`, fx: [{ cash: -2000 }, { npc: 'doc_penrod', amt: 15 }, { legal: { feds: 4 } }] },
      { label: `Call a clean doctor`, fx: [{ cash: -300 }, { rep: 2 }, { legal: { commission: -2 } }] }
    ] },

  { id: 'steroid_side_effects', title: `The Side Effects Are Called "Side Effects"`, weight: 3,
    when: { minDay: 100, tier: [1, 5], need: ['wrestler', 'vice:roids'] },
    text: `{w} is bigger than ever, but his voice cracks, his temper has gone feral, his back is a field of pimples and he cannot stop crying at a country song. He thinks it is a phase. The doctor says it is the program.`,
    choices: [
      { label: `Stop the cycle`, fx: [{ vice: 'w', key: 'roids', amt: -10 }, { stat: 'w', key: 'looks', amt: -4 }, { morale: 'w', amt: -5 }] },
      { label: `Double the dose`, fx: [{ vice: 'w', key: 'roids', amt: 10 }, { stat: 'w', key: 'str', amt: 4 }, { injure: 'w', days: 12 }] },
      { label: `Send him to a real doctor ($500)`, fx: [{ cash: -500 }, { vice: 'w', key: 'roids', amt: -5 }, { loyalty: 'w', amt: 8 }] }
    ] },

  { id: 'painkiller_habit', title: `Chiropractors in a Cup`, weight: 3,
    when: { minDay: 90, tier: [1, 5], need: ['wrestler'] },
    text: `{w}'s back is an accordion, his shoulder is a fist, and he is on the road every night. The little white tablets turn the pain into a distant radio. He offers you one "for the headache".`,
    choices: [
      { label: `Take one`, fx: [{ vice: 'w', key: 'pills', amt: 3 }, { locker: 1 }] },
      { label: `Pay for real therapy ($600)`, fx: [{ cash: -600 }, { morale: 'w', amt: 4 }, { loyalty: 'w', amt: 6 }] },
      { label: `Tell him to tough it out`, fx: [{ morale: 'w', amt: -6 }, { vice: 'w', key: 'pills', amt: 2 }] }
    ] },

  { id: 'coke_connection_offer', title: `A Friend Has Something for the Third Act`, weight: 3,
    when: { minDay: 150, tier: [2, 6], need: ['wrestler'], years: [1983, 1989] },
    text: `A man in a silk shirt tells {w} in the arena parking lot that he has a "tiny bag of sunshine" and a deal for the whole roster. His watch is bigger than {w}'s paycheck. {npc:ray_calloway} nods at him from across the lot.`,
    choices: [
      { label: `Take the bag`, fx: [{ vice: 'w', key: 'coke', amt: 10 }, { stat: 'w', key: 'charisma', amt: 3 }, { npc: 'ray_calloway', amt: 8 }, { legal: { feds: 2 } }] },
      { label: `Pass`, fx: [{ morale: 'w', amt: -2 }] },
      { label: `Call the police`, fx: [{ legal: { feds: 4 } }, { scandal: 6 }, { locker: -8 }, { npc: 'ray_calloway', amt: -10 }] }
    ] },

  { id: 'coke_nosebleed_promo', title: `A Nosebleed in the Middle of the Promo`, weight: 3,
    when: { minDay: 170, tier: [2, 6], need: ['wrestler', 'vice:coke'], years: [1983, 1989] },
    text: `{w} is cutting the greatest promo of his life, the crowd is locked in, and then a ribbon of blood runs down his face onto his shirt. "Hardway!" shouts a fan. It was not hardway. It was Tuesday.`,
    choices: [
      { label: `Work it into the angle`, fx: [{ chance: 0.55, then: [{ heat: 'w', amt: 18 }, { fans: 60 }], else: [{ scandal: 8 }, { legal: { press: 3 } }] }] },
      { label: `Hustle him off`, fx: [{ miss: 'w', days: 2 }, { vice: 'w', key: 'coke', amt: 2 }] },
      { label: `Sit him down and confront him`, fx: [{ loyalty: 'w', amt: 8 }, { vice: 'w', key: 'coke', amt: -6 }, { morale: 'w', amt: -8 }] }
    ] },

  { id: 'rehab_offer', title: `The Clinic in the Mountains`, weight: 2,
    when: { minDay: 150, tier: [1, 6], need: ['wrestler', 'vice:coke'], years: [1984, 1989] },
    text: `{w} stares at a brochure showing a lake, a fireplace and a man named Chet smiling for no reason. "Twenty-eight days," says the nurse. "Or Dr. Voss can fix it with a pill." {w} looks at you for guidance.`,
    choices: [
      { label: `Pay for the clinic ($3,500)`, fx: [{ cash: -3500 }, { miss: 'w', days: 28 }, { vice: 'w', key: 'coke', amt: -25 }, { loyalty: 'w', amt: 20 }] },
      { label: `Let him decide`, fx: [{ chance: 0.5, then: [{ vice: 'w', key: 'coke', amt: -10 }], else: [{ vice: 'w', key: 'coke', amt: 4 }] }] },
      { label: `Keep him in the main event`, fx: [{ pop: 'w', amt: 4 }, { vice: 'w', key: 'coke', amt: 6 }] }
    ] },

  { id: 'doc_sells_vitamins', title: `The Wellness Clinic Opens Across the Street`, weight: 2,
    when: { minDay: 60, tier: [1, 5], need: ['seat:promoter'], years: [1983, 1989] },
    text: `A new clinic, "Esteban Total Wellness", opens a block from your arena. It features a big banner of a man lifting a tire and a line of boys in the waiting room. The doctor sends you a basket of fruit and a very hopeful handshake.`,
    choices: [
      { label: `Sponsor the clinic ($1,000)`, fx: [{ cash: -1000 }, { npc: 'doc_esteban', amt: 12 }, { stat: 'w', key: 'looks', amt: 2 }, { legal: { feds: 2 } }] },
      { label: `Keep the roster away`, fx: [{ locker: 2 }, { npc: 'doc_esteban', amt: -5 }] },
      { label: `Quietly send three wrestlers`, fx: [{ vice: 'w', key: 'roids', amt: 4 }, { npc: 'doc_esteban', amt: 6 }] }
    ] },

  // ===================== BRIBES, COMMISSIONS, SHERIFFS =====================
  { id: 'commissioner_hand_out', title: `The Commissioner Likes Ringside`, weight: 3,
    when: { minDay: 20, tier: [1, 5], need: ['seat:promoter'] },
    text: `{npc:comm_ward} arrives at the arena in a camel-hair coat, kisses your hand and asks where his ringside seats are. His wife does not like wrestling. His girlfriend does not like being seen with his wife. He would like an envelope "for the licence".`,
    choices: [
      { label: `Give him the envelope ($500)`, fx: [{ cash: -500 }, { npc: 'comm_ward', amt: 10 }, { legal: { commission: -4, feds: 1 } }] },
      { label: `Give him tickets only`, fx: [{ cash: -40 }, { npc: 'comm_ward', amt: 2 }] },
      { label: `Refuse`, fx: [{ npc: 'comm_ward', amt: -10 }, { legal: { commission: 6 } }] }
    ] },

  { id: 'blood_ban_notice', title: `The Commission Bans Blood`, weight: 3,
    when: { minDay: 90, tier: [1, 6], need: ['seat:promoter', 'blood'] },
    text: `A letter on state letterhead announces a ban on "intentional bleeding in exhibition contests". The commissioner reminds you that violators will be fined, licenced out of existence or, worse, asked to explain themselves on the news. A second sentence says he is open to "dialogue".`,
    choices: [
      { label: `Pay for a "blood waiver" ($700)`, fx: [{ cash: -700 }, { npc: 'comm_ward', amt: 8 }, { legal: { commission: -5 } }] },
      { label: `Obey and book cleaner shows`, fx: [{ fans: -60 }, { legal: { commission: -3 } }, { rep: 1 }] },
      { label: `Bleed anyway`, fx: [{ chance: 0.5, then: [{ fans: 100 }, { heat: 'w', amt: 10 }], else: [{ cash: -1500 }, { legal: { commission: 8 } }] }] }
    ] },

  { id: 'commission_inspector_raid', title: `Surprise Inspection`, weight: 3,
    when: { minDay: 60, tier: [2, 6], need: ['seat:promoter'] },
    text: `Three men in short-sleeved shirts and ties walk in before the doors, tape the ring, count the exits and ask for the referee's licence. One of them opens the cooler. It is full of beer. It was labelled "ice".`,
    choices: [
      { label: `Grease the inspector ($400)`, fx: [{ cash: -400 }, { legal: { commission: -3, feds: 1 } }, { npc: 'comm_lafitte', amt: 4 }] },
      { label: `Hand over the paperwork`, fx: [{ chance: 0.5, then: [{ legal: { commission: -2 } }], else: [{ cash: -900 }, { legal: { commission: 5 } }] }] },
      { label: `Call someone in the governor's office`, fx: [{ chance: 0.35, then: [{ legal: { commission: -6 } }, { mob: 2 }], else: [{ legal: { commission: 8 } }, { scandal: 5 }] }] }
    ] },

  { id: 'sheriff_wants_a_cut', title: `The Sheriff Wants a Piece`, weight: 3,
    when: { minDay: 40, tier: [1, 4], need: ['seat:promoter'] },
    text: `{npc:sheriff_tate} sits at ringside with a hat on his knee and says, loudly, that he wants to be sure you have "parish security". A single deputy costs twenty dollars. A sheriff who "personally attends" costs somewhat more, and is more observant.`,
    choices: [
      { label: `Put him on a monthly pad ($300)`, fx: [{ cash: -300 }, { npc: 'sheriff_tate', amt: 10 }, { legal: { feds: 1 } }] },
      { label: `Pay the deputies`, fx: [{ cash: -100 }, { npc: 'sheriff_tate', amt: 2 }] },
      { label: `Ignore him`, fx: [{ npc: 'sheriff_tate', amt: -8 }, { chance: 0.5, then: [{ cash: -800 }, { scandal: 4 }], else: [] }] }
    ] },

  { id: 'sheriff_closes_building', title: `The Sheriff Closes the Building`, weight: 2,
    when: { minDay: 90, tier: [1, 4], need: ['seat:promoter'] },
    text: `At 5:10 p.m., {npc:sheriff_dobbins} pulls up with two cruisers and tapes a notice to the door: "Fire hazard, rowdy conduct, and a sudden concern for the children." He has no authority over the fire code, but he does have a very large flashlight.`,
    choices: [
      { label: `Pay him ($600)`, fx: [{ cash: -600 }, { npc: 'sheriff_dobbins', amt: 8 }, { legal: { feds: 1 } }] },
      { label: `Move the show to the high-school gym`, fx: [{ cash: -300 }, { fans: -50 }, { npc: 'sheriff_dobbins', amt: -3 }] },
      { label: `Threaten to tell the newspapers`, fx: [{ chance: 0.4, then: [{ npc: 'sheriff_dobbins', amt: 5 }], else: [{ scandal: 6 }, { npc: 'sheriff_dobbins', amt: -12 }, { legal: { press: 3 } }] }] }
    ] },

  { id: 'sheriff_deputy_riot_guard', title: `Deputies in the Aisles`, weight: 3,
    when: { minDay: 60, tier: [2, 5], need: ['seat:promoter', 'heel'] },
    text: `The sheriff offers a six-man riot squad for tonight's main event at a "friendly" rate. "They're very good with a nightstick and a clipboard," he says. A riot is how you know the card was great. A riot is also how you meet a lawyer.`,
    choices: [
      { label: `Hire the squad ($500)`, fx: [{ cash: -500 }, { npc: 'sheriff_rusk', amt: 6 }, { legal: { press: -2 } }] },
      { label: `Let the fans police themselves`, fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 15 }, { fans: 90 }], else: [{ cash: -1100 }, { scandal: 6 }] }] },
      { label: `Hire only two deputies ($150)`, fx: [{ cash: -150 }, { npc: 'sheriff_rusk', amt: 2 }] }
    ] },

  { id: 'station_manager_offer', title: `Lunch With the Station Manager`, weight: 3,
    when: { minDay: 30, tier: [1, 5], need: ['tv', 'seat:promoter'] },
    text: `{npc:tv_whitcomb} orders a steak, a bottle of rye and, between bites, mentions that your slot is "up for review". He doesn't describe what the review is looking for. He lifts a napkin and slides it across the table. It has a number on it.`,
    choices: [
      { label: `Pay the number ($400)`, fx: [{ cash: -400 }, { npc: 'tv_whitcomb', amt: 10 }, { legal: { feds: 1 } }] },
      { label: `Offer double advertising credit`, fx: [{ cash: -150 }, { npc: 'tv_whitcomb', amt: 3 }, { rep: 1 }] },
      { label: `Walk out`, fx: [{ chance: 0.45, then: [{ rep: -4 }, { fans: -90 }], else: [{ rep: 3 }] }, { npc: 'tv_whitcomb', amt: -6 }] }
    ] },

  { id: 'columnist_retainer_offer', title: `A Columnist With a Ticket Habit`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['seat:promoter'] },
    text: `{npc:hank_dolan} writes the city's most-read sports column, and he mentions that you haven't been mentioned in it. He mentions it three times. "A man in your position," he says, "could use a friend." He is wearing a tie that has seen things.`,
    choices: [
      { label: `Put him on a retainer ($200/mo)`, fx: [{ cash: -200 }, { npc: 'hank_dolan', amt: 10 }, { legal: { press: -4 } }] },
      { label: `Give him ringside seats`, fx: [{ cash: -40 }, { npc: 'hank_dolan', amt: 4 }] },
      { label: `Tell him to earn his column`, fx: [{ npc: 'hank_dolan', amt: -8 }, { legal: { press: 4 } }] }
    ] },

  { id: 'bribe_gets_caught', title: `The Bribe Was Marked`, weight: 2,
    when: { minDay: 150, tier: [2, 6], need: ['seat:promoter'], years: [1983, 1989] },
    text: `{npc:fed_brannigan} calls you at your office to say the hundred-dollar bills you gave the commissioner have serial numbers he would "love to discuss". You can hear him eating something crunchy. He suggests a lunch. He suggests that the lunch is not optional.`,
    choices: [
      { label: `Hire a lawyer`, fx: [{ cash: -3000 }, { npc: 'marvin_fishkind', amt: 6 }, { legal: { feds: 4 } }] },
      { label: `Cooperate, hand him the commissioner`, fx: [{ npc: 'comm_ward', amt: -30 }, { legal: { feds: -6, commission: -4 } }, { mob: -8 }] },
      { label: `Deny everything`, fx: [{ chance: 0.5, then: [{ legal: { feds: -2 } }], else: [{ legal: { feds: 15 } }, { scandal: 15 }] }] }
    ] },

  { id: 'tv_manager_flip', title: `Your TV Manager Is Rival Bait`, weight: 2,
    when: { minDay: 100, tier: [1, 5], need: ['tv', 'rival'] },
    text: `{rival} has bought dinner for {npc:tv_whitcomb} three nights running. A rumor says he's slipping the man a fat envelope to move your show to 4 a.m. between a farm report and a test pattern. Your ratings could use a bodyguard.`,
    choices: [
      { label: `Outbid him ($800)`, fx: [{ cash: -800 }, { npc: 'tv_whitcomb', amt: 8 }, { legal: { feds: 1 } }] },
      { label: `Appeal to his better nature`, fx: [{ chance: 0.3, then: [{ npc: 'tv_whitcomb', amt: 5 }], else: [{ rep: -3 }, { fans: -120 }] }] },
      { label: `Leak the story to a reporter`, fx: [{ npc: 'tv_whitcomb', amt: -10 }, { legal: { press: 3 } }, { rep: 1 }] }
    ] },

  { id: 'lafitte_fix_the_gate', title: `The Commissioner Offers a Deal`, weight: 2,
    when: { minDay: 110, tier: [2, 5], need: ['seat:promoter'] },
    text: `{npc:comm_lafitte} will certify your attendance at "legal capacity" even if the building has two hundred extra bodies. He just wants five percent and a nice dinner. It is the first time a regulator has helped you break a regulation.`,
    choices: [
      { label: `Pay the five percent`, fx: [{ cash: -900 }, { legal: { commission: -6 } }, { npc: 'comm_lafitte', amt: 8 }] },
      { label: `Dinner only`, fx: [{ cash: -90 }, { npc: 'comm_lafitte', amt: 4 }] },
      { label: `Decline`, fx: [{ npc: 'comm_lafitte', amt: -6 }, { legal: { commission: 3 } }] }
    ] },

  { id: 'bribe_pays_off', title: `The Bribe Pays Off`, weight: 2,
    when: { minDay: 150, tier: [1, 6], need: ['seat:promoter'] },
    text: `A fan hurls a chair, the crowd riots, and a sheriff who owes you a favour somehow doesn't arrive until the building is empty. The newspaper says it was "an orderly evening with spirited fans". You frame the clipping.`,
    choices: [
      { label: `Send a thank-you gift ($100)`, fx: [{ cash: -100 }, { npc: 'sheriff_tate', amt: 6 }, { legal: { press: -4 } }] },
      { label: `Take the credit`, fx: [{ rep: 2 }, { fans: 60 }] },
      { label: `Hint you may need another favour`, fx: [{ npc: 'sheriff_tate', amt: -2 }, { mob: 2 }] }
    ] },

  { id: 'pettigrew_clean_up', title: `The Colonel Wants a Clean Show`, weight: 2,
    when: { minDay: 80, tier: [1, 5], need: ['seat:promoter'] },
    text: `{npc:comm_pettigrew} wants less swearing, less blood and no chairs, and promises he will inspect personally. He is a man who actually reads the rulebook, which gives you a painful sense of loss.`,
    choices: [
      { label: `Comply for three weeks`, fx: [{ fans: -70 }, { legal: { commission: -4 } }, { rep: 1 }] },
      { label: `Buy him a rifle ($250)`, fx: [{ cash: -250 }, { npc: 'comm_pettigrew', amt: 8 }] },
      { label: `Make him the guest referee`, fx: [{ chance: 0.5, then: [{ fans: 100 }, { heat: 'w', amt: 10 }], else: [{ scandal: 5 }, { npc: 'comm_pettigrew', amt: -8 }] }] }
    ] },

  { id: 'sheriff_bust_the_lockerroom', title: `Narcotics at the Back Door`, weight: 2,
    when: { minDay: 120, tier: [1, 5], need: ['seat:promoter', 'vice:drugs'] },
    text: `{npc:sheriff_dobbins} and three deputies and a very eager dog arrive during the third match. The dog sniffs a boot, a bag and a bologna sandwich, and sits down loudly by a wrestler named Hank.`,
    choices: [
      { label: `Pay him to forget ($900)`, fx: [{ cash: -900 }, { npc: 'sheriff_dobbins', amt: 8 }, { legal: { feds: 2 } }] },
      { label: `Let Hank take the fall`, fx: [{ jail: 'w', days: 3 }, { loyalty: 'w', amt: -12 }, { locker: -6 }] },
      { label: `Call your lawyer`, fx: [{ cash: -1500 }, { npc: 'marvin_fishkind', amt: 5 }] }
    ] },

  // ===================== SKIMMING, IRS, FEDS =====================
  { id: 'skim_opportunity', title: `Who Counts the Gate?`, weight: 3,
    when: { minDay: 30, tier: [1, 5], need: ['seat:promoter'] },
    text: `Your ticket seller, Walter, notices that nobody else counts the second tub of tickets. "There's an old rule," he says, "that what the Treasury doesn't see doesn't hurt it." He winks, a thing no promoter ever should see a cashier do.`,
    choices: [
      { label: `Skim 15% of the gate`, fx: [{ cash: 900 }, { flag: 'skimming' }, { legal: { irs: 6 } }, { chain: 'irs_letter_followup', days: 60 }] },
      { label: `Skim a modest 5%`, fx: [{ cash: 300 }, { flag: 'skimming' }, { legal: { irs: 2 } }] },
      { label: `Count it honestly`, fx: [{ rep: 1 }, { legal: { irs: -2 } }] }
    ] },

  { id: 'irs_letter_followup', title: `A Letter From the Internal Revenue Service`, weight: 1,
    when: { minDay: 60, tier: [0, 6], need: ['skim'], reqFlag: 'skimming' },
    text: `The envelope says "Important" in the kind of font that has never been good news. It requests your records for the past three years, and kindly asks you to appear. There is a rumor that agents can count tickets from photographs.`,
    choices: [
      { label: `Hire {npc:irv_pomeroy} to fix the books ($1,500)`, fx: [{ cash: -1500 }, { npc: 'irv_pomeroy', amt: 8 }, { legal: { irs: -8 } }, { flag: 'twoBooks' }] },
      { label: `Hire an honest preparer`, fx: [{ cash: -500 }, { npc: 'honest_irene', amt: 8 }, { legal: { irs: -4 } }, { cash: -1200 }] },
      { label: `Ignore it`, fx: [{ legal: { irs: 14 } }, { chain: 'irs_audit_hammer', days: 30 }, { flag: 'auditPending' }] }
    ] },

  { id: 'irs_audit_hammer', title: `The Audit`, weight: 1,
    when: { minDay: 90, tier: [0, 6], reqFlag: 'auditPending' },
    text: `Two agents in plain suits take a conference table in your office and unpack nine boxes. "Mr. {owner}," says the shorter one, "we'd like to talk about your lunch receipts." The taller one has a calculator and no sense of humor.`,
    choices: [
      { label: `Pay the settlement ($6,000)`, fx: [{ cash: -6000 }, { legal: { irs: -15 } }] },
      { label: `Fight it with a lawyer ($3,000)`, fx: [{ cash: -3000 }, { chance: 0.5, then: [{ legal: { irs: -10 } }], else: [{ cash: -5000 }, { legal: { irs: -5, feds: 4 } }] }] },
      { label: `Offer the agents a "gift"`, fx: [{ chance: 0.15, then: [{ legal: { irs: -12 } }], else: [{ legal: { feds: 20, irs: 5 } }, { scandal: 18 }] }] }
    ] },

  { id: 'irs_agent_fan', title: `The IRS Agent Is a Fan`, weight: 2,
    when: { minDay: 80, tier: [1, 5], need: ['seat:promoter'] },
    text: `The auditor assigned to your file turns out to be a lifelong wrestling fan. He asks, in a cracking voice, if {w} will sign his Rolodex. He is also holding a pen that could end you.`,
    choices: [
      { label: `Take him backstage`, fx: [{ legal: { irs: -6 } }, { cash: -50 }, { locker: -1 }] },
      { label: `Give him a signed belt ($300)`, fx: [{ cash: -300 }, { legal: { irs: -10 } }] },
      { label: `Stay professional`, fx: [{ legal: { irs: 2 } }] }
    ] },

  { id: 'walter_skims_from_you', title: `Walter Is Skimming From You`, weight: 3,
    when: { minDay: 40, tier: [1, 4], need: ['seat:promoter'] },
    text: `The gate is down eight hundred dollars on a night the building was a sellout, and Walter's new Buick has a fresh coat of wax. He insists the Buick is a gift from "an aunt". He has never had an aunt.`,
    choices: [
      { label: `Fire him`, fx: [{ cash: 800 }, { locker: -2 }] },
      { label: `Make him your partner`, fx: [{ cash: -300 }, { legal: { irs: 3 } }, { flag: 'skimming' }] },
      { label: `Send two of the boys to talk`, fx: [{ cash: 800 }, { scandal: 3 }, { mob: 2 }] }
    ] },

  { id: 'phony_attendance_tv', title: `Eighteen Thousand and Counting`, weight: 3,
    when: { minDay: 60, tier: [3, 6], need: ['seat:promoter', 'tv'] },
    text: `The ring announcer reads a figure from an index card: 18,000, which is a bold choice for a building with 11,000 seats. In the second row, a man from the fire department checks his watch. The camera loves it.`,
    choices: [
      { label: `Announce it`, fx: [{ rep: 3 }, { fans: 120 }, { legal: { press: 3 } }] },
      { label: `Announce a more modest 14,000`, fx: [{ rep: 1 }, { fans: 50 }] },
      { label: `Announce the real number`, fx: [{ rep: -1 }, { legal: { press: -2 } }] }
    ] },

  { id: 'paper_house_flop', title: `Papering the House`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['seat:promoter'] },
    text: `The advance is soft, so your cousin Dale prints four thousand comps and hands them to every bar in {town}. The building looks full, the TV looks great, and the cashier looks like he wants to cry. A rival counts the cash from across the road.`,
    choices: [
      { label: `Paper the house`, fx: [{ cash: -300 }, { fans: 100 }, { rep: 2 }, { legal: { press: 3 } }] },
      { label: `Paper half the house`, fx: [{ cash: -100 }, { fans: 50 }, { rep: 1 }] },
      { label: `Cancel the show`, fx: [{ rep: -4 }, { fans: -60 }] }
    ] },

  { id: 'accountant_cooks_books', title: `The Accountant With Two Sets of Books`, weight: 3,
    when: { minDay: 60, tier: [1, 6], need: ['seat:promoter'] },
    text: `{npc:irv_pomeroy} lays two ledgers on your desk: a first one that shows record profits and a second one that shows record expenses. He taps the second. "This is the one for the government," he says. "The first one is for our friends."`,
    choices: [
      { label: `Hire him ($450/mo)`, fx: [{ cash: -450 }, { legal: { irs: -8, feds: 2 } }, { npc: 'irv_pomeroy', amt: 10 }, { flag: 'twoBooks' }] },
      { label: `Hire him for one big job ($1,200)`, fx: [{ cash: -1200 }, { legal: { irs: -12 } }, { npc: 'irv_pomeroy', amt: 5 }] },
      { label: `Fire him on the spot`, fx: [{ rep: 1 }, { npc: 'irv_pomeroy', amt: -5 }] }
    ] },

  { id: 'accountant_flips', title: `Pomeroy Is Wearing a Wire`, weight: 2,
    when: { minDay: 180, tier: [2, 6], need: ['seat:promoter'], reqFlag: 'twoBooks', years: [1985, 1989] },
    text: `A very tall man at the bar leans toward you and says that {npc:irv_pomeroy} spent a day at the courthouse, and that his briefcase had a funny shape. The man doesn't give his name, but he does give you a bottle of Scotch with a note: "Good luck."`,
    choices: [
      { label: `Pay Pomeroy to leave the state ($3,000)`, fx: [{ cash: -3000 }, { npc: 'irv_pomeroy', amt: 6 }, { legal: { feds: -4 } }] },
      { label: `Call your lawyer`, fx: [{ cash: -2000 }, { npc: 'marvin_fishkind', amt: 5 }] },
      { label: `Call {npc:ray_calloway}`, fx: [{ mob: 8 }, { npc: 'ray_calloway', amt: 10 }, { legal: { feds: 8 } }, { scandal: 6 }] }
    ] },

  { id: 'fbi_visit', title: `The FBI Parked Across the Street`, weight: 3,
    when: { minDay: 120, tier: [2, 6], need: ['seat:promoter', 'mobfriend'] },
    text: `{npc:fed_brannigan} knocks on your office door with a breadbox-sized recorder and a suspiciously good attitude. He wants to talk about your "associates" and your cousin's trucking company. He has a photograph of your lunch. It is a very good photograph.`,
    choices: [
      { label: `Cooperate`, fx: [{ legal: { feds: -10 } }, { mob: -20 }, { npc: 'fed_brannigan', amt: 12 }] },
      { label: `"I want my lawyer"`, fx: [{ cash: -1500 }, { legal: { feds: 3 } }, { npc: 'marvin_fishkind', amt: 4 }] },
      { label: `Offer him tickets`, fx: [{ chance: 0.15, then: [{ legal: { feds: -2 } }], else: [{ legal: { feds: 12 } }, { scandal: 10 }] }] }
    ] },

  { id: 'fed_wiretap_rumor', title: `The Phone Goes Click`, weight: 2,
    when: { minDay: 140, tier: [2, 6], need: ['seat:promoter'], years: [1984, 1989] },
    text: `Every phone call you make has a faint echo, and the second echo repeats a half-second late. {npc:fed_kessler} has a standing reservation in the third row. Your secretary swears the repairman came back four times.`,
    choices: [
      { label: `Use payphones only`, fx: [{ cash: -80 }, { legal: { feds: -3 } }, { locker: -1 }] },
      { label: `Talk in code`, fx: [{ chance: 0.5, then: [{ legal: { feds: -2 } }], else: [{ legal: { feds: 6 } }] }] },
      { label: `Pay a friend at the field office ($900)`, fx: [{ cash: -900 }, { npc: 'fed_brannigan', amt: -2 }, { legal: { feds: -5 } }] }
    ] },

  { id: 'laundering_through_gate', title: `Washing It Through the Gate`, weight: 2,
    when: { minDay: 90, tier: [2, 6], need: ['seat:promoter', 'mobfriend'] },
    text: `{npc:vinnie_ice} sends a duffel of vending-machine cash and a request: "Put it through the gate." You will report it as ticket revenue and he will receive a "management fee". It is like a car wash for money, except nobody has been in a car wash.`,
    choices: [
      { label: `Launder $20,000 (keep 10%)`, fx: [{ cash: 2000 }, { mob: 14 }, { legal: { irs: 6, feds: 8 } }, { npc: 'vinnie_ice', amt: 8 }] },
      { label: `Launder $6,000 (keep 15%)`, fx: [{ cash: 900 }, { mob: 6 }, { legal: { irs: 3, feds: 3 } }] },
      { label: `Refuse`, fx: [{ mob: -12 }, { npc: 'vinnie_ice', amt: -10 }] }
    ] },

  { id: 'concession_skim_event', title: `Somebody Is Selling the Beer Twice`, weight: 2,
    when: { minDay: 60, tier: [2, 5], need: ['seat:promoter'] },
    text: `Your cousin Floyd runs the beer line. He pours a nice head, takes the cash, rings the bell twice and puts a third of the take in a coffee can labeled "bait". The fire marshal drinks for free, so he does not mind.`,
    choices: [
      { label: `Join in`, fx: [{ cash: 700 }, { legal: { irs: 4 } }, { flag: 'skimming' }] },
      { label: `Make him split it`, fx: [{ cash: 350 }, { legal: { irs: 2 } }] },
      { label: `Make him ring it right`, fx: [{ cash: 150 }, { legal: { irs: -2 } }] }
    ] },

  // ===================== MOB FAVOURS =====================
  { id: 'mob_nephew_booking', title: `Book the Boss's Nephew`, weight: 3,
    when: { minDay: 60, tier: [2, 6], need: ['seat:promoter', 'wrestler'], years: [1981, 1989] },
    text: `{npc:carmine_basso} calls and asks, kindly, if you have a spot for his sister's boy, Tommy, "a nice kid, very strong, great hair". Tommy is 5'8", afraid of ropes and has a body shaped like a small refrigerator. His mother wants a film crew.`,
    choices: [
      { label: `Book Tommy in a squash match`, fx: [{ mob: 10 }, { npc: 'carmine_basso', amt: 8 }, { fans: -30 }] },
      { label: `Put him on the booking committee`, fx: [{ mob: 6 }, { locker: -5 }] },
      { label: `Say Tommy lacks "ring presence"`, fx: [{ mob: -12 }, { npc: 'carmine_basso', amt: -10 }, { chain: 'mob_bad_blood', days: 20 }] }
    ] },

  { id: 'mob_bad_blood', title: `Mr. Basso Is Disappointed`, weight: 1,
    when: { minDay: 80, tier: [1, 6] },
    text: `A black sedan idles outside your arena for four nights running. Nobody gets out of it. On the fifth night, a bouquet of black roses is delivered to your dressing room, along with a small card: "Best wishes."`,
    choices: [
      { label: `Send a bigger apology ($2,000)`, fx: [{ cash: -2000 }, { mob: 10 }, { npc: 'carmine_basso', amt: 8 }] },
      { label: `Book Tommy as the champion`, fx: [{ rep: -8 }, { mob: 18 }, { locker: -8 }] },
      { label: `Hire private security`, fx: [{ cash: -900 }, { mob: -8 }, { injure: 'w', days: 7 }] }
    ] },

  { id: 'mob_betting_coup', title: `The Fix Is In`, weight: 3,
    when: { minDay: 90, tier: [2, 6], need: ['seat:promoter', 'wrestler', 'mobfriend'] },
    text: `{npc:louie_the_lip} wants you to leak that tonight's Lumberjack Match is a "shoot". The underdog is a 12-1 shot and your friends have put down a small fortune. The only thing you need to do is make sure he wins. And possibly lie a little.`,
    choices: [
      { label: `Run the coup`, fx: [{ chance: 0.65, then: [{ cash: 6000 }, { mob: 14 }, { npc: 'louie_the_lip', amt: 10 }], else: [{ cash: -3000 }, { mob: -10 }, { legal: { feds: 10, press: 6 } }] }] },
      { label: `Take a smaller position`, fx: [{ chance: 0.65, then: [{ cash: 1500 }, { mob: 5 }], else: [{ cash: -600 }, { mob: -3 }] }] },
      { label: `Refuse the fix`, fx: [{ mob: -10 }, { npc: 'louie_the_lip', amt: -8 }, { rep: 1 }] }
    ] },

  { id: 'mob_fix_the_ref', title: `The Boss Wants the Referee`, weight: 2,
    when: { minDay: 100, tier: [2, 6], need: ['seat:promoter', 'mobfriend'] },
    text: `{npc:vinnie_ice} has money on tonight's finish and a cousin who is a referee. He would love to have the cousin work the match, at a rate of nothing. The cousin has been known to count slowly.`,
    choices: [
      { label: `Hire the cousin`, fx: [{ mob: 10 }, { npc: 'vinnie_ice', amt: 8 }, { legal: { commission: 3 } }, { rep: -2 }] },
      { label: `Offer a different match`, fx: [{ mob: 3 }] },
      { label: `Say the ref is booked`, fx: [{ mob: -8 }, { npc: 'vinnie_ice', amt: -6 }] }
    ] },

  { id: 'mob_protection_offer', title: `Protection, For a Reasonable Fee`, weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['seat:promoter'] },
    text: `A man in an excellent coat walks into the Elks Lodge and tells you the neighborhood is dangerous. He says it twice. A brick comes through the window to confirm it. For $1,000 a month, the neighborhood will become safe overnight.`,
    choices: [
      { label: `Buy the protection ($1,000/mo)`, fx: [{ cash: -1000 }, { mob: 12 }, { npc: 'anthony_cantrelle', amt: 8 }, { legal: { feds: 2 } }] },
      { label: `Haggle ($500/mo)`, fx: [{ cash: -500 }, { mob: 6 }, { npc: 'anthony_cantrelle', amt: 3 }] },
      { label: `Say no`, fx: [{ mob: -12 }, { chance: 0.5, then: [{ cash: -1500 }, { scandal: 4 }], else: [] }] }
    ] },

  { id: 'mob_cut_visit', title: `Your Share and Ours`, weight: 3,
    when: { minDay: 80, tier: [2, 5], need: ['seat:promoter', 'mobfriend'] },
    text: `The family's accountant, a man named Sal who looks like a retired shoe salesman, arrives with a pen. He wants to "review the gate" and "adjust the numbers". He is polite, he is thorough, and he has your arm for the next four hours.`,
    choices: [
      { label: `Give him 10% of the gate`, fx: [{ cash: -800 }, { mob: 8 }] },
      { label: `Give him 5% and a handshake`, fx: [{ cash: -400 }, { mob: 3 }] },
      { label: `Offer him a better seat`, fx: [{ mob: -4 }, { cash: -40 }] }
    ] },

  { id: 'mob_boss_wants_a_title', title: `The Boss Wants a Belt`, weight: 2,
    when: { minDay: 120, tier: [2, 6], need: ['seat:promoter', 'mobfriend', 'champ'] },
    text: `{npc:anthony_cantrelle} has a nephew, a gold watch and a title match scheduled in his head. The nephew is not a wrestler. The nephew is a dentist. The title is the heavyweight belt.`,
    choices: [
      { label: `Make him "honorary champion"`, fx: [{ mob: 12 }, { rep: -4 }, { pop: 'w', amt: -4 }] },
      { label: `Put the belt on a plaque`, fx: [{ mob: 5 }, { cash: -150 }] },
      { label: `Refuse`, fx: [{ mob: -15 }, { npc: 'anthony_cantrelle', amt: -12 }] }
    ] },

  { id: 'mob_hit_on_champion', title: `A Contract on the Champion`, weight: 1,
    when: { minDay: 200, tier: [3, 6], need: ['seat:promoter', 'mobenemy', 'wrestler'], years: [1983, 1989] },
    text: `Word comes from a bartender that {w} has been "put on a list". Nobody will say whose list it is. An anonymous call to the dressing room suggests that the Tuesday show be cancelled. It is not a request.`,
    choices: [
      { label: `Hire bodyguards ($1,200)`, fx: [{ cash: -1200 }, { loyalty: 'w', amt: 10 }] },
      { label: `Make peace ($4,000)`, fx: [{ cash: -4000 }, { mob: 15 }] },
      { label: `Ignore it`, fx: [{ chance: 0.5, then: [{ injure: 'w', days: 30 }, { scandal: 10 }], else: [{ rep: 2 }] }] }
    ] },

  { id: 'mob_favor_called_in', title: `The Favour Is Called In`, weight: 2,
    when: { minDay: 120, tier: [2, 6], need: ['seat:promoter'], reqFlag: 'ownsFavour' },
    text: `You get a handwritten note in a perfumed envelope. It says only: "Tuesday. The warehouse. Bring a truck." You think about all the things your truck has hauled, and suddenly hope this isn't one of them.`,
    choices: [
      { label: `Lend the truck`, fx: [{ mob: 12 }, { npc: 'nicky_plumber', amt: 8 }, { legal: { feds: 6 } }] },
      { label: `Lend the truck and a driver`, fx: [{ mob: 18 }, { legal: { feds: 10 } }, { flag: 'witness' }] },
      { label: `Plead engine trouble`, fx: [{ mob: -8 }, { npc: 'nicky_plumber', amt: -8 }] }
    ] },

  { id: 'mob_gives_gift', title: `A Gift From a Friend`, weight: 2,
    when: { minDay: 60, tier: [1, 6], need: ['mobfriend', 'seat:promoter'] },
    text: `A brand-new Cadillac with a ribbon on the hood is parked outside your office. The keys are in the ashtray and a note says "Congratulations on your recent success. We take care of our friends." The registration is under a name you have never heard.`,
    choices: [
      { label: `Drive it`, fx: [{ mob: 6 }, { scandal: 3 }, { legal: { irs: 2 } }] },
      { label: `Sell it quietly`, fx: [{ cash: 8000 }, { mob: -2 }, { legal: { irs: 5 } }] },
      { label: `Return it`, fx: [{ mob: -4 }, { rep: 1 }] }
    ] },

  { id: 'mob_cross_double', title: `Two Families Want the Same Building`, weight: 2,
    when: { minDay: 130, tier: [3, 6], need: ['seat:promoter', 'mobfriend'] },
    text: `{npc:carmine_basso} and {npc:vinnie_ice} both say they have the right to be your "friend" in the same arena. They are both courteous, both very serious. You are standing between two men who have never lost a game of chicken.`,
    choices: [
      { label: `Side with Carmine`, fx: [{ mob: 8 }, { npc: 'carmine_basso', amt: 10 }, { npc: 'vinnie_ice', amt: -12 }] },
      { label: `Side with Vinnie`, fx: [{ mob: 8 }, { npc: 'vinnie_ice', amt: 10 }, { npc: 'carmine_basso', amt: -12 }] },
      { label: `Play both ends ($3,000 each)`, fx: [{ cash: -6000 }, { mob: 6 }, { legal: { feds: 5 } }] }
    ] },

  // ===================== OPPOSITION WARS =====================
  { id: 'war_slashed_tires', title: `Four Tires, Four Slashes`, weight: 3,
    when: { minDay: 60, tier: [0, 5], need: ['seat:promoter', 'rival'] },
    text: `You walk out of the arena at midnight to find the ring truck lowered on its rims like a drunk elephant. Every tire has a single clean cut. There's a note under the wiper: "Welcome to {region}." It's signed with a drawing of a chicken, which you find offensive.`,
    choices: [
      { label: `Buy new tires ($600)`, fx: [{ cash: -600 }, { locker: -1 }] },
      { label: `Slash {rival}'s tires back`, fx: [{ chance: 0.6, then: [{ rep: 1 }, { locker: 3 }], else: [{ jail: 'w', days: 2 }, { scandal: 6 }] }] },
      { label: `Hire {npc:bobo_santiago} to guard the lot ($200)`, fx: [{ cash: -200 }, { npc: 'bobo_santiago', amt: 8 }] }
    ] },

  { id: 'war_stolen_ring_truck', title: `The Ring Truck Vanishes`, weight: 2,
    when: { minDay: 80, tier: [1, 5], need: ['seat:promoter', 'rival'] },
    text: `At 9 a.m., the truck, the ring, forty folding chairs and the ring bell are gone from a lot in {town}. Eventually, a trucker spots it in a field belonging to a man whose brother-in-law works for {rival}. The ropes are missing.`,
    choices: [
      { label: `Pay a "finder's fee" ($900)`, fx: [{ cash: -900 }, { npc: 'bobo_santiago', amt: 3 }] },
      { label: `Take it back with fists`, fx: [{ chance: 0.5, then: [{ locker: 5 }, { rep: 2 }], else: [{ injure: 'w', days: 14 }, { scandal: 8 }] }] },
      { label: `Borrow a ring from a rival's rival ($400)`, fx: [{ cash: -400 }, { rep: -1 }] }
    ] },

  { id: 'war_paid_station_manager', title: `{rival} Buys Your Station Manager`, weight: 3,
    when: { minDay: 100, tier: [1, 5], need: ['seat:promoter', 'rival', 'tv'] },
    text: `{npc:tv_arturo} calls you at home and explains, with great tenderness, that {rival} has offered him cash up front for your slot. "I'd love to keep you," he says, "but a man can't eat love." He pauses. "Love doesn't fit in a briefcase."`,
    choices: [
      { label: `Outbid him ($1,500)`, fx: [{ cash: -1500 }, { npc: 'tv_arturo', amt: 10 }] },
      { label: `Sue for breach`, fx: [{ cash: -800 }, { chance: 0.4, then: [{ npc: 'tv_arturo', amt: -6 }], else: [{ rep: -4 }, { fans: -140 }] }] },
      { label: `Switch to cable`, fx: [{ cash: -1100 }, { fans: -50 }, { rep: 1 }] }
    ] },

  { id: 'war_arson_barn', title: `The Barn Burns`, weight: 1,
    when: { minDay: 120, tier: [0, 3], need: ['seat:promoter', 'rival'] },
    text: `The old tobacco barn where you hold your Friday shows erupts in flame at midnight. Nobody was hurt, the ring is ash, and a rival promoter is seen buying a case of matches at a gas station three counties away. The investigator suspects a candle.`,
    choices: [
      { label: `Rebuild ($3,500)`, fx: [{ cash: -3500 }, { rep: 1 }, { fans: 30 }] },
      { label: `Claim insurance`, fx: [{ cash: 4500 }, { legal: { irs: 6, feds: 6 } }, { scandal: 4 }] },
      { label: `Burn {rival}'s warehouse`, fx: [{ chance: 0.4, then: [{ rep: 4 }, { mob: 4 }], else: [{ jail: 'w', days: 7 }, { scandal: 15 }, { legal: { feds: 10 } }] }] }
    ] },

  { id: 'war_poached_wrestler_threat', title: `The Rival's Goons Visit {w}`, weight: 2,
    when: { minDay: 60, tier: [1, 5], need: ['seat:promoter', 'rival', 'wrestler'] },
    text: `Two men in matching windbreakers corner {w} at a truck stop and explain that his future lies with {rival}. They use the phrase "or else". They also use a pretzel stick as a pointer.`,
    choices: [
      { label: `Raise {w}'s pay ($200/wk)`, fx: [{ cash: -200 }, { loyalty: 'w', amt: 15 }] },
      { label: `Send a bodyguard`, fx: [{ cash: -300 }, { loyalty: 'w', amt: 8 }] },
      { label: `Tell {w} to handle it`, fx: [{ chance: 0.5, then: [{ loyalty: 'w', amt: 4 }, { rep: 1 }], else: [{ injure: 'w', days: 12 }, { quit: 'w' }] }] }
    ] },

  { id: 'war_fake_tickets', title: `The Rival Counterfeits Your Tickets`, weight: 2,
    when: { minDay: 80, tier: [2, 5], need: ['seat:promoter', 'rival'] },
    text: `A hundred people with beautiful tickets show up at {town}'s doors. Each ticket is a perfect forgery: the stub, the bar code, even the misprint. {rival}'s printer has a good sense of humor. The crowd is irate and the fire marshal is anxious.`,
    choices: [
      { label: `Honor every ticket`, fx: [{ cash: -700 }, { rep: 2 }, { fans: 60 }] },
      { label: `Honor half`, fx: [{ cash: -350 }, { scandal: 3 }] },
      { label: `Call the police on {rival}`, fx: [{ chance: 0.4, then: [{ rep: 3 }, { legal: { press: -2 } }], else: [{ scandal: 6 }, { legal: { press: 3 } }] }] }
    ] },

  { id: 'war_rival_takes_towns', title: `{rival} Invades Your Biggest Town`, weight: 3,
    when: { minDay: 100, tier: [2, 5], need: ['seat:promoter', 'rival'] },
    text: `{rival} announces a card in {town} on the same night as your show, at half your ticket price, with free beer for everyone who can show a library card. Even the bartenders think it's insulting.`,
    choices: [
      { label: `Fight back with free tickets ($700)`, fx: [{ cash: -700 }, { fans: 120 }] },
      { label: `Ask the alliance to help`, fx: [{ chance: 0.5, then: [{ rep: 3 }], else: [{ rep: -2 }, { fans: -50 }] }] },
      { label: `Stage a "legit" riot at their show`, fx: [{ chance: 0.4, then: [{ rep: 2 }, { locker: 3 }], else: [{ scandal: 9 }, { legal: { commission: 4 } }] }] }
    ] },

  { id: 'war_spy_in_locker_room', title: `A Spy in the Locker Room`, weight: 2,
    when: { minDay: 90, tier: [1, 5], need: ['seat:promoter', 'rival'] },
    text: `Every plan you whisper arrives on {rival}'s TV one week later, usually with a better tan. Somebody is feeding him your finishes. A rookie named Kenny recently bought a new truck and is suddenly nice to everyone.`,
    choices: [
      { label: `Confront Kenny`, fx: [{ chance: 0.6, then: [{ locker: 3 }, { rep: 1 }], else: [{ locker: -5 }, { quit: 'w' }] }] },
      { label: `Feed him fake finishes`, fx: [{ rep: 2 }, { fans: 60 }] },
      { label: `Hire a private detective ($500)`, fx: [{ cash: -500 }, { locker: 2 }] }
    ] },

  { id: 'war_rival_stringer', title: `A Reporter With a Rival's Nose`, weight: 2,
    when: { minDay: 80, tier: [1, 5], need: ['seat:promoter', 'rival'] },
    text: `A local newspaper runs a front-page story about the "violent, drug-ridden world of {promo}". The reporter's byline is on both papers, and his sister-in-law is married to {rival}. You hold up the paper to the light. It looks bad.`,
    choices: [
      { label: `Take out an ad ($400)`, fx: [{ cash: -400 }, { legal: { press: -4 } }] },
      { label: `Sue for libel ($1,000)`, fx: [{ cash: -1000 }, { chance: 0.4, then: [{ legal: { press: -8 } }], else: [{ legal: { press: 4 } }] }] },
      { label: `Pay the reporter off ($300)`, fx: [{ cash: -300 }, { npc: 'hank_dolan', amt: 6 }, { legal: { press: -3 } }] }
    ] },

  { id: 'war_sabotaged_ring', title: `The Ring Collapses in the Third Match`, weight: 1,
    when: { minDay: 100, tier: [2, 5], need: ['seat:promoter', 'rival', 'wrestler'] },
    text: `Somebody has sawn through the ring bolts. The apron buckles under {w} and the whole thing folds like a lawn chair. Nobody dies, which is all you will be able to say in the lawsuit. The crowd goes wild, because wrestling fans love disaster.`,
    choices: [
      { label: `Rebuild and call it an angle`, fx: [{ cash: -600 }, { chance: 0.6, then: [{ heat: 'w', amt: 15 }, { fans: 80 }], else: [{ injure: 'w', days: 10 }] }] },
      { label: `Blame {rival} on TV`, fx: [{ fans: 60 }, { legal: { press: 3 } }] },
      { label: `Quietly send {npc:bobo_santiago}`, fx: [{ npc: 'bobo_santiago', amt: 8 }, { cash: -400 }, { scandal: 3 }] }
    ] },

  { id: 'war_truce_dinner', title: `A Truce Dinner`, weight: 2,
    when: { minDay: 120, tier: [1, 5], need: ['seat:promoter', 'rival'] },
    text: `{rival} invites you to a steakhouse in {town}. He offers a handshake, a bottle of bourbon and a loose agreement not to destroy each other. He holds his steak knife a little too pointedly, though.`,
    choices: [
      { label: `Shake on a non-aggression pact`, fx: [{ rep: 1 }, { cash: -200 }, { locker: 2 }] },
      { label: `Demand half his territory`, fx: [{ chance: 0.3, then: [{ fans: 120 }, { rep: 4 }], else: [{ scandal: 4 }, { rep: -2 }] }] },
      { label: `Walk out`, fx: [{ rep: 1 }] }
    ] },

  { id: 'war_price_war', title: `The Ticket Price War`, weight: 3,
    when: { minDay: 90, tier: [1, 5], need: ['seat:promoter', 'rival'] },
    text: `{rival} is selling tickets for a dollar, and a free hot dog. Your own ticket window has become a place for people to ask what happened. Your cousin proposes a sale in which "everything is free".`,
    choices: [
      { label: `Match the price`, fx: [{ cash: -900 }, { fans: 100 }] },
      { label: `Hold your price and promise a better show`, fx: [{ fans: -80 }, { rep: 2 }] },
      { label: `Have your people buy up his tickets`, fx: [{ cash: -600 }, { rep: 1 }, { legal: { feds: 1 } }] }
    ] },

  // ===================== KAYFABE ENFORCEMENT =====================
  { id: 'kayfabe_stretch_reporter', title: `A Reporter Gets Stretched`, weight: 3,
    when: { minDay: 90, tier: [2, 6], need: ['seat:promoter', 'wrestler'] },
    text: `{npc:tess_kilbride} finds {w} in the parking lot at {town}, plugs in her recorder and asks if it is "all fake". {w} puts a hand on the notebook and a knee in her ribs, then folds her into a sleeper. The recorder keeps rolling.`,
    choices: [
      { label: `Apologize and pay ($1,500)`, fx: [{ cash: -1500 }, { legal: { press: 8 } }, { npc: 'tess_kilbride', amt: -4 }] },
      { label: `Deny it ever happened`, fx: [{ chance: 0.4, then: [{ legal: { press: 2 } }], else: [{ legal: { press: 14 } }, { scandal: 12 }] }] },
      { label: `Fire {w}`, fx: [{ fire: 'w' }, { legal: { press: 4 } }, { locker: -6 }, { npc: 'tess_kilbride', amt: 4 }] }
    ] },

  { id: 'kayfabe_fan_jumps_rail', title: `A Fan Jumps the Rail`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['wrestler', 'heel'] },
    text: `A burly dairy farmer in overalls climbs the rail and goes after {w} with both hands. {w} turns, remembers that the guy is a paying customer, and then remembers a hold. The crowd is split down the middle.`,
    choices: [
      { label: `Let {w} take him apart`, fx: [{ heat: 'w', amt: 15 }, { scandal: 5 }, { legal: { press: 2 } }] },
      { label: `Let security handle it`, fx: [{ cash: -100 }, { heat: 'w', amt: 6 }] },
      { label: `Hand the fan a title shot`, fx: [{ fans: 110 }, { rep: 2 }, { chance: 0.3, then: [{ injure: 'w', days: 5 }], else: [] }] }
    ] },

  { id: 'kayfabe_slap_2020', title: `The Network Reporter Gets Slapped`, weight: 3,
    when: { minDay: 120, tier: [2, 6], need: ['wrestler', 'heel'], years: [1984, 1989] },
    text: `A network newsmagazine arrives with a camera crew, a smirk and a script that says wrestling is fake. Backstage, {w} listens to the question "Isn't it all just a show?", then slaps the reporter across the face, twice, with an open hand. The producers will never stop thanking him.`,
    choices: [
      { label: `Suspend {w}`, fx: [{ miss: 'w', days: 30 }, { legal: { press: 6, commission: 4 } }, { loyalty: 'w', amt: -10 }] },
      { label: `Back {w} to the hilt`, fx: [{ legal: { press: 12, commission: 8 } }, { scandal: 14 }, { loyalty: 'w', amt: 15 }, { pop: 'w', amt: 8 }] },
      { label: `Pay the reporter ($5,000)`, fx: [{ cash: -5000 }, { legal: { press: -4 } }, { scandal: 6 }] }
    ] },

  { id: 'kayfabe_enforced_fists', title: `Kayfabe Is Enforced With Fists`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['wrestler', 'two'] },
    text: `{w} and {w2} are spotted at a diner sharing a plate of pancakes, which is a violation of the oldest rule in the book. Three veterans in the next booth stand up and turn the diner into a brawl. The waitress still gets a decent tip.`,
    choices: [
      { label: `Back the veterans`, fx: [{ locker: 4 }, { loyalty: 'w', amt: -4 }, { scandal: 3 }] },
      { label: `Fine everybody involved`, fx: [{ cash: 400 }, { locker: -4 }] },
      { label: `Book it as a "heated confrontation"`, fx: [{ heat: 'w', amt: 10 }, { heat: 'w2', amt: 10 }, { fans: 50 }] }
    ] },

  { id: 'kayfabe_diner_smart_fan', title: `A Smart Fan Won't Shut Up`, weight: 3,
    when: { minDay: 30, tier: [0, 4], need: ['wrestler'] },
    text: `A teenager in a Letterman jacket follows {w} around a steakhouse, loudly explaining the entire history of the business, including whose finish was a work. His fan club chants "Fake!" in time. The manager nervously offers free pie.`,
    choices: [
      { label: `Make him a "ring boy"`, fx: [{ fans: 40 }, { cash: -20 }] },
      { label: `Let {w} scare him`, fx: [{ heat: 'w', amt: 6 }, { scandal: 3 }] },
      { label: `Ignore the kid`, fx: [{ rep: -1 }] }
    ] },

  { id: 'kayfabe_ring_rat_expose', title: `A Newspaper Wants the Truth`, weight: 2,
    when: { minDay: 100, tier: [2, 6], need: ['seat:promoter'], years: [1984, 1989] },
    text: `{npc:tess_kilbride} publishes a three-part series on pill doctors, papered houses and "predetermined outcomes". The first part ends with "To be continued." You buy twenty copies and burn nineteen.`,
    choices: [
      { label: `Offer an exclusive interview`, fx: [{ chance: 0.5, then: [{ legal: { press: -4 } }, { npc: 'tess_kilbride', amt: 6 }], else: [{ legal: { press: 10 } }, { scandal: 10 }] }] },
      { label: `Send {npc:marvin_fishkind} to threaten her`, fx: [{ cash: -800 }, { legal: { press: 4 } }, { npc: 'tess_kilbride', amt: -10 }] },
      { label: `Take it on the chin`, fx: [{ scandal: 8 }, { legal: { press: 6 } }] }
    ] },

  { id: 'kayfabe_wife_blabs', title: `A Wife Talks to the Newspaper`, weight: 2,
    when: { minDay: 100, tier: [1, 5], need: ['wrestler'] },
    text: `{w}'s ex-wife calls the local paper and tells them everything: the finishes, the checks, the doctors. The paper's headline is delicious and her lawyer's name is remarkably well-formed. {w} is paralyzed in his kitchen.`,
    choices: [
      { label: `Pay her to retract ($1,500)`, fx: [{ cash: -1500 }, { loyalty: 'w', amt: 12 }, { legal: { press: -2 } }] },
      { label: `Let it ride`, fx: [{ scandal: 7 }, { legal: { press: 5 } }] },
      { label: `Send {npc:marvin_fishkind}`, fx: [{ cash: -1000 }, { npc: 'marvin_fishkind', amt: 4 }, { legal: { press: -3 } }] }
    ] },

  { id: 'kayfabe_ref_leaks', title: `The Referee Spills the Beans`, weight: 2,
    when: { minDay: 80, tier: [1, 5], need: ['seat:promoter'] },
    text: `A retired referee, Elmer, tells a bar crowd the finish to every championship match of the past decade. He is drunk, loud and has a very accurate memory. A local TV man is among the crowd.`,
    choices: [
      { label: `Buy Elmer a pension ($600)`, fx: [{ cash: -600 }, { legal: { press: -3 } }] },
      { label: `Send the boys to talk`, fx: [{ scandal: 4 }, { legal: { press: 3 } }, { mob: 2 }] },
      { label: `Laugh it off`, fx: [{ rep: -2 }] }
    ] },

  { id: 'kayfabe_cop_wants_proof', title: `A Cop Demands a Shoot`, weight: 2,
    when: { minDay: 60, tier: [1, 4], need: ['wrestler', 'heel'] },
    text: `A big-bellied cop climbs into the ring at {town} and tells {w} he's "a joke and a fraud". {w} has a split second to decide whether to work him, shoot him or sell for him. The crowd is very polite for four whole seconds.`,
    choices: [
      { label: `Sell it for the cop`, fx: [{ heat: 'w', amt: -6 }, { fans: 60 }] },
      { label: `Squash him`, fx: [{ jail: 'w', days: 2 }, { scandal: 8 }, { heat: 'w', amt: 15 }] },
      { label: `Pull him aside, quietly`, fx: [{ cash: -50 }, { npc: 'sheriff_tate', amt: 3 }] }
    ] },

  { id: 'kayfabe_driver_leaks', title: `The Driver Talks`, weight: 2,
    when: { minDay: 80, tier: [1, 4], need: ['wrestler', 'face'] },
    text: `A heel and a babyface share a ride because the babyface's car died. They stop for gas, and a lady at the pump sees them laughing. The next day, her sister tells the whole parish. {w} is accused of being "a fraud with a friend".`,
    choices: [
      { label: `Work an angle about it`, fx: [{ heat: 'w', amt: 10 }, { fans: 40 }] },
      { label: `Deny it flatly`, fx: [{ scandal: 3 }] },
      { label: `Fine both for the ride`, fx: [{ cash: 300 }, { locker: -3 }] }
    ] },

  // ===================== BLOOD / CAGE =====================
  { id: 'blade_job_too_deep', title: `The Blade Went Too Deep`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['wrestler', 'blood'] },
    text: `{w} cut himself and kept going. He has hit an artery. Blood spurts onto the referee, the front row and an old lady's wig. The ring doctor yells for towels and for the first time in his life tells the truth about his kit.`,
    choices: [
      { label: `Rush him to the ER ($900)`, fx: [{ cash: -900 }, { injure: 'w', days: 21 }, { loyalty: 'w', amt: 14 }] },
      { label: `Finish the match`, fx: [{ chance: 0.5, then: [{ heat: 'w', amt: 18 }, { fans: 70 }], else: [{ injure: 'w', days: 40 }, { scandal: 10 }, { legal: { commission: 4 } }] }] },
      { label: `Call it an accident`, fx: [{ legal: { commission: 3 } }, { scandal: 4 }] }
    ] },

  { id: 'hepatitis_scare', title: `A Hepatitis Scare`, weight: 2,
    when: { minDay: 120, tier: [1, 6], need: ['seat:promoter', 'blood'], years: [1985, 1989] },
    text: `A wrestler who bled on three other wrestlers tests positive for hepatitis. The locker room has become a medical drama with a large, nervous cast. Every razor blade is suddenly a topic of conversation.`,
    choices: [
      { label: `Pay for tests ($1,500)`, fx: [{ cash: -1500 }, { locker: 4 }, { legal: { commission: -2 } }] },
      { label: `Ban blading for a month`, fx: [{ fans: -70 }, { locker: 2 }] },
      { label: `Cover it up`, fx: [{ chance: 0.4, then: [{ locker: -4 }], else: [{ scandal: 16 }, { legal: { press: 10, commission: 8 } }, { locker: -10 }] }] }
    ] },

  { id: 'blood_ban_commission_town', title: `The Commissioner Stops the Blood`, weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['seat:promoter', 'blood'] },
    text: `{npc:comm_dunphy} sits at ringside with a clipboard and a stopwatch and ends a match the moment blood appears. "Rule 14," he says. The crowd throws their popcorn. The wrestlers, smartly, change the finish.`,
    choices: [
      { label: `Argue the rule`, fx: [{ legal: { commission: 4 } }, { npc: 'comm_dunphy', amt: -4 }] },
      { label: `Switch to a no-blood finish`, fx: [{ fans: -40 }, { legal: { commission: -2 } }, { rep: 1 }] },
      { label: `Offer him a ringside table ($100)`, fx: [{ cash: -100 }, { chance: 0.3, then: [{ npc: 'comm_dunphy', amt: 4 }], else: [{ legal: { commission: 6 } }, { scandal: 4 }] }] }
    ] },

  { id: 'cage_match_planning', title: `A Cage Match for the Ages`, weight: 3,
    when: { minDay: 100, tier: [2, 6], need: ['seat:promoter', 'cage'] },
    text: `The steel cage costs $4,000 to build and $6,000 to tear down. The fans want to see it. The fire marshal wants to see the plans. The two wrestlers want to see the doctor, but they won't tell you why.`,
    choices: [
      { label: `Go all out with the cage ($4,000)`, fx: [{ cash: -4000 }, { fans: 200 }, { rep: 4 }, { chance: 0.25, then: [{ injure: 'w', days: 14 }], else: [] }] },
      { label: `Use a cheap cage ($1,500)`, fx: [{ cash: -1500 }, { fans: 100 }, { rep: 2 }] },
      { label: `Skip it`, fx: [{ fans: -30 }] }
    ] },

  { id: 'cage_collapse', title: `The Cage Comes Down`, weight: 2,
    when: { minDay: 120, tier: [2, 6], need: ['seat:promoter', 'cage'] },
    text: `The cage has been bolted together with a friend's welding and a lot of optimism. During the finish, a corner post tears loose and a whole wall tilts. A heel grabs the ropes and dives. The photographers get the shot of a lifetime.`,
    choices: [
      { label: `Sell it as part of the show`, fx: [{ fans: 160 }, { rep: 3 }, { chance: 0.4, then: [{ injure: 'w', days: 21 }], else: [] }] },
      { label: `Rush in the medics ($700)`, fx: [{ cash: -700 }, { loyalty: 'w', amt: 8 }] },
      { label: `Blame the builder`, fx: [{ legal: { commission: 4 } }, { scandal: 5 }] }
    ] },

  { id: 'blood_in_a_cage', title: `Crimson Mask`, weight: 2,
    when: { minDay: 80, tier: [2, 6], need: ['wrestler', 'blood', 'cage'] },
    text: `{w} bleeds from the forehead in a cage match in {town}, a crimson mask that the photographers love and the commissioner hates. A woman in the front row faints, a man in the next row stands up and cheers. It's the picture on every sports page.`,
    choices: [
      { label: `Let him keep going`, fx: [{ heat: 'w', amt: 18 }, { fans: 120 }, { legal: { commission: 4 } }] },
      { label: `Stop the match`, fx: [{ loyalty: 'w', amt: 6 }, { fans: -30 }] },
      { label: `Pay off the commissioner ($700)`, fx: [{ cash: -700 }, { legal: { commission: -4 } }, { npc: 'comm_ward', amt: 4 }] }
    ] },

  { id: 'blade_mix_up_ref', title: `The Referee Sees the Razor`, weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['wrestler', 'blood'] },
    text: `A fan snaps a photograph of {w} with a razor blade between two fingers and a bit of tape. The photo ends up in a local paper with the caption "Smoking Gun". The match is, remarkably, unaffected.`,
    choices: [
      { label: `Buy the negative ($200)`, fx: [{ cash: -200 }, { legal: { press: -2 } }] },
      { label: `Publicly deny`, fx: [{ chance: 0.5, then: [{ rep: 1 }], else: [{ scandal: 6 }, { legal: { commission: 3 } }] }] },
      { label: `Turn it into an angle: "The Razor"`, fx: [{ heat: 'w', amt: 12 }, { fans: 70 }] }
    ] },

  { id: 'hardway_busted_open', title: `Busted Open the Hard Way`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['wrestler'] },
    text: `A chair shot goes wrong and {w} is opened up above the eye, for real this time. The doctor looks like a man who has seen too much of it. The crowd, who doesn't know the difference, goes berserk.`,
    choices: [
      { label: `Stitch him up ($300)`, fx: [{ cash: -300 }, { injure: 'w', days: 12 }, { loyalty: 'w', amt: 6 }] },
      { label: `Send him back out`, fx: [{ heat: 'w', amt: 14 }, { chance: 0.4, then: [{ injure: 'w', days: 28 }], else: [] }] },
      { label: `Take out the chair-swinger`, fx: [{ locker: -3 }, { cash: 200 }] }
    ] },

  { id: 'cage_door_stuck', title: `The Cage Door Won't Open`, weight: 2,
    when: { minDay: 80, tier: [2, 6], need: ['seat:promoter', 'cage'] },
    text: `The padlock jammed. Two wrestlers, a referee and a ring announcer are locked inside a steel cage while the building empties and the maintenance man looks for bolt cutters. The ring announcer has begun to pray.`,
    choices: [
      { label: `Cut the cage open`, fx: [{ cash: -500 }, { fans: 60 }, { rep: 1 }] },
      { label: `Call the fire department`, fx: [{ scandal: 4 }, { legal: { press: 3 } }, { fans: 80 }] },
      { label: `Let them out slowly`, fx: [{ fans: 100 }, { heat: 'w', amt: 6 }] }
    ] },

  { id: 'blood_bath_fans_faint', title: `Fans Faint in Row Three`, weight: 2,
    when: { minDay: 90, tier: [1, 5], need: ['seat:promoter', 'blood'] },
    text: `A particularly gory match leaves four fans in row three horizontal. The first aid man runs back and forth with smelling salts and a grim, irreverent smile. The ushers keep the cameras off the faces.`,
    choices: [
      { label: `Pay for the hospital bills ($800)`, fx: [{ cash: -800 }, { rep: 2 }] },
      { label: `Keep it quiet`, fx: [{ chance: 0.5, then: [{ fans: 40 }], else: [{ scandal: 8 }, { legal: { press: 5 } }] }] },
      { label: `Tone down the next show`, fx: [{ fans: -40 }, { legal: { commission: -2 } }] }
    ] },

  // ===================== NATIONAL ERA =====================
  { id: 'nat_cable_deal_offer', title: `A Cable Deal Knocks`, weight: 3,
    when: { minDay: 200, tier: [4, 6], need: ['seat:promoter'], years: [1983, 1986] },
    text: `A suit from a cable network flies in on a private plane to offer a deal: your show goes out to 8 million homes if you give them the rights, an exclusive slot and ten percent of the souvenirs. He also wants your announcer's mustache, which is very distinctive.`,
    choices: [
      { label: `Sign the deal ($2,500/wk)`, fx: [{ cash: -2500 }, { rep: 8 }, { fans: 400 }, { legal: { press: 3 } }] },
      { label: `Negotiate for a lower fee ($1,500/wk)`, fx: [{ chance: 0.5, then: [{ cash: -1500 }, { rep: 6 }, { fans: 300 }], else: [{ rep: -2 }] }] },
      { label: `Stay local`, fx: [{ rep: 1 }, { locker: 1 }] }
    ] },

  { id: 'nat_ppv_disaster', title: `The Pay-Per-View Goes Dark`, weight: 2,
    when: { minDay: 220, tier: [4, 6], need: ['national', 'seat:promoter'], years: [1985, 1989] },
    text: `At 9:03 p.m., with the Heavyweight Title match two minutes away, the satellite feed drops to a test pattern. Three million homes see a man in a plaid jacket reading a weather report. The phone lines melt.`,
    choices: [
      { label: `Offer refunds ($100,000)`, fx: [{ cash: -100000 }, { rep: 4 }] },
      { label: `Replay the show for free`, fx: [{ cash: -30000 }, { fans: 200 }, { rep: 2 }] },
      { label: `Blame the cable company`, fx: [{ rep: -6 }, { legal: { press: 6 } }, { fans: -200 }] }
    ] },

  { id: 'nat_rock_star_wants_in', title: `A Rock Star Wants In`, weight: 3,
    when: { minDay: 200, tier: [4, 6], need: ['national', 'seat:promoter'], years: [1984, 1989] },
    text: `A spiky-haired rock singer shows up in a limo with a manager, three assistants and a tiger-print suit. He wants to manage {w}, appear on your TV and, it appears, be hit by something. His record company will promote the show.`,
    choices: [
      { label: `Make him a manager ($40,000)`, fx: [{ cash: -40000 }, { rep: 8 }, { fans: 600 }, { scandal: 4 }] },
      { label: `Let him appear in one angle`, fx: [{ cash: -12000 }, { rep: 3 }, { fans: 200 }] },
      { label: `Turn him down`, fx: [{ rep: -1 }] }
    ] },

  { id: 'nat_bootleg_merch', title: `Bootleg T-Shirts Everywhere`, weight: 3,
    when: { minDay: 180, tier: [3, 6], need: ['seat:promoter'], years: [1984, 1989] },
    text: `A man named Gene sells shirts in the parking lot with a poor imitation of your logo, three misspelled names and a bad flavor of ink. He claims it's "a tribute". His inventory is bigger than yours.`,
    choices: [
      { label: `Send {npc:bobo_santiago} to seize them`, fx: [{ cash: 1500 }, { scandal: 3 }, { npc: 'bobo_santiago', amt: 4 }] },
      { label: `Sue ($1,200)`, fx: [{ cash: -1200 }, { chance: 0.5, then: [{ cash: 5000 }], else: [] }] },
      { label: `License him officially`, fx: [{ cash: 2500 }, { rep: 1 }] }
    ] },

  { id: 'nat_merch_boom', title: `The Merchandise Boom`, weight: 3,
    when: { minDay: 220, tier: [4, 6], need: ['national', 'seat:promoter'], years: [1985, 1989] },
    text: `Kids are demanding action figures, lunchboxes and bedsheets of your wrestlers. A toy company executive in a bad suit says "units" a lot. The word "licensing" makes your accountant sweat with joy.`,
    choices: [
      { label: `Sign the toy deal`, fx: [{ cash: 15000 }, { rep: 3 }, { fans: 300 }] },
      { label: `Make your own toys ($8,000)`, fx: [{ cash: -8000 }, { chance: 0.5, then: [{ cash: 25000 }], else: [{ cash: -3000 }] }] },
      { label: `Hold out for a better deal`, fx: [{ chance: 0.4, then: [{ cash: 30000 }], else: [{ rep: -2 }] }] }
    ] },

  { id: 'nat_syndication_hustle', title: `A Syndication Hustler`, weight: 3,
    when: { minDay: 120, tier: [3, 6], need: ['tv', 'seat:promoter'], years: [1982, 1988] },
    text: `A guy named Burt, with a briefcase and a mustache, says he can put your show on forty stations in forty cities. His fee: twenty percent and a "marketing allowance". His references include a man who was sentenced for fraud.`,
    choices: [
      { label: `Sign with Burt ($1,800/wk)`, fx: [{ cash: -1800 }, { fans: 250 }, { rep: 3 }] },
      { label: `Negotiate your own stations`, fx: [{ cash: -600 }, { fans: 100 }] },
      { label: `Pass`, fx: [{ rep: 1 }] }
    ] },

  { id: 'nat_stadium_gamble', title: `The Stadium Show`, weight: 2,
    when: { minDay: 250, tier: [5, 6], need: ['seat:promoter', 'national'], years: [1985, 1989] },
    text: `A stadium manager says the dome is available on the one weekend you have no other plans. It seats 70,000 people. You've never drawn 7,000. The ticket man is already printing numbers with an unusual number of zeros.`,
    choices: [
      { label: `Go for it ($75,000)`, fx: [{ cash: -75000 }, { chance: 0.55, then: [{ cash: 220000 }, { rep: 14 }, { fans: 800 }], else: [{ cash: 20000 }, { rep: -4 }] }] },
      { label: `Book the smaller arena ($20,000)`, fx: [{ cash: -20000 }, { cash: 50000 }, { rep: 3 }] },
      { label: `Stay home`, fx: [{ rep: -1 }] }
    ] },

  { id: 'nat_celebrity_guest_ref', title: `A Football Star Wants to Referee`, weight: 2,
    when: { minDay: 200, tier: [4, 6], need: ['national', 'seat:promoter'], years: [1985, 1989] },
    text: `A famous defensive lineman wants to be guest referee at your supercard. He is 6'4" and wears a headband, and shows up with a cousin who hands out cards. The ring crew is already measuring for a bigger shirt.`,
    choices: [
      { label: `Pay him ($50,000)`, fx: [{ cash: -50000 }, { rep: 7 }, { fans: 450 }] },
      { label: `Offer a lower fee ($20,000)`, fx: [{ chance: 0.4, then: [{ cash: -20000 }, { rep: 5 }, { fans: 250 }], else: [{ rep: -1 }] }] },
      { label: `Offer him a role as a ring announcer`, fx: [{ cash: -5000 }, { rep: 2 }, { fans: 120 }] }
    ] },

  { id: 'nat_ppv_buyrate_fiasco', title: `The Buy Rate Is a Rumor`, weight: 2,
    when: { minDay: 240, tier: [4, 6], need: ['national', 'seat:promoter'], years: [1985, 1989] },
    text: `The cable companies tell you only 80,000 homes bought your supercard. Your accountant sums up at 140,000. The cable guy keeps checking his watch. "Estimates," he says, "are a funny thing."`,
    choices: [
      { label: `Audit the cable companies ($6,000)`, fx: [{ cash: -6000 }, { chance: 0.5, then: [{ cash: 40000 }], else: [{ cash: -2000 }] }] },
      { label: `Take the number`, fx: [{ rep: 1 }] },
      { label: `Threaten to leave PPV`, fx: [{ chance: 0.4, then: [{ cash: 15000 }], else: [{ rep: -4 }] }] }
    ] },

  { id: 'nat_syndicate_hits_you', title: `A Network Wants Your Show`, weight: 2,
    when: { minDay: 240, tier: [4, 6], need: ['seat:promoter', 'tv'], years: [1985, 1989] },
    text: `A big broadcast network offers a Saturday-night special. They want the show "family-friendly", "minus the blood" and "with a tag line". The network executive wears a tie so tight his words come out in italics.`,
    choices: [
      { label: `Sign the network deal`, fx: [{ cash: 25000 }, { rep: 8 }, { legal: { commission: -3 } }, { fans: -50 }] },
      { label: `Negotiate to keep the blood`, fx: [{ chance: 0.4, then: [{ cash: 20000 }, { rep: 6 }], else: [{ rep: -2 }] }] },
      { label: `Stay with cable`, fx: [{ rep: 1 }] }
    ] },

  { id: 'nat_cartoon_pitch', title: `The Cartoon Pitch`, weight: 2,
    when: { minDay: 260, tier: [4, 6], need: ['national', 'seat:promoter'], years: [1985, 1989] },
    text: `An animation studio wants to make a Saturday-morning series about your stars fighting aliens, the Loch Ness Monster and a talking hamburger. Your champion is drawn with muscles bigger than his head. He likes it.`,
    choices: [
      { label: `Take the deal`, fx: [{ cash: 20000 }, { fans: 400 }, { rep: 3 }] },
      { label: `Demand creative control`, fx: [{ chance: 0.4, then: [{ cash: 35000 }, { rep: 4 }], else: [{ rep: -1 }] }] },
      { label: `Refuse; "kayfabe is reality"`, fx: [{ rep: 1 }, { locker: 2 }] }
    ] },

  { id: 'nat_rock_wrestling_video', title: `A Music Video Shoot`, weight: 2,
    when: { minDay: 200, tier: [3, 6], need: ['national', 'wrestler'], years: [1984, 1989] },
    text: `A pop singer wants {w} in her new music video, wearing a leopard-print cape and glaring at a chorus line. The producer says it will be shown on a new network that plays only music. The editor has no idea what kayfabe is.`,
    choices: [
      { label: `Do it ($5,000 fee)`, fx: [{ cash: 5000 }, { fans: 250 }, { rep: 3 }, { pop: 'w', amt: 6 }] },
      { label: `Make her pay triple`, fx: [{ chance: 0.4, then: [{ cash: 15000 }], else: [{ rep: -1 }] }] },
      { label: `Pass`, fx: [{ morale: 'w', amt: -3 }] }
    ] },

  { id: 'nat_raided_stars', title: `The National Promotion Offers a Contract`, weight: 3,
    when: { minDay: 180, tier: [2, 6], need: ['wrestler', 'seat:promoter'], years: [1984, 1989] },
    text: `A national promotion mails {w} a contract with three times his current salary, a guaranteed Japan tour and a company car. It's four pages long and one of them is a tax shelter. {w} doesn't ask you about it. He asks the post office to hold his mail.`,
    choices: [
      { label: `Match the offer ($300/wk)`, fx: [{ cash: -300 }, { loyalty: 'w', amt: 14 }] },
      { label: `Let him go with a handshake`, fx: [{ quit: 'w' }, { rep: -2 }] },
      { label: `Threaten a lawsuit`, fx: [{ chance: 0.35, then: [{ loyalty: 'w', amt: 6 }], else: [{ quit: 'w' }, { scandal: 5 }] }] }
    ] },

  { id: 'nat_tv_ratings_war', title: `Saturday Night Ratings War`, weight: 2,
    when: { minDay: 220, tier: [3, 6], need: ['tv', 'seat:promoter', 'national'], years: [1985, 1989] },
    text: `The national promotion puts a free show on Saturday night opposite yours, with a famous cartoon-voiced announcer and fireworks. You have one hour to answer. Your announcer has laryngitis, so you do it with a puppet.`,
    choices: [
      { label: `Book a surprise return ($4,000)`, fx: [{ cash: -4000 }, { fans: 200 }, { rep: 3 }] },
      { label: `Go home early`, fx: [{ fans: -120 }, { rep: -3 }] },
      { label: `Counter-program with a local legend`, fx: [{ cash: -1500 }, { fans: 90 }] }
    ] },

  { id: 'nat_hot_tag_finale', title: `The Record Gate`, weight: 2,
    when: { minDay: 240, tier: [5, 6], need: ['seat:promoter', 'national'], years: [1985, 1989] },
    text: `The big show is a total sellout and the promoter of the arena asks, a little nervously, if there is some way to bring more chairs. You find eight hundred in a church basement. Backstage, someone sets up a champagne bar.`,
    choices: [
      { label: `Add the extra seats ($1,500)`, fx: [{ cash: -1500 }, { cash: 25000 }, { rep: 4 }, { legal: { commission: 3 } }] },
      { label: `Keep it safe`, fx: [{ cash: 10000 }, { rep: 2 }] },
      { label: `Raise ticket prices`, fx: [{ cash: 18000 }, { fans: -40 }, { scandal: 3 }] }
    ] },

  { id: 'nat_steroid_press_1989', title: `The Steroid Question`, weight: 3,
    when: { minDay: 300, tier: [3, 6], need: ['seat:promoter'], years: [1988, 1989] },
    text: `A reporter from a big newspaper asks, on camera, how many of your wrestlers are "taking something". Your marketing man says "none". The reporter smiles because, in the camera frame behind you, a wrestler is carrying a duffel bag labeled "vitamins".`,
    choices: [
      { label: `Say "none"`, fx: [{ chance: 0.5, then: [{ legal: { press: 2 } }], else: [{ legal: { press: 12, feds: 8 } }, { scandal: 10 }] }] },
      { label: `Announce a testing program ($3,000)`, fx: [{ cash: -3000 }, { legal: { press: -6, feds: -3 } }, { locker: -6 }] },
      { label: `Change the subject`, fx: [{ legal: { press: 4 } }] }
    ] },

  // ===================== WRESTLER SEAT =====================
  { id: 'ws_road_life_motel', title: `Six Guys, One Room, One Bathroom`, weight: 3,
    when: { minDay: 10, tier: [0, 4], need: ['seat:wrestler'] },
    text: `The Western Motor Court gave you a room with two beds, one iron and six wrestlers. By midnight there's a card game, a hot plate and somebody's boot in the sink. Your back is a coat hanger. You do not remember the last time you slept on a mattress.`,
    choices: [
      { label: `Sleep in the car`, fx: [{ injure: 'w', days: 2 }, { morale: 'w', amt: -4 }] },
      { label: `Join the card game`, fx: [{ chance: 0.5, then: [{ money: 'w', amt: 120 }], else: [{ money: 'w', amt: -180 }, { vice: 'w', key: 'gamble', amt: 3 }] }] },
      { label: `Pay for your own room ($25)`, fx: [{ money: 'w', amt: -25 }, { morale: 'w', amt: 5 }] }
    ] },

  { id: 'ws_booker_politics', title: `The Booker Has a Favourite`, weight: 3,
    when: { minDay: 30, tier: [1, 5], need: ['seat:wrestler'] },
    text: `The booker's brother-in-law has been working the semi-main for six weeks. He's slow, he's sloppy and he wears a purple cape. You haven't had a main-event finish since March. The booker waves you off with a cigar and a shrug.`,
    choices: [
      { label: `Kiss the ring (and the cigar)`, fx: [{ push: 'w', amt: 6 }, { morale: 'w', amt: -4 }] },
      { label: `Complain loudly`, fx: [{ chance: 0.4, then: [{ push: 'w', amt: 10 }], else: [{ push: 'w', amt: -10 }, { loyalty: 'w', amt: -8 }] }] },
      { label: `Slip the booker $100`, fx: [{ money: 'w', amt: -100 }, { push: 'w', amt: 8 }] }
    ] },

  { id: 'ws_japan_tour_offer', title: `Three Weeks in Japan`, weight: 3,
    when: { minDay: 100, tier: [2, 6], need: ['seat:wrestler'], years: [1982, 1989] },
    text: `A smiling man in a thin tie slides a contract across the table and says "Sayonara" to your current booker. Three weeks, good pay, bullet trains, and a country that treats wrestling as a religion. You'll lose some weight, some skin and some money in the bars.`,
    choices: [
      { label: `Sign and go ($6,000)`, fx: [{ money: 'w', amt: 6000 }, { miss: 'w', days: 21 }, { pop: 'w', amt: 8 }, { stat: 'w', key: 'tech', amt: 3 }] },
      { label: `Hold out for more`, fx: [{ chance: 0.5, then: [{ money: 'w', amt: 9000 }, { miss: 'w', days: 21 }, { pop: 'w', amt: 10 }], else: [{ push: 'w', amt: -4 }] }] },
      { label: `Decline; stay in your territory`, fx: [{ loyalty: 'w', amt: 4 }, { morale: 'w', amt: -2 }] }
    ] },

  { id: 'ws_steroid_before_push', title: `The Doctor Offers a Vial`, weight: 3,
    when: { minDay: 90, tier: [2, 5], need: ['seat:wrestler'], years: [1983, 1989] },
    text: `The booker is planning a big push and tells you quietly that you need to "look the part". The ring doctor leaves a vial and a needle on the bench and says nothing. The needle is very bright under the dressing-room lights.`,
    choices: [
      { label: `Start the cycle`, fx: [{ vice: 'w', key: 'roids', amt: 10 }, { stat: 'w', key: 'looks', amt: 6 }, { push: 'w', amt: 8 }, { legal: { feds: 1 } }] },
      { label: `Decline`, fx: [{ push: 'w', amt: -4 }, { morale: 'w', amt: 2 }] },
      { label: `Try a vitamin shot instead`, fx: [{ money: 'w', amt: -40 }, { stat: 'w', key: 'looks', amt: 2 }] }
    ] },

  { id: 'ws_pain_pills_offer', title: `Take Two and Call Me After`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['seat:wrestler'] },
    text: `Your knee is a wet sponge. Candy-Man Voss pats your shoulder and opens a pill bottle with a smile that's had a lot of work. "Just for the road," he says, and "just for the pain", and "just for tonight". Each phrase sounds more convincing.`,
    choices: [
      { label: `Take a few`, fx: [{ vice: 'w', key: 'pills', amt: 5 }, { morale: 'w', amt: 4 }] },
      { label: `Take the bottle`, fx: [{ vice: 'w', key: 'pills', amt: 12 }, { npc: 'doc_voss', amt: 6 }] },
      { label: `Refuse`, fx: [{ injure: 'w', days: 6 }, { loyalty: 'w', amt: 3 }] }
    ] },

  { id: 'ws_ring_rat_trouble', title: `A Lady Friend Brings a Lawyer`, weight: 2,
    when: { minDay: 60, tier: [1, 5], need: ['seat:wrestler'] },
    text: `A woman you met in {town} shows up in the dressing room with a baby carriage, a sister and a man in a rented suit. She says the baby has your chin. The baby is wearing a fake moustache. The man says he's an attorney.`,
    choices: [
      { label: `Pay a settlement ($500)`, fx: [{ money: 'w', amt: -500 }, { scandal: 2 }] },
      { label: `Take a paternity test`, fx: [{ chance: 0.5, then: [{ morale: 'w', amt: 6 }], else: [{ money: 'w', amt: -1200 }, { scandal: 8 }] }] },
      { label: `Run`, fx: [{ miss: 'w', days: 3 }, { scandal: 4 }] }
    ] },

  { id: 'ws_sandbagged_by_champ', title: `The Champ Plays Rough`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['seat:wrestler', 'champ'] },
    text: `The champion has no intention of putting you over. In the ring, he slaps your chest, punches your mouth and whispers "You'll go home tonight." You can lie down, fight back or break his nose. Each of these is a career decision.`,
    choices: [
      { label: `Sell it and go along`, fx: [{ push: 'w', amt: -2 }, { loyalty: 'w', amt: 4 }] },
      { label: `Shoot back`, fx: [{ chance: 0.5, then: [{ pop: 'w', amt: 12 }, { push: 'w', amt: 6 }], else: [{ injure: 'w', days: 14 }, { push: 'w', amt: -10 }] }] },
      { label: `Complain to the booker`, fx: [{ push: 'w', amt: 3 }, { locker: -4 }] }
    ] },

  { id: 'ws_payoff_shorted', title: `The Envelope Is Light`, weight: 3,
    when: { minDay: 30, tier: [1, 5], need: ['seat:wrestler'] },
    text: `You count the envelope twice. Four hundred was the promise; two-seventy is the reality. "Expenses," says the promoter, pointing at a clipboard. The clipboard says "Hall rental, balloons and Charlie". You've never met Charlie.`,
    choices: [
      { label: `Take it`, fx: [{ money: 'w', amt: 270 }, { morale: 'w', amt: -6 }] },
      { label: `Demand the rest`, fx: [{ chance: 0.5, then: [{ money: 'w', amt: 400 }, { loyalty: 'w', amt: -3 }], else: [{ push: 'w', amt: -8 }, { money: 'w', amt: 150 }] }] },
      { label: `Take it and a ringside seat for your cousin`, fx: [{ money: 'w', amt: 270 }, { loyalty: 'w', amt: 2 }] }
    ] },

  { id: 'ws_loan_shark_borrow', title: `Short on the Rent`, weight: 2,
    when: { minDay: 40, tier: [0, 4], need: ['seat:wrestler'] },
    text: `The rent is due, the truck needs a clutch and your cousin's wedding is Saturday. {npc:dewey_tolliver} knows you from the dressing room, and offers $500 at 3% a week "to a friend". He seems to have a lot of friends with sore knees.`,
    choices: [
      { label: `Borrow $500`, fx: [{ money: 'w', amt: 500 }, { loan: { lender: 'shark_dewey', amt: 500 } }, { chain: 'ws_shark_pays_visit', days: 30 }, { flag: 'wsSharkDebt' }] },
      { label: `Ask the bank`, fx: [{ chance: 0.35, then: [{ money: 'w', amt: 500 }, { loan: { lender: 'bank', amt: 500 } }], else: [{ morale: 'w', amt: -4 }] }] },
      { label: `Skip the wedding`, fx: [{ morale: 'w', amt: -6 }] }
    ] },

  { id: 'ws_shark_pays_visit', title: `A Man Is Waiting by Your Truck`, weight: 1,
    when: { minDay: 40, tier: [0, 5], need: ['seat:wrestler', 'loan'], reqFlag: 'wsSharkDebt' },
    text: `The man leans on your truck with a toothpick in his mouth and tells you the interest is due. He walks slowly around the truck and taps the hood. "Nice truck," he says. "Be a shame if it got a flat. Or two."`,
    choices: [
      { label: `Pay up ($300)`, fx: [{ money: 'w', amt: -300 }, { npc: 'dewey_tolliver', amt: 3 }] },
      { label: `Fight him`, fx: [{ chance: 0.4, then: [{ pop: 'w', amt: 5 }, { npc: 'dewey_tolliver', amt: -8 }], else: [{ injure: 'w', days: 18 }, { money: 'w', amt: -400 }] }] },
      { label: `Promise to pay next week`, fx: [{ injure: 'w', days: 4 }, { morale: 'w', amt: -4 }] }
    ] },

  { id: 'ws_japan_injury', title: `A Stiff Welcome in Tokyo`, weight: 2,
    when: { minDay: 120, tier: [2, 6], need: ['seat:wrestler'], years: [1983, 1989] },
    text: `You were told Japanese wrestling is "strong style". Nobody explained that "strong" means "a forearm to the jaw". The ring is hard, the crowd is silent and your opponent keeps bowing as he breaks your ribs.`,
    choices: [
      { label: `Work the style, earn their respect`, fx: [{ pop: 'w', amt: 8 }, { injure: 'w', days: 14 }, { stat: 'w', key: 'tech', amt: 2 }] },
      { label: `Cut the tour short`, fx: [{ money: 'w', amt: -1200 }, { loyalty: 'w', amt: -4 }] },
      { label: `Drink it off`, fx: [{ vice: 'w', key: 'drink', amt: 6 }, { injure: 'w', days: 21 }] }
    ] },

  { id: 'ws_dui_bail', title: `A Trooper Wants a Photograph`, weight: 3,
    when: { minDay: 30, tier: [0, 5], need: ['seat:wrestler'] },
    text: `The trooper walks up to your window in the middle of the night with a flashlight and an autograph book. He's a fan, he tells you, and he'd love it if you'd blow into a very small tube. The tube says "Alco-Sensor".`,
    choices: [
      { label: `Sign and blow`, fx: [{ chance: 0.5, then: [{ morale: 'w', amt: 2 }], else: [{ money: 'w', amt: -800 }, { scandal: 5 }, { jail: 'w', days: 1 }] }] },
      { label: `Offer $100`, fx: [{ chance: 0.5, then: [{ money: 'w', amt: -100 }], else: [{ scandal: 8 }, { jail: 'w', days: 3 }] }] },
      { label: `Call the booker for bail`, fx: [{ money: 'w', amt: -200 }, { push: 'w', amt: -4 }, { vice: 'w', key: 'drink', amt: 3 }] }
    ] },

  { id: 'ws_title_shot_bribe', title: `A Title Shot Costs Two Grand`, weight: 2,
    when: { minDay: 100, tier: [2, 5], need: ['seat:wrestler'] },
    text: `The booker's cousin says that for two thousand, a title shot could appear in your future. He points at a map, a stopwatch and a cigar. "It's an investment," he says, as if you are buying a duplex.`,
    choices: [
      { label: `Pay it ($2,000)`, fx: [{ money: 'w', amt: -2000 }, { push: 'w', amt: 15 }, { legal: { commission: 1 } }] },
      { label: `Pay $800`, fx: [{ money: 'w', amt: -800 }, { chance: 0.5, then: [{ push: 'w', amt: 8 }], else: [] }] },
      { label: `Earn it the long way`, fx: [{ stat: 'w', key: 'psychology', amt: 2 }] }
    ] },

  { id: 'ws_gambling_poker_road', title: `The Backseat Poker Game`, weight: 3,
    when: { minDay: 30, tier: [0, 5], need: ['seat:wrestler', 'vice:gamble'] },
    text: `A hand of five-card draw at 60 miles an hour somewhere in Arkansas. You have a full house, kings over nines, and so does the man across from you. You look at the pot, at the dashboard, at the dim and useless sun.`,
    choices: [
      { label: `Go all in ($600)`, fx: [{ chance: 0.5, then: [{ money: 'w', amt: 1200 }, { vice: 'w', key: 'gamble', amt: 4 }], else: [{ money: 'w', amt: -600 }, { vice: 'w', key: 'gamble', amt: 6 }] }] },
      { label: `Fold`, fx: [{ morale: 'w', amt: -2 }] },
      { label: `Split the pot`, fx: [{ money: 'w', amt: 150 }, { locker: 2 }] }
    ] },

  { id: 'ws_coke_party', title: `The After-Party in Room 212`, weight: 3,
    when: { minDay: 100, tier: [2, 6], need: ['seat:wrestler'], years: [1983, 1989] },
    text: `The party is in a suite with a mirror, a rolled twenty, a rock singer and two men who say they're "in music". Somebody offers you a line. The ceiling fan says yes, the mirror says no, and a very large hand points to the door.`,
    choices: [
      { label: `Join in`, fx: [{ vice: 'w', key: 'coke', amt: 10 }, { vice: 'w', key: 'party', amt: 6 }, { morale: 'w', amt: 6 }] },
      { label: `Hang out sober`, fx: [{ vice: 'w', key: 'party', amt: 3 }, { push: 'w', amt: 2 }] },
      { label: `Leave`, fx: [{ morale: 'w', amt: -2 }] }
    ] },

  { id: 'ws_ref_screwjob_you', title: `The Referee Screws You`, weight: 2,
    when: { minDay: 60, tier: [1, 5], need: ['seat:wrestler'] },
    text: `You were supposed to win. The referee, a shy man with a cough, made a very fast count that wasn't. The champion walked off with the belt, the promoter smiled, and you were left feeling like a man who'd been robbed in public.`,
    choices: [
      { label: `Take it quietly`, fx: [{ loyalty: 'w', amt: 4 }, { push: 'w', amt: -2 }] },
      { label: `Slug the ref`, fx: [{ heat: 'w', amt: 15 }, { money: 'w', amt: -250 }, { scandal: 5 }] },
      { label: `Demand a rematch`, fx: [{ chance: 0.5, then: [{ push: 'w', amt: 6 }], else: [{ push: 'w', amt: -4 }] }] }
    ] },

  { id: 'ws_deal_with_mob', title: `A Man Offers You a Side Job`, weight: 2,
    when: { minDay: 120, tier: [2, 6], need: ['seat:wrestler'] },
    text: `A guy in a camel-hair coat tells you that you've a "lovely build" and a "nice reputation for discretion". He offers $500 a week to be a "greeter" at a club. The club has no windows and the greeter wears a gun.`,
    choices: [
      { label: `Take the job`, fx: [{ money: 'w', amt: 500 }, { mob: 8 }, { scandal: 4 }, { legal: { feds: 3 } }] },
      { label: `Say no, politely`, fx: [{ mob: -2 }] },
      { label: `Take it for one week`, fx: [{ money: 'w', amt: 500 }, { mob: 3 }] }
    ] },

  { id: 'ws_retire_pressure', title: `The Doctor Says Retire`, weight: 2,
    when: { minDay: 200, tier: [1, 6], need: ['seat:wrestler'] },
    text: `Your back has lost a fight to a floor. A doctor you actually trust says the next hard bump could put you in a wheelchair. You think about your pension, which is a shoebox. You think about the people who love you, which is a shorter list.`,
    choices: [
      { label: `Retire with dignity`, fx: [{ retire: 'w' }, { rep: 4 }] },
      { label: `Take a year off`, fx: [{ miss: 'w', days: 90 }, { money: 'w', amt: -1500 }] },
      { label: `Keep wrestling`, fx: [{ injure: 'w', days: 30 }, { pop: 'w', amt: 3 }, { vice: 'w', key: 'pills', amt: 5 }] }
    ] },

  { id: 'ws_loan_shark_enforcers_you', title: `They Come for Your Knees`, weight: 1,
    when: { minDay: 60, tier: [0, 5], need: ['seat:wrestler', 'loan'], reqFlag: 'wsSharkDebt' },
    text: `Two guys with a tire iron are waiting in the hotel lobby. They aren't there for the sandwiches. They describe your knees in detail, and the details are, you realize, accurate.`,
    choices: [
      { label: `Pay it all ($1,000)`, fx: [{ money: 'w', amt: -1000 }, { npc: 'dewey_tolliver', amt: 5 }] },
      { label: `Fight your way out`, fx: [{ chance: 0.3, then: [{ pop: 'w', amt: 8 }], else: [{ injure: 'w', days: 30 }, { money: 'w', amt: -500 }] }] },
      { label: `Get the booker to pay`, fx: [{ push: 'w', amt: -6 }, { loyalty: 'w', amt: 6 }] }
    ] },

  // ===================== MANAGER SEAT =====================
  { id: 'ms_paid_by_the_heel', title: `Your Man Is a Heel, Your Wallet Is Light`, weight: 3,
    when: { minDay: 30, tier: [1, 5], need: ['seat:manager'] },
    text: `You manage a heel who draws heat like a magnet, and the promoter pays you in exposure. You need a loan, a coat and a cane. A man at the door offers all three for a small piece of your future.`,
    choices: [
      { label: `Take $1,000 from {npc:miss_odessa}`, fx: [{ money: 'w', amt: 1000 }, { loan: { lender: 'shark_odessa', amt: 1000 } }] },
      { label: `Ask the promoter for an advance`, fx: [{ chance: 0.5, then: [{ money: 'w', amt: 400 }], else: [{ push: 'w', amt: -4 }] }] },
      { label: `Make do`, fx: [{ morale: 'w', amt: -3 }] }
    ] },

  { id: 'ms_cane_in_the_ring', title: `The Cane Comes Out`, weight: 3,
    when: { minDay: 20, tier: [1, 5], need: ['seat:manager'] },
    text: `Your wrestler is losing. The referee's back is turned, and you are holding a cane. You think about the tradition, the heat and your reputation for subtle crimes. The crowd screams your name in a way that does not sound affectionate.`,
    choices: [
      { label: `Hit your own man's opponent`, fx: [{ heat: 'w', amt: 20 }, { push: 'w', amt: 4 }, { scandal: 3 }] },
      { label: `Hand it to your wrestler`, fx: [{ heat: 'w', amt: 10 }, { legal: { commission: 1 } }] },
      { label: `Leave the cane in the dressing room`, fx: [{ heat: 'w', amt: -4 }] }
    ] },

  { id: 'ms_client_wants_out', title: `Your Client Wants a New Manager`, weight: 2,
    when: { minDay: 80, tier: [1, 5], need: ['seat:manager'] },
    text: `Your biggest client has been seen at lunch with a larger, louder manager in a fur coat. The new manager has a nicer car, a better mouth and a very visible ring. Your client says "it's not personal", which is, of course, the most personal thing a person can say.`,
    choices: [
      { label: `Raise his cut`, fx: [{ money: 'w', amt: -300 }, { loyalty: 'w', amt: 12 }] },
      { label: `Cut a promo on the new manager`, fx: [{ heat: 'w', amt: 12 }, { loyalty: 'w', amt: -4 }] },
      { label: `Let him go`, fx: [{ quit: 'w' }, { money: 'w', amt: 400 }] }
    ] },

  { id: 'ms_booker_corruption', title: `The Booker Wants a Kickback`, weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['seat:manager'] },
    text: `Your client's push is nothing but a push away. The booker says it'll cost you a quarter of your take. "It's how the business works," he says, adjusting a hat. "It's how everything works."`,
    choices: [
      { label: `Pay the kickback`, fx: [{ money: 'w', amt: -400 }, { push: 'w', amt: 8 }] },
      { label: `Refuse`, fx: [{ push: 'w', amt: -6 }, { loyalty: 'w', amt: 4 }] },
      { label: `Blackmail him`, fx: [{ chance: 0.4, then: [{ push: 'w', amt: 14 }, { mob: 2 }], else: [{ scandal: 8 }, { push: 'w', amt: -12 }] }] }
    ] },

  { id: 'ms_manager_steals_the_show', title: `You Steal the Show`, weight: 2,
    when: { minDay: 40, tier: [1, 5], need: ['seat:manager'] },
    text: `You cut a promo so good that the crowd forgets your wrestler is even in the ring. The booker winks, the other wrestlers scowl, and your client discovers a fresh and vivid love of his own mic.`,
    choices: [
      { label: `Hog the mic again`, fx: [{ pop: 'w', amt: 6 }, { loyalty: 'w', amt: -8 }] },
      { label: `Share the spotlight`, fx: [{ loyalty: 'w', amt: 6 }, { heat: 'w', amt: 4 }] },
      { label: `Ask for a raise`, fx: [{ money: 'w', amt: 300 }, { push: 'w', amt: -2 }] }
    ] },

  { id: 'ms_bribe_ref', title: `A Referee Has a Price`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['seat:manager'] },
    text: `The referee for tonight's match is a man with a gambling problem and a mouth full of cigar. He'll turn his head at the right moment for the right amount. His accent is thick, his price is not.`,
    choices: [
      { label: `Pay him $100`, fx: [{ money: 'w', amt: -100 }, { heat: 'w', amt: 8 }, { legal: { commission: 1 } }] },
      { label: `Pay him $50`, fx: [{ chance: 0.5, then: [{ money: 'w', amt: -50 }, { heat: 'w', amt: 6 }], else: [{ scandal: 4 }] }] },
      { label: `Do it honestly`, fx: [{ heat: 'w', amt: -2 }] }
    ] },

  { id: 'ms_client_overdoses', title: `Your Client Is Not Answering`, weight: 2,
    when: { minDay: 120, tier: [1, 5], need: ['seat:manager'] },
    text: `You knock on the motel door for twenty minutes. The manager hands you a key with a face like a funeral. Inside, your client is slumped in a chair with a bottle and a half-written promo. His eyes are open and are not looking at anything.`,
    choices: [
      { label: `Call an ambulance`, fx: [{ injure: 'w', days: 18 }, { loyalty: 'w', amt: 20 }, { money: 'w', amt: -400 }] },
      { label: `Call {npc:doc_voss}`, fx: [{ npc: 'doc_voss', amt: 4 }, { injure: 'w', days: 10 }, { scandal: 5 }] },
      { label: `Do nothing`, fx: [{ chance: 0.5, then: [{ die: 'w' }, { scandal: 15 }], else: [{ injure: 'w', days: 30 }, { loyalty: 'w', amt: -20 }] }] }
    ] },

  { id: 'ms_mob_manager_offer', title: `A Man Wants to Be Your Silent Partner`, weight: 2,
    when: { minDay: 90, tier: [2, 6], need: ['seat:manager'] },
    text: `A tall man named Mr. Gallo buys you a steak and offers a half-share in your stable. He is tall, tan and has no neck. "I take care of problems," he says, "especially the ones I make."`,
    choices: [
      { label: `Take the deal`, fx: [{ money: 'w', amt: 2000 }, { mob: 12 }, { legal: { feds: 3 } }] },
      { label: `Take a small cut`, fx: [{ money: 'w', amt: 600 }, { mob: 4 }] },
      { label: `Decline`, fx: [{ mob: -6 }] }
    ] },

  { id: 'ms_fan_attacks_manager', title: `A Fan Goes for the Manager`, weight: 3,
    when: { minDay: 30, tier: [1, 5], need: ['seat:manager'] },
    text: `The crowd hates you so much that an old woman hits you with her purse. A man behind her swings a folding chair. You have only a cane, a coat and a very nice vocabulary. Your wrestler is looking the other way.`,
    choices: [
      { label: `Run for the dressing room`, fx: [{ heat: 'w', amt: 6 }, { morale: 'w', amt: -3 }] },
      { label: `Hit the woman back`, fx: [{ scandal: 8 }, { heat: 'w', amt: 18 }, { legal: { press: 3 } }] },
      { label: `Bow, and offer her a ticket`, fx: [{ fans: 40 }, { heat: 'w', amt: -2 }] }
    ] },

  { id: 'ms_rival_manager_feud', title: `A Rival Manager Wants Your Slot`, weight: 2,
    when: { minDay: 60, tier: [1, 5], need: ['seat:manager'] },
    text: `A younger manager with better hair and worse morals has been telling people you are "washed". He sends you a card with a picture of a gravestone. He signs it "Your friend". You hate it in a way that makes you feel alive.`,
    choices: [
      { label: `Cut a promo on him`, fx: [{ heat: 'w', amt: 14 }, { push: 'w', amt: 4 }] },
      { label: `Pay a goon to scare him`, fx: [{ money: 'w', amt: -200 }, { scandal: 4 }, { push: 'w', amt: 3 }] },
      { label: `Ignore him`, fx: [{ morale: 'w', amt: -3 }] }
    ] },

  // ===================== MISC UNDERWORLD, GAMBLING, DEATH, JAIL =====================
  { id: 'misc_bookie_tips', title: `The Bookie Knows the Finish`, weight: 3,
    when: { minDay: 40, tier: [1, 5], need: ['seat:promoter'] },
    text: `{npc:rosie_odds} leans over a New Orleans bar and says she knows who wins Saturday's main event. She even knows the move. Somebody on your payroll has been talking to somebody who knows somebody.`,
    choices: [
      { label: `Find the leak ($500)`, fx: [{ cash: -500 }, { locker: -3 }, { npc: 'rosie_odds', amt: -4 }] },
      { label: `Change the finish`, fx: [{ rep: 1 }, { npc: 'rosie_odds', amt: -6 }, { locker: 1 }] },
      { label: `Take a cut of her action`, fx: [{ cash: 700 }, { mob: 3 }, { legal: { feds: 2 } }] }
    ] },

  { id: 'misc_gambling_debt_wrestler', title: `A Wrestler Is in Deep to a Bookie`, weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['wrestler', 'vice:gamble'] },
    text: `{w} owes {npc:slim_ruddick} nine thousand dollars and has been seen sleeping in his truck. Slim tells you he understands. He also tells you where {w} lives, what he drives and the name of his mother.`,
    choices: [
      { label: `Pay it ($4,000)`, fx: [{ cash: -4000 }, { loyalty: 'w', amt: 22 }, { vice: 'w', key: 'gamble', amt: -4 }] },
      { label: `Offer to throw a match`, fx: [{ rep: -3 }, { cash: 1500 }, { npc: 'slim_ruddick', amt: 6 }, { legal: { feds: 3 } }] },
      { label: `Cut him loose`, fx: [{ fire: 'w' }, { locker: -4 }] }
    ] },

  { id: 'misc_arrest_for_dealing', title: `A Wrestler Is Arrested for Dealing`, weight: 2,
    when: { minDay: 150, tier: [1, 5], need: ['wrestler', 'vice:coke'], years: [1983, 1989] },
    text: `{w} was caught selling little white envelopes at a rest area off I-40. The envelopes were labeled "souvenirs". The arresting officer is a ring-rat cousin and a true believer, and has been waiting a long time for this.`,
    choices: [
      { label: `Hire {npc:marvin_fishkind} ($2,500)`, fx: [{ cash: -2500 }, { chance: 0.5, then: [{ legal: { feds: -2 } }], else: [{ jail: 'w', days: 30 }, { scandal: 12 }] }] },
      { label: `Let him sit`, fx: [{ jail: 'w', days: 45 }, { scandal: 10 }, { loyalty: 'w', amt: -15 }] },
      { label: `Pay bail ($3,000)`, fx: [{ cash: -3000 }, { loyalty: 'w', amt: 14 }, { scandal: 6 }] }
    ] },

  { id: 'misc_wrestler_dies_overdose', title: `A Funeral in {town}`, weight: 1,
    when: { minDay: 250, tier: [1, 6], need: ['wrestler', 'vice:pills', 'vice:drink'], years: [1984, 1989] },
    text: `The phone rings at 6 a.m., and the voice on the line is clinical. {w} didn't wake up. He was only 34. The funeral is a sea of dark suits, big hands and men who don't know where to stand. The preacher mentions the Lord. The wrestlers mention everything else.`,
    choices: [
      { label: `Pay for the funeral ($3,000)`, fx: [{ cash: -3000 }, { die: 'w' }, { locker: 8 }, { legal: { press: 3 } }] },
      { label: `Hold a benefit show`, fx: [{ die: 'w' }, { cash: 4000 }, { rep: 3 }, { locker: 10 }, { fans: 150 }] },
      { label: `Keep it quiet`, fx: [{ die: 'w' }, { locker: -8 }, { scandal: 10 }] }
    ] },

  { id: 'misc_jail_cell_angle', title: `A Night in the Drunk Tank`, weight: 3,
    when: { minDay: 30, tier: [0, 4], need: ['wrestler', 'vice:drink'] },
    text: `{w} spends the night in a cell with a snoring man, a scared kid and a plumber who keeps singing about Jesus. A deputy brings a baloney sandwich. Next morning, {w} wants his picture taken with the plumber.`,
    choices: [
      { label: `Bail him out ($200)`, fx: [{ cash: -200 }, { loyalty: 'w', amt: 8 }] },
      { label: `Leave him there`, fx: [{ jail: 'w', days: 3 }, { loyalty: 'w', amt: -6 }, { morale: 'w', amt: -8 }] },
      { label: `Book it as an angle`, fx: [{ heat: 'w', amt: 8 }, { fans: 40 }, { scandal: 3 }] }
    ] },

  { id: 'misc_fixer_cleans_up', title: `{npc:ray_calloway} Fixes a Problem`, weight: 2,
    when: { minDay: 120, tier: [2, 6], need: ['seat:promoter'] },
    text: `A feuding wrestler's girlfriend has told a reporter more than she should. Overnight, she changes her mind, and so does the reporter. No one will say how. A new carpet in the dressing room smells of lemon cleaner and secrets.`,
    choices: [
      { label: `Pay Ray ($4,000)`, fx: [{ cash: -4000 }, { npc: 'ray_calloway', amt: 12 }, { legal: { press: -6, feds: 4 } }] },
      { label: `Pay half now, half later`, fx: [{ cash: -2000 }, { npc: 'ray_calloway', amt: 4 }, { legal: { press: -3 } }] },
      { label: `Say you never heard of him`, fx: [{ npc: 'ray_calloway', amt: -10 }, { legal: { press: 5 } }] }
    ] },

  { id: 'misc_arson_for_insurance', title: `Insurance Arson Is a Terrible Idea`, weight: 2,
    when: { minDay: 100, tier: [0, 3], need: ['seat:promoter'] },
    text: `The barn has not sold out in a year. The roof leaks, the plumbing is a poem and the insurance policy has a very comforting sum. Your cousin has a can of gasoline and a nervous laugh. "Accidents happen," he says.`,
    choices: [
      { label: `Burn it down`, fx: [{ chance: 0.45, then: [{ cash: 12000 }, { legal: { irs: 4 } }], else: [{ jail: 'w', days: 14 }, { scandal: 20 }, { legal: { feds: 20, irs: 6 } }] }] },
      { label: `Sell the barn`, fx: [{ cash: 3500 }, { fans: -60 }] },
      { label: `Fix the roof`, fx: [{ cash: -1800 }, { rep: 1 }] }
    ] },

  { id: 'misc_fed_stakeout', title: `The Suburban Outside Your House`, weight: 2,
    when: { minDay: 160, tier: [2, 6], need: ['seat:promoter', 'mobfriend'], years: [1984, 1989] },
    text: `A brown sedan with a government look parks outside your house every night for a week. It has two men inside and a thermos. Your neighbors bring them casseroles. The big one waves, and his partner doesn't.`,
    choices: [
      { label: `Bring them coffee`, fx: [{ npc: 'fed_brannigan', amt: 4 }, { legal: { feds: 2 } }] },
      { label: `Lose them in traffic`, fx: [{ legal: { feds: 6 } }, { scandal: 3 }] },
      { label: `Call your lawyer`, fx: [{ cash: -900 }, { legal: { feds: -2 } }] }
    ] },

  { id: 'misc_reporter_bribe_returns', title: `Tess Kilbride Has a Tip`, weight: 2,
    when: { minDay: 120, tier: [1, 6], need: ['seat:promoter'], years: [1984, 1989] },
    text: `{npc:tess_kilbride} calls and says she isn't interested in you, but the commissioner is another matter. Maybe an exchange? She wants a name, a receipt or a ride in a ring truck. She says "off the record" the way other people say "amen".`,
    choices: [
      { label: `Give her the commissioner`, fx: [{ npc: 'comm_ward', amt: -20 }, { legal: { press: -4, commission: -4 } }, { npc: 'tess_kilbride', amt: 10 }] },
      { label: `Give her a different story`, fx: [{ npc: 'tess_kilbride', amt: 4 }, { rep: 1 }] },
      { label: `Hang up`, fx: [{ npc: 'tess_kilbride', amt: -6 }, { legal: { press: 3 } }] }
    ] },

  { id: 'misc_phony_bleed_towels', title: `Souvenir Blood Towels`, weight: 3,
    when: { minDay: 60, tier: [1, 5], need: ['seat:promoter', 'blood'] },
    text: `Your cousin Floyd sells white towels in the lobby, each one "stained with the actual blood of the champion". It is ketchup, red dye and a small amount of iodine. The line stretches out the door. A little girl asks if it is real. Floyd says it is.`,
    choices: [
      { label: `Back the scam`, fx: [{ cash: 1400 }, { scandal: 3 }, { legal: { press: 4 } }] },
      { label: `Sell them openly as "props"`, fx: [{ cash: 500 }, { rep: 1 }] },
      { label: `Shut it down`, fx: [{ rep: 1 }, { legal: { press: -1 } }] }
    ] },

  { id: 'misc_ticket_scalping_ring', title: `A Scalping Ring Works Your Parking Lot`, weight: 3,
    when: { minDay: 60, tier: [2, 5], need: ['seat:promoter'] },
    text: `Teenagers in letter jackets buy blocks of the best seats and resell them in the parking lot at triple price. They are unafraid of you, of the law and of their parents. You watch one of them counting twenties as he eats a hot dog.`,
    choices: [
      { label: `Take a cut`, fx: [{ cash: 900 }, { legal: { irs: 4 } }, { fans: -30 }] },
      { label: `Call the police`, fx: [{ rep: 1 }, { legal: { press: -1 } }] },
      { label: `Raise the face price`, fx: [{ cash: 400 }, { fans: -50 }] }
    ] },

  { id: 'misc_bank_calls_loan', title: `The Bank Calls Your Loan`, weight: 2,
    when: { minDay: 80, tier: [1, 5], need: ['loan', 'seat:promoter'] },
    text: `A banker with a clipboard and a red tie reads about your scandal in the morning paper and, by afternoon, wants his money back. He says it over the phone in an apologetic voice that suggests he is hiding behind a desk.`,
    choices: [
      { label: `Pay it off ($3,000)`, fx: [{ cash: -3000 }, { rep: 1 }] },
      { label: `Switch to a shark`, fx: [{ cash: 3000 }, { loan: { lender: 'shark_dewey', amt: 3000 } }, { flag: 'sharkDebt' }, { chain: 'shark_first_reminder', days: 25 }] },
      { label: `Stall`, fx: [{ scandal: 3 }, { legal: { press: 2 } }] }
    ] },

  { id: 'misc_lawyer_saves_you', title: `Fishkind Earns His Fee`, weight: 2,
    when: { minDay: 100, tier: [1, 6], need: ['seat:promoter'] },
    text: `You are charged with six things, three of which you remember. {npc:marvin_fishkind} appears at the courthouse, bows to the judge, files four motions and one threat, and the charges vanish. His bill arrives in an envelope that's heavier than the file.`,
    choices: [
      { label: `Pay the bill ($2,000)`, fx: [{ cash: -2000 }, { npc: 'marvin_fishkind', amt: 8 }, { scandal: -8 }] },
      { label: `Pay half and tickets`, fx: [{ cash: -1000 }, { npc: 'marvin_fishkind', amt: 2 }, { scandal: -4 }] },
      { label: `Stiff him`, fx: [{ npc: 'marvin_fishkind', amt: -14 }, { legal: { press: 3 } }] }
    ] }

];
