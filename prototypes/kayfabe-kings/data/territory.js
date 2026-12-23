// PROTOTYPE - NOT FOR PRODUCTION
/*
 * Kayfabe Kings -- CIRCUITS (weekly town loops, TV shows) and NATIONAL (the big-league layer).
 * Towns, regions and general patterns are real (see research/territories-and-economics.md section 6);
 * every promotion, show name, station call sign, celebrity and Japanese promoter here is FICTIONAL.
 * dow: 0=Mon 1=Tue 2=Wed 3=Thu 4=Fri 5=Sat 6=Sun. Every loop town exists in HISTORY.regions[].towns.
 * Money is 1981 dollars (inflate by year). Celebrity fx keys: rep, fans, scandal, heat, gateMult (x gate for N shows), shows.
 */
window.CIRCUITS = {
  memphis: {
    tv: { name: 'Mid-South Saturday Slam', station: 'WKBM-5', town: 'Memphis', day: 5, format: 'Live studio audience at a local station, Saturday morning; two cameras, a folding-chair crowd, one hot angle a week.' },
    loop: [
      { dow: 0, town: 'Memphis' }, { dow: 1, town: 'Jackson, TN' }, { dow: 2, town: 'Jonesboro' },
      { dow: 3, town: 'Tupelo' }, { dow: 4, town: 'Nashville' }, { dow: 5, town: 'Paducah' }, { dow: 6, town: 'Louisville' }
    ],
    flagship: 'Memphis',
    notes: 'The Monday night building is the whole business: a full house in the big arena every week, then a rolling loop of small towns the rest of the week. Saturday TV sells Monday.',
    quirks: ['Monday-night Memphis outdraws every other date.', 'Saturday live TV can set the whole week\'s angle on fire.', 'Hot angles pay off in town after town, then burn out in six weeks.', 'Sheriffs in the small counties like a ringside seat and a quiet word.']
  },
  midsouth: {
    tv: { name: 'Bayou Championship Showdown', station: 'KSLA-12', town: 'Shreveport', day: 5, format: 'Taped weekly at a boys\' club gym in front of a few hundred; edited into a one-hour show for the whole state.' },
    loop: [
      { dow: 0, town: 'Lafayette' }, { dow: 1, town: 'Baton Rouge' }, { dow: 2, town: 'Shreveport' },
      { dow: 3, town: 'Little Rock' }, { dow: 4, town: 'Tulsa' }, { dow: 5, town: 'New Orleans' }, { dow: 6, town: 'Jackson' }
    ],
    flagship: 'New Orleans',
    notes: 'A long Louisiana-Oklahoma-Arkansas-Mississippi loop, with Tulsa and New Orleans as the big-money nights and the Superdome as a once-a-year dream.',
    quirks: ['Oil money: the whole circuit rises and falls with the barrel price.', 'Heels get stabbed in Shreveport.', 'Taped TV lets you do an edit-and-fix on a bad angle.', 'Louisiana commissioners expect envelopes and fresh crawfish.']
  },
  georgia: {
    tv: { name: 'Saturday Night Georgia Grapple', station: 'WTVX-17', town: 'Atlanta', day: 5, format: 'The big Saturday-evening slot, later beamed to cable systems nationwide. A live audience, a living-room set, a lot of ego.' },
    loop: [
      { dow: 0, town: 'Columbus' }, { dow: 1, town: 'Macon' }, { dow: 2, town: 'Augusta' },
      { dow: 3, town: 'Savannah' }, { dow: 4, town: 'Athens' }, { dow: 5, town: 'Atlanta' }, { dow: 6, town: 'Rome' }
    ],
    flagship: 'Atlanta',
    notes: 'The Atlanta building anchors the week and the Saturday evening TV slot gives the territory the loudest voice in the South.',
    quirks: ['The TV slot is worth more than the gate.', 'Superstation exposure makes every angle national.', 'Old-time Southern manners: gentlemen heels get the loudest boos.', 'Whoever owns the Saturday slot owns the territory.']
  },
  midatlantic: {
    tv: { name: 'Carolina Wrestling Time', station: 'WCNC-36', town: 'Charlotte', day: 2, format: 'Taped Wednesday in a Charlotte studio, then cut into Saturday-afternoon and weekend syndicated airings across six states.' },
    loop: [
      { dow: 0, town: 'Fayetteville' }, { dow: 1, town: 'Columbia' }, { dow: 2, town: 'Charlotte' },
      { dow: 3, town: 'Norfolk' }, { dow: 4, town: 'Charleston' }, { dow: 5, town: 'Greensboro' }, { dow: 6, town: 'Raleigh' }
    ],
    flagship: 'Greensboro',
    notes: 'A wide loop of mid-size civic centers with the big cities (Charlotte, Greensboro, Norfolk, Richmond) on a rotating two-to-four week cycle, and one Greenville or Fayetteville Monday every week.',
    quirks: ['Big cities run every few weeks; small ones every week.', 'A Thanksgiving-week supercard is the biggest night of the year.', 'Stock-car country: the crowd wants a hero and a villain, nothing in between.', 'Christmas week is a double-header run.']
  },
  florida: {
    tv: { name: 'Sunshine State Smackdown', station: 'WFLT-44', town: 'Tampa', day: 4, format: 'Taped in a converted garage studio in Tampa with about a hundred seats; a small crowd, big sound.' },
    loop: [
      { dow: 0, town: 'Orlando' }, { dow: 1, town: 'Jacksonville' }, { dow: 2, town: 'Miami' },
      { dow: 3, town: 'Fort Lauderdale' }, { dow: 4, town: 'Tampa' }, { dow: 5, town: 'West Palm Beach' }, { dow: 6, town: 'Sarasota' }
    ],
    flagship: 'Tampa',
    notes: 'A beach-town loop from Miami to Jacksonville with Tampa as the home studio and Orlando as the new big building.',
    quirks: ['Tourists, retirees and expats mean a mixed crowd.', 'Miami has its own mob and its own rules.', 'Every show is a hurricane risk in September.', 'Tampa studio is cheap but tiny.']
  },
  texas: {
    tv: { name: 'Lone Star Wrestling Hour', station: 'KDTX-33', town: 'Dallas', day: 5, format: 'Syndicated across Texas and Oklahoma from a Dallas studio audience, with a family drama as the main story arc.' },
    loop: [
      { dow: 0, town: 'Fort Worth' }, { dow: 1, town: 'Houston' }, { dow: 2, town: 'San Antonio' },
      { dow: 3, town: 'Austin' }, { dow: 4, town: 'Dallas' }, { dow: 5, town: 'Lubbock' }, { dow: 6, town: 'Amarillo' }
    ],
    flagship: 'Dallas',
    notes: 'Friday night at the Dallas Sportatorium is the anchor and Monday at Fort Worth is the second building. The rest of the week is long, empty miles to Houston, San Antonio and the plains.',
    quirks: ['Friday nights at the Sportatorium are the hottest ticket in the state.', 'Families, feuds and flashy ring entrances.', 'Distances are huge; the road is the opponent.', 'TV is syndicated to the whole Southwest.']
  },
  midwest: {
    tv: { name: 'North Star Wrestling Showcase', station: 'KMNS-11', town: 'Minneapolis', day: 5, format: 'A Saturday-night regional broadcast from Minneapolis with a hockey-arena crowd, later a cable network feed.' },
    loop: [
      { dow: 0, town: 'Duluth' }, { dow: 1, town: 'Sioux Falls' }, { dow: 2, town: 'Rochester' },
      { dow: 3, town: 'Madison' }, { dow: 4, town: 'Green Bay' }, { dow: 5, town: 'St. Paul' }, { dow: 6, town: 'Milwaukee' }
    ],
    flagship: 'St. Paul',
    notes: 'A cold-weather loop of civic centers and hockey arenas, with the St. Paul Civic Center for the big shows and Minneapolis the TV home.',
    quirks: ['The Upper Midwest likes wrestlers who can really wrestle.', 'Blizzards close half the loop every January.', 'Long drives through empty prairie.', 'The cable-TV deal pays more than half the shows combined.']
  },
  pacnw: {
    tv: { name: 'Northwest Mat Madness', station: 'KPTV-12', town: 'Portland', day: 5, format: 'Saturday-night show taped at the arena in front of a live crowd; a decades-old institution with a loyal, elderly audience.' },
    loop: [
      { dow: 0, town: 'Eugene' }, { dow: 1, town: 'Salem' }, { dow: 2, town: 'Seattle' },
      { dow: 3, town: 'Tacoma' }, { dow: 4, town: 'Spokane' }, { dow: 5, town: 'Portland' }, { dow: 6, town: 'Medford' }
    ],
    flagship: 'Portland',
    notes: 'A compact Oregon-Washington-Idaho loop. Portland is the home arena and the TV studio; everything else is a rotating small-town run.',
    quirks: ['A loyal old-fashioned fan base that distrusts cable.', 'Rain cancels more shows than any promoter.', 'A small budget, a big family feel.', 'Seattle and Tacoma are a bridge too far for most weeks.']
  },
  central: {
    tv: { name: 'Heartland Pro Wrestling', station: 'KCMO-9', town: 'Kansas City', day: 5, format: 'A Saturday-afternoon studio show with a farm-report-style set and a chatty host; a St. Louis cousin show airs Saturday night.' },
    loop: [
      { dow: 0, town: 'Wichita' }, { dow: 1, town: 'Topeka' }, { dow: 2, town: 'Omaha' },
      { dow: 3, town: 'Lincoln' }, { dow: 4, town: 'St. Louis' }, { dow: 5, town: 'Kansas City' }, { dow: 6, town: 'Springfield, MO' }
    ],
    flagship: 'Kansas City',
    notes: 'A farm-belt loop of mid-size towns around Kansas City, plus a big monthly St. Louis building run on a separate booking.',
    quirks: ['St. Louis is its own city with its own club and its own TV.', 'The cattle and crop markets drive the gate.', 'A tightly protected territory; invaders get a warm welcome and a cold exit.', 'A big Friday in St. Louis equals a month of small towns.']
  },
  northeast: {
    tv: { name: 'Big Apple Wrestling', station: 'WNYB-9', town: 'New York', day: 5, format: 'A slick taped studio show with celebrity guests and a ringside announcer in a tux, syndicated up and down the coast.' },
    loop: [
      { dow: 0, town: 'Allentown' }, { dow: 1, town: 'Hartford' }, { dow: 2, town: 'Providence' },
      { dow: 3, town: 'Springfield, MA' }, { dow: 4, town: 'Philadelphia' }, { dow: 5, town: 'New York' }, { dow: 6, town: 'Pittsburgh' }
    ],
    flagship: 'New York',
    notes: 'A monthly-arena territory: Madison-Square-class buildings once a month in the big cities, with weekly small-city dates in between. Big-city crowds, big-city politics.',
    quirks: ['Monthly arena shows in New York, Philadelphia, Boston, Washington and Baltimore.', 'Commissions are political; unions run the buildings.', 'The press is watching.', 'The big-money buildings are controlled by people who do not like to be asked questions.']
  }
};

window.NATIONAL = {
  cable: { name: 'SuperCable Wrestling Network', station: 'WTCS Superstation', unlock: 1984, costWeek: 2500, reach: 0.55,
    desc: 'Your show goes out on a cable superstation to millions of homes nationwide. A huge audience, a huge bill, and every other territory\'s fans can see you.' },
  syndication: { name: 'Sunday Syndication Package', station: 'Independent stations (UHF)', unlock: 1983, costWeek: 1800, reach: 0.4,
    desc: 'A packaged weekly show sold to dozens of independent UHF stations in different markets. Pay per market, make it back in merchandise.' },
  closedCircuit: { name: 'Closed-Circuit Supercard', unlock: 1983, cost: 40000, price: 12, reach: 0.25,
    desc: 'The big show is beamed live to arenas and theatres in a dozen cities. You take a share of every ticket in every building, and every building is watching your ring.' },
  ppv: { name: 'Pay-Per-View Spectacular', unlock: 1985, cost: 120000, price: 14.95, reach: 0.5,
    desc: 'The same supercard sold at home for $14.95 a head. Revenue is bigger, stakes are bigger, a bad finish costs a million dollars.' },
  venues: [
    { tier: 6, name: 'Rubber Bowl Stadium', cap: 40000, rent: 28000, ticket: 14, rep: 8, setup: 12000, notes: 'An open-air college stadium. Sunburn, sellout and a ring on a baseball diamond.' },
    { tier: 6, name: 'Meadowlands Complex', cap: 55000, rent: 55000, ticket: 18, rep: 12, setup: 24000, notes: 'A mega-complex off a turnpike exit, with enough parking to hold the Second Coming.' },
    { tier: 6, name: 'Cajun Superdome', cap: 70000, rent: 75000, ticket: 20, rep: 14, setup: 30000, notes: 'A domed stadium with a Mardi Gras hangover and a fire marshal who counts only twice.' },
    { tier: 6, name: 'Lone Star Dome', cap: 62000, rent: 68000, ticket: 19, rep: 13, setup: 26000, notes: 'Air-conditioned acres of Texas pride, a ring the size of a poker table and a cheerleader squad.' },
    { tier: 6, name: 'Motor City Dome', cap: 90000, rent: 120000, ticket: 24, rep: 20, setup: 45000, notes: 'The biggest indoor crowd in America. Inflatable roof, deflated egos.' },
    { tier: 6, name: 'Pacific Coliseum Bowl', cap: 78000, rent: 95000, ticket: 22, rep: 16, setup: 36000, notes: 'A sun-bleached California bowl with palm trees and parking-lot barbecue.' },
    { tier: 6, name: 'Capital Beltway Stadium', cap: 50000, rent: 52000, ticket: 17, rep: 11, setup: 20000, notes: 'Home of a football team and a lot of lobbyists. Politicians in the front row, cameras in every aisle.' },
    { tier: 6, name: 'Lakefront Field', cap: 45000, rent: 38000, ticket: 15, rep: 9, setup: 16000, notes: 'A lakefront ballpark where the wind off the water is the opening act.' }
  ],
  merch: [
    { id: 'programs', name: 'Event Programs', cost: 500, perHead: 0.6, unlock: 1981, desc: 'A glossy program with centre-fold posters and ads for a local chiropractor.' },
    { id: 'photos', name: '8x10 Autographed Photos', cost: 600, perHead: 0.5, unlock: 1981, desc: 'Black-and-white glossies, signed on a rolling table by a man who is sleeping off lunch.' },
    { id: 'posters', name: 'Posters', cost: 1500, perHead: 0.75, unlock: 1982, desc: 'Poster-sized pin-ups of your stars for the bedroom wall and the barn door.' },
    { id: 'tshirts', name: 'T-Shirts', cost: 4000, perHead: 1.5, unlock: 1983, desc: 'Cotton tees with a roaring face. They shrink in the wash. Fans buy another.' },
    { id: 'foam_fingers', name: 'Foam Fingers & Pennants', cost: 3000, perHead: 0.9, unlock: 1984, desc: 'Giant foam #1 fingers, the cheapest-made, best-selling item in the building.' },
    { id: 'action_figures', name: 'Action Figure Line', cost: 20000, perHead: 2.5, unlock: 1985, desc: 'Rubbery little figures with a real-gripping ring. A boom for kids and a bust for the cat.' },
    { id: 'cartoon', name: 'Saturday-Morning Cartoon', cost: 60000, perHead: 3.0, unlock: 1985, desc: 'An animated series where your stars fight aliens, ghosts and a hamburger monster. Lunchboxes sell like crazy.' },
    { id: 'rock_album', name: 'Rock Album', cost: 45000, perHead: 2.0, unlock: 1985, desc: 'A tie-in record with a famous guitarist, a wrestler on vocals and a power ballad about kayfabe.' },
    { id: 'video', name: 'Home Video Tapes', cost: 25000, perHead: 2.2, unlock: 1986, desc: 'Greatest-hits cassettes on VHS and Beta. The Beta ones are just a way to lose money fast.' },
    { id: 'video_game', name: 'Home Computer Game', cost: 35000, perHead: 1.8, unlock: 1987, desc: 'Eight-bit wrestling on a floppy disc. Terrible graphics, brilliant button-mashing.' },
    { id: 'lunchboxes', name: 'Lunchboxes & Trading Cards', cost: 12000, perHead: 1.4, unlock: 1986, desc: 'Metal lunchboxes and bubble-gum cards. The gum is the worst part.' }
  ],
  celebrities: [
    { id: 'rock_singer', name: 'Jett Lavigne', type: 'rock singer', cost: 60000, fx: { rep: 6, fans: 9000, gateMult: 1.35, shows: 4, scandal: 3 },
      desc: 'A teased-hair pop-rock sensation with a hit single and a bad habit of kicking the ropes. Teenage girls will buy tickets just to scream.' },
    { id: 'tv_actress', name: 'Dolly Marchetti', type: 'TV actress', cost: 45000, fx: { rep: 5, fans: 7000, gateMult: 1.25, shows: 3 },
      desc: 'A sitcom star from a hit family comedy. Brings a soft-focus smile and mothers who have never seen a headlock.' },
    { id: 'boxer', name: 'Marcus "Iron Mike" Delaney', type: 'boxer', cost: 90000, fx: { rep: 9, fans: 12000, gateMult: 1.5, shows: 2, heat: 10 },
      desc: 'A heavyweight contender with a left hook and a limousine. He wants to "box" your heel for real money.' },
    { id: 'football_star', name: 'Walter "Refrigerator" Weems', type: 'football star', cost: 70000, fx: { rep: 7, fans: 10000, gateMult: 1.4, shows: 3 },
      desc: 'A 320-pound defensive lineman and pop-culture hero. He squeezes into a ring, a tux and a very big rope.' },
    { id: 'talk_host', name: 'Rex Hollister', type: 'talk-show host', cost: 55000, fx: { rep: 6, fans: 8000, gateMult: 1.3, shows: 3, scandal: -2 },
      desc: 'A late-night host with a famous grin and a big mic. His show books a wrestler every month if the kayfabe stays on.' },
    { id: 'comedian', name: 'Skippy Barnes', type: 'stand-up comedian', cost: 25000, fx: { rep: 3, fans: 4000, gateMult: 1.15, shows: 2 },
      desc: 'A prank-loving comic who gets slapped, slammed and thrown from the ring for laughs.' },
    { id: 'strongman', name: 'Olaf "The Pillar" Brekke', type: 'strongman', cost: 35000, fx: { rep: 4, fans: 5000, gateMult: 1.2, shows: 2 },
      desc: 'A World\'s-Strongest-Man champion who pulls a truck, a plane and, with luck, a plot.' },
    { id: 'beauty_queen', name: 'Candace Lowry', type: 'beauty queen', cost: 30000, fx: { rep: 3, fans: 5000, gateMult: 1.15, shows: 3 },
      desc: 'A pageant winner turned sportscaster. Hands out belts, smiles into the camera and ignores the guy behind her with a chair.' },
    { id: 'tv_preacher', name: 'Brother Wendell Cobb', type: 'televangelist', cost: 20000, fx: { rep: 2, fans: 3500, gateMult: 1.1, shows: 2, scandal: 8 },
      desc: 'A hair-sprayed TV preacher who "casts out" the heel. The donation plate comes out for the match. Pending a scandal.' },
    { id: 'mayor', name: 'Mayor Frank "Tuxedo" Dolan', type: 'politician', cost: 15000, fx: { rep: 4, fans: 3000, gateMult: 1.08, shows: 2, scandal: 4 },
      desc: 'A mayor who loves a camera more than a vote. Throws the ceremonial first slam and promises to pass a "heel ban".' },
    { id: 'game_show_host', name: 'Chip Barker', type: 'game-show host', cost: 40000, fx: { rep: 5, fans: 6500, gateMult: 1.22, shows: 3 },
      desc: 'A permanently tanned daytime host who loves a prize wheel and a very large hammer.' },
    { id: 'baseball_slugger', name: 'Duke "The Hammer" Kowalski', type: 'baseball slugger', cost: 65000, fx: { rep: 7, fans: 9000, gateMult: 1.35, shows: 2 },
      desc: 'A home-run king who is allergic to losing and adores a bat. The fans hope he swings at a heel.' },
    { id: 'kung_fu_star', name: 'Master Lee Chang', type: 'martial-arts movie star', cost: 80000, fx: { rep: 8, fans: 11000, gateMult: 1.45, shows: 2, heat: 6 },
      desc: 'A B-movie action hero with a famous scream and a wooden dojo. He needs three takes and a stunt double.' }
  ],
  japan: { promos: [
    { id: 'jp_sakura', name: 'Sakura Pro-Wrestling Federation', fee: 9000, weeks: 3, desc: 'A prestigious tour on the main circuit. Bullet trains, bows and a heavyweight crowd that never makes a sound until the finish. Good pay, strict style.' },
    { id: 'jp_tora', name: 'Tora Strong-Style Alliance', fee: 12000, weeks: 4, desc: 'A hard-hitting promotion where stiff is the only style. The fans are polite, the opponents are not, and you will come home bruised and richer.' },
    { id: 'jp_daikoku', name: 'Daikoku International Wrestling', fee: 7000, weeks: 2, desc: 'A family-run outfit with a short tour of resorts and gyms. Pays less, hurts less and the sushi is excellent.' },
    { id: 'jp_kamikaze', name: 'Kamikaze Death-Match League', fee: 15000, weeks: 3, desc: 'A hardcore outfit with barbed wire, fluorescent bulbs and a clinic on speed dial. The pay is huge and the risk is bigger.' },
    { id: 'jp_hikari', name: 'Hikari Women\'s Wrestling', fee: 6000, weeks: 3, desc: 'A women\'s promotion with a mass teenage following, long tours and a ruthless pace. Pay is modest, the idolatry is not.' },
    { id: 'jp_mizu', name: 'Mizu Junior Heavyweight Circuit', fee: 8000, weeks: 3, desc: 'A technical circuit for light, fast fliers. Gymnastic pace, spotless style, and legs that remember it for a year.' }
  ] }
};
