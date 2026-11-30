// PROTOTYPE - NOT FOR PRODUCTION
/*
 * Kayfabe Kings -- EVENTS (random events). Fictional. Effect keys are ONLY those in CONTRACT.md:
 * cash, rep, scandal, heat, pop, morale, loyalty, stat, injure, miss, fire, quit, turn, fans, locker, chance/then/else, flag, log.
 * when.tier = [min,max] of the promotion's current top venue tier. when.need = list of requirements.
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
    ] }

];
