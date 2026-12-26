# Strawberry Electric — unlock checklist (v1.12)

Source of truth: `src/config/milestones.ts`. "Games" = deals started (one move counts). "Wins" = games solved / cleared.

196 trophies · 167 decorations (18 of them profile icons) · 9 room spots · plus the repeatable Flower Shop. Every spot and category can also be left empty.

## Pacing (v1.5, kept in v1.6 and v1.7)

Everything is a grind except the intro set and the time-limited holiday packs. Sized for a heavy player at roughly 30 games a day. **Kept as in v1.4:** Front Left spot, Pressed Play, Tune In, Snack Break, Warp Zone, Big Brain, Opening Night, Figured It Out, and The Late Show (100 late games). **Pure wins (v1.5.2):** the Clean Sheet family counts wins with no hints *and* no Undo (trophies only; Clean Sheet joins the intro set). TV Top Left opens at 15 games so Tune In's topper has somewhere to go. Everything else needs at least ~2.3× the v1.4 goal, most 5–15×.

**v1.6 (12 tapes):** goals over the collection (Snack Break, Warp Zone, Big Brain, Channel Surfer, Squeaky Clean, Glow Up) ask for **any 9 different tapes**, so the three new tapes never take back something already earned; Mode Hopper stays at **27 modes** (any 27 of the 37). Perfect Day and its family mean all 9 of the day's Daily Tapes. Arrows and Bento keep their trophies, but their decor moved to the new tapes' tricks and records (Tape Return, Next Train, Butter Melt), and Smooth Operator, Clean Plate Club, Aged Cheddar and Extra Sharp were retired.

**v1.7 (15 tapes):** three new tapes (Pop Them! 2, Track Operator, Tape Jam) bring 16 new trophies, all grinds sized like the rest (fan 250 games, tricks 60–150, masters 40 runs per mode), plus Yard Master (Next Train) and Steady Hands (Butter Melt): 18 new in all. **None of those 18, nor Peak Service, has decor yet:** these 19 are the open hooks for the next decor batch. Next Train's Flow mode moved to Track Operator (as Endless): Peak Service moved with it under the same id, and the v6 store migration carries Flow's runs, wins, bests and feats over. Mode Hopper still asks for 27 modes (now any 27 of 44). Set goals still ask for any 9 tapes.

**v1.8 (16 tapes):** the old Tape Jam is now **Tape Return** and Night Drop took the **Tape Jam** name (the store's v7 migration renames every stat, so nothing is lost). The 19 open trophies from v1.7 now carry the new decor (12 posters, 4 hangers + the Plant Shelf, Pete); Peak Service stays trophy-only. Two new milestones bring the living decor: **Green Thumb** (24 days → the orchid, her first plant) and **Fresh Cut** (650 wins → the vase). Pocket Mahjong adds 6 trophies (trophy-only for now). Mode Hopper still asks for 27 modes (any 27 of 47).

**v1.11 (17 tapes, profiles):** Wordberry adds 5 trophies. Christmas is quick on purpose (one day opens most of it, a second day the lights, one full 9/9 Daily day the Winter Village); goals only went down, so nothing earned was taken back. Decor made for one person has an `audience`; Chris gets all of it. Each person only sees and counts their own trophies.

**v1.12 (17 tapes):** Next Train, Butter Melt and Pop Them! 2 are shelved, and Berry Chords, Paper Moon, Strawberry Fade and Triple Berry took over all 18 pieces of decor they gave. Old progress carries over, scaled to the new goal: a finished award stays earned and a half-finished one starts half full (`carry` / `moved()` in `milestones.ts`; stats for the shelved tapes are kept). Pop Them! 2 → Berry Chords and Triple Berry · Butter Melt → Paper Moon and Triple Berry · Next Train → Strawberry Fade. Trophy-only extras: Full Spectrum, and three for Triple Berry.

**Flower Shop (repeatable, not a milestone; v1.12 rules):** the vase is a present for everyone (the letter dated Dec 26, 2026; it comes with a Christmas Rose). It has its own place on the TV beside any toppers, so it needs no topper spot. Games played while the vase is *empty* grow the next stem in a rotation (Christmas Rose 50 games · Paperwhites 60 · Red Rose 80 · Amaryllis 110 · Winter Bouquet 150). A stem goes straight into the vase when the vase is out and lasts its real vase life (8 / 5 / 7 / 10 / 12 days); progress pauses while a flower blooms or waits, and each one can be earned again. A flower asks for water (💧) when it goes in and every 2 days; each drink it asked for adds half a day, and forgetting costs nothing. While the vase is put away its flower doesn't age, and an earned stem waits as long as it takes. Stored in `garden` (see `config/garden.ts`); the orchid grows only while it's out and watered (soil stays moist 3 days).

| Tier | Rough time | What lives here |
| --- | --- | --- |
| Intro | first sitting | The intro set above |
| First weeks | 1–4 weeks | 7–21 day goals, 150–500 wins, 500 games, the first room spots |
| 2–3 months | 6–12 weeks | 800–1,500 wins, 45–90 days, most trick trophies and the fastest tapes' fans |
| 4–6+ months | 4–8 months | 2,000–8,000 games, 400–2,000 Daily Tapes, 3,000 no-hint wins, every mode's score target 40 times |

A test plays a flawless 40-games-a-day month and checks it opens at most the intro set on day one, 10 items in week one and 35% of the collection after a month.

Poster copies: a poster can hang up to 4 times (there are 4 poster spots); the counter keeps tracking after that but earns nothing more. Each extra copy costs the milestone's goal again (Pressed Play: every 500 games).

## Room spots (in the order they tend to open)

| Spot | Milestone |
| --- | --- |
| Front Left | Play 1 game |
| TV Top Left | Play 15 games |
| Front Right | Play on 10 different days |
| Wallpaper | Play 150 games |
| Wall Hanger | Play 400 games |
| String | Play on 30 different days |
| TV Top Right | Play 800 games |
| Back Left | Play on 75 different days |
| Back Right | Play 2,000 games |

## Posters

| Decoration | Milestone | How to unlock |
| --- | --- | --- |
| Strawberry Wave | Pressed Play | Play 2 games |
| Baby Goats | Double Feature | Play 2 different tapes in one day, on 30 days |
| Slaughterhouse-Five | Book Club | Play on 60 different days |
| Twilight Saga: Twilight | The Late Show | Play 100 games between midnight and 4am |
| SpongeBob: Oh Boy, 3 AM | Midnight Snack | Play 250 games between midnight and 4am |
| Noah Kahn | Stick Season | Play on 150 different days |
| Mario Kart | Rainbow Road | Play on 180 different days |
| Jurassic Park: Amber | Couch Legend | Play 2,000 games |
| Barcelona: Sagrada Família | Roll Credits | Win 150 games |
| 487 | Blockbuster | Win 1,500 games |
| Sonic Pinball | Gotta Go Fast | Win 250 games in under 3 minutes each |
| Lisbon: The Tram | Three Weeks on the Couch | Play 21 days in a row |
| Red Rocks | Three-Month Membership | Play 90 days in a row |
| Mario Party | Daily Ritual | Finish 200 Daily Tapes |
| SpongeBob: Employee of the Month | Daily Devotee | Finish 400 Daily Tapes |
| New York: Chrysler Building | Tape Archivist | Finish 900 Daily Tapes |
| Chapman: Paws Up! | Paws Up | Finish all 9 Daily Tapes on 15 days |
| Haystack Rock | Perfect Season | Finish all 9 Daily Tapes on 45 days |
| Vote Vetter | Ratings Hit | Score 15,000 combined on 50 different days |
| Bikini Bottom: Salty Spitoon | Showstopper | Score 5,000 on a single Daily Tape, on 50 days |
| Mario Bros. Pixel | Chart Topper | Beat your own high score 250 times |
| Waluigi: Classic | No Peeking | Win 300 games with no hints |
| Jurassic Park: Sunset Rex | Galaxy Brain | Win 3,000 games with no hints |
| Bikini Bottom: Weenie Hut Jr's | Glow Up | Beat your warm-up average by 25% on 9 different tapes |
| Merry & Bright '26 | Deck the Walls | Play a game this season |
| Hello 2027 | Ring It In | Play a game this season |
| Barcelona: Gothic Quarter | Web Weaver | Play 250 games of Spider |
| Waluigi: Waluigi Time | Double Trouble | Win 25 two-suit games |
| SpongeBob: Pineapple House | Spinning Up | Beat your Spider warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Alani Nu | Barista | Play 250 games of Cafe Fizz |
| Sleepy Monk: Monastery Arch | Extra Shot | Beat your Cafe Fizz warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Sleepy Monk | Tea Time | Play 250 games of Zen Tiles |
| Porto: The Bridges | Still Water | Win 75 Zen Tiles games without Undo |
| Bikini Bottom: Goofy Goober's | Zen Master | Hit the score 40 times in every Zen Tiles mode: 60 tiles 3,400 · 90 tiles 5,200 · 120 tiles 8,000 |
| Bikini Bottom: Jellyfish Fields | Inner Peace | Beat your Zen Tiles warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Porto: Douro Valley | Hill Walker | Play 250 games of TriPeaks |
| Twilight Saga: New Moon | Chain Reaction | Chain 8+ cards in 75 games |
| Sevilla: Royal Alcázar | Summit | Score 6,000 in TriPeaks, 150 times |
| Bikini Bottom: Fry Cook Games | Higher Ground | Beat your TriPeaks warm-up average 100 times (the average of your first 5 finished games in a mode) |
| DK Jamboree | Pop Star | Play 250 games of Pop Them! |
| Sevilla: Flamenco | Barrel Blast | Pop 15+ at once in 100 games |
| New York: L'Industrie Pizza | Stamp Collector | Hit the score 40 times in every Pop Them! mode: Classic 1,800 · Refill 4,500 · Zen 16,000 · Hard 18,000 |
| SpongeBob: Free Balloon Day | Bigger Pop | Beat your Pop Them! warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Sardines | Number Cruncher | Play 250 games of Ten Crush |
| Sevilla: Real Betis | Front Page News | Clear the whole page 150 times |
| Mt. Bachelor | Sharper Pencil | Beat your Ten Crush warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Wallace & Gromit | Cracking Toast | Play 250 games of Sudoku |
| Twilight Saga: Breaking Dawn | Pen, Not Pencil | Solve 60 9×9 puzzles without one wrong number |
| Sevilla: Cathedral | Grid Genius | Hit the score 40 times in every Sudoku mode: 6×6 Easy 400 · 6×6 Medium 600 · 6×6 Hard 800 · 9×9 Easy 1,300 · 9×9 Medium 2,100 · 9×9 Hard 3,100 |
| SpongeBob: Imagination | Smarter Every Day | Beat your Sudoku warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Twilight Saga: Eclipse | Video Store Regular | Play 250 games of Tape Return |
| SpongeBob: Sky Flowers | Be Kind, Rewind | Free the Strawberry Electric tape in par (the fewest possible moves) 40 times |
| New York: Brooklyn Bridge | Paint Chip Collector | Play 250 games of Strawberry Fade |
| Barcelona: Park Güell | Smooth Blend | Finish 75 boards of Strawberry Fade |
| Lisbon: Pastéis de Nata | Eye for Color | Beat your Strawberry Fade warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Tillamook: Cheddar | Paper Trail | Play 250 games of Paper Moon |
| Tillamook: Ice Cream | Origami Master | Hit the score 40 times in every Paper Moon mode: Easy 1,700 · Medium 2,200 · Hard 2,700 |
| Concerts: Djo | Piano Lessons | Play 250 games of Berry Chords |
| Concerts: Arcy Drive | Big Number | Make a 384 tile in 50 games of Triple Berry |
| Concerts: flipturn | Twins! | Make a 192 tile in 75 games of Triple Berry |
| Concerts: Hippo Campus | Concert Pianist | Hit the score 40 times in every Berry Chords mode: 15 of each 2,200 · 25 of each 3,200 · 35 of each 4,500 |
| Luray Caverns | Signal Box Regular | Play 250 games of Track Operator |
| X-Rays: Ankle | No Wrong Turns | Win 60 Short or Full shifts without a single wrong platform |
| X-Rays: Elbow | Double Shift | Win 50 Full shifts (40 trains) |
| Yellow-Dog Dingo | On Schedule | Beat your Track Operator warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Zenon: Girl of the 21st Century | Night Owl | Play 250 games of Tape Jam |
| A Christmas Carol at Ford's | Perfect Return | Return every tape in par (the fewest possible moves) 60 times |
| Astoria: Fighting Fishermen | True Colors | Finish 60 Large boards of Strawberry Fade |
| Astoria: Sea Lion Docks | One More Swipe | Play 100 games of Triple Berry |

Concerts now also holds Red Rocks (its own milestone is unchanged).

## TV toppers

| Decoration | Milestone | How to unlock |
| --- | --- | --- |
| Bunny-Ear Antenna | Tune In | Play 15 games |
| Haystack Rock Frame | Weekend Rental | Play on 36 Saturdays or Sundays |
| Waluigi Figure | Flower Cup | Play 3,000 games |
| Slaughterhouse-Five Book | Page Turner | Win 300 games |
| Film Camera | Shutterbug | Win 500 games |
| Polaroid Camera | Say Cheese | Win 800 games |
| Shy Guy Figure | Mushroom Cup | Win 1,000 games |
| Lava Lamp | Hot Streak | Play 7 days in a row |
| Beanie Babies | Movie Marathon | Play 14 days in a row |
| Mini Chrysler Building | Tape Archivist | Finish 900 Daily Tapes |
| Kart Racer | Star Cup | Finish 600 Daily Tapes |
| Dino Figurines | Record Breaker | Beat your own high score 75 times |
| Banana Peel | Special Cup | Beat your own high score 400 times |
| GameCube | Big Brain | Win with no hints on 9 different tapes |
| Charlie Brown Tree '26 | A Little Love | Finish 3 Daily Tapes this season |
| Snow Globe '26 | Snow Day | Win 5 games this season |
| Snow Globe Winter Village '26 (wide) | Winter Village | Finish all 9 Daily Tapes in one day this season (or win 150 games) |
| Midnight Toast '27 | First Toast | Play a Daily Tape this season |
| L'Industrie Pizza Box | Eight-Legged Ace | Hit the score 40 times in every Spider mode: 1 suit 1,300 · 2 suits 1,100 |
| Sleepy Monk Cup | Head Mixologist | Hit the score 40 times in every Cafe Fizz mode: 4 drinks 650 · 5 drinks 900 · 6 drinks 1,100 |
| Tin of Sardines | Perfect Ten Page | Score 2,000 in Ten Crush, 150 times |
| Empty Tillamook Carton | Sharper Creases | Beat your Paper Moon warm-up average 100 times (the average of your first 5 finished games in a mode) |
| Orchid (living: grows while out and watered) | Green Thumb | Play on 24 different days (your first plant: an orchid) |
| Vase & Flowers (living: opens the Flower Shop) | Fresh Cut | Open the present in your mail (a vase, and flowers to earn for it) |
| Pete the Penguin (falls over now and then: tap to pick him up) | Rewound & Ready | Beat your Tape Jam warm-up average 100 times (the average of your first 5 finished games in a mode) |

## Alani Nu cans

| Decoration | Milestone | How to unlock |
| --- | --- | --- |
| Alani Pink Slush | Snack Break | Try 9 different tapes |
| Alani Witch's Brew | Morning Paper | Finish 100 Daily Tapes |
| Alani Hawaiian Shaved Ice | Perfect Day | Finish all 9 Daily Tapes on 5 days |

## Wall hangers

| Decoration | Milestone | How to unlock |
| --- | --- | --- |
| Wall Clock | Clocked In | Play 500 games |
| Disco Ball | Channel Surfer | Play 9 different tapes 50 times each |
| Strawberry Neon | The Grand Rewind | Play 8,000 games |
| Mini Hoop | On Fire | Win 50 in a row on one tape |
| Vinyl Record | Prime Time | Score 15,000 combined in a day of Daily Tapes, on 10 days |
| Vote Vetter Pennant | Ratings Hit | Score 15,000 combined on 50 different days |
| WAHH Neon | Purple Reign | Win 800 games with no hints |
| Christmas Countdown '26 | Counting Down | Play a game this season |
| Neon 2027 | Big Resolution | Play 25 games this season |
| Neon Cheese | A Thousand Cranes | Finish 50 Hard Paper Moon designs |
| Shot Glass Shelf | In the Loop | Close 3+ loops in one game of Berry Chords, 100 times |
| Krusty Krab Kitchen Window | Chief Dispatcher | Hit the score 40 times in every Track Operator mode: Short Shift 3,500 · Full Shift 8,000 · Endless 3,000 |
| Cross-Stitch: So It Goes | Overnight Crunch | Clear 75 Hard Tape Jams |
| Cross-Stitch: January 4th | Store Manager | Hit the score 40 times in every Tape Jam mode: Easy 1,300 · Medium 1,900 · Hard 2,600 |
| Plant Shelf (holds the vase or the orchid) | Practice Makes Perfect | Beat your Berry Chords warm-up average 100 times (the average of your first 5 finished games in a mode) |

## Wallpapers

| Decoration | Milestone | How to unlock |
| --- | --- | --- |
| Lavender | Home Sweet Home | Play on 14 different days |
| Basement Paneling | Binge Watcher | Play 40 games in one day, on 25 days |
| Sky Flowers | Flower Power | Play on 75 different days |
| Pixel Mario World | Warp Zone | Win on 9 different tapes |
| Tiki Bamboo | Tiki Time | Win 400 games |
| Douglas Fir under Northern Lights | Six-Week Rental | Play 45 days in a row |
| Red Rocks Dusk | Encore | Play 120 days in a row |
| Cannon Beach | High Tide | Finish all 9 Daily Tapes on 90 days |
| Waluigi Zigzag | Master of WAH | Win 1,500 games with no hints |
| Sage | Mode Hopper | Win 27 different game modes |
| Candy Cane Wrap '26 | Wrapped Up | Win 10 games this season |
| Midnight Fireworks '27 | Midnight Sparks | Win a Daily Tape this season |
| Strawberry Patch | Perfect Pour | Serve 75 full six-drink orders |
| Cheddar Wheel | Crisp Edges | Finish 40 Paper Moon designs in the fewest possible folds |

## Wall strings

| Decoration | Milestone | How to unlock |
| --- | --- | --- |
| Snowflakes | First Snow | Play on 21 different days |
| Cozy Strings | Memory Lane | Play on 40 different days |
| Waluigi's Decor | No Rewinds | Win 300 games without touching Undo |
| Christmas Bulbs '26 | All Is Bright | Welcome back! Play on 2 days this season |
| Hung Stockings '26 | Hung with Care | Win 3 games this season |

## Every trophy

### Couch time

| Milestone | How | Unlocks |
| --- | --- | --- |
| Pressed Play | Play 2 games | Strawberry Wave |
| Snack Break | Try 9 different tapes | Alani Pink Slush |
| Tune In | Play 15 games | Bunny-Ear Antenna |
| Home Sweet Home | Play on 14 different days | Lavender |
| Double Feature | Play 2 different tapes in one day, on 30 days | Baby Goats |
| First Snow | Play on 21 different days | Snowflakes |
| Clocked In | Play 500 games | Wall Clock |
| Memory Lane | Play on 40 different days | Cozy Strings |
| Book Club | Play on 60 different days | Slaughterhouse-Five |
| Weekend Rental | Play on 36 Saturdays or Sundays | Haystack Rock Frame |
| Binge Watcher | Play 40 games in one day, on 25 days | Basement Paneling |
| Channel Surfer | Play 9 different tapes 50 times each | Disco Ball |
| The Late Show | Play 100 games between midnight and 4am | Twilight Saga: Twilight |
| Midnight Snack | Play 250 games between midnight and 4am | SpongeBob: Oh Boy, 3 AM |
| Flower Power | Play on 75 different days | Sky Flowers |
| Green Thumb | Play on 24 different days (your first plant: an orchid) | Orchid |
| Stick Season | Play on 150 different days | Noah Kahn |
| Rainbow Road | Play on 180 different days | Mario Kart |
| Flower Cup | Play 3,000 games | Waluigi Figure |
| Couch Legend | Play 2,000 games | Jurassic Park: Amber |
| In Syndication | Play 4,000 games | Trophy only |
| The Grand Rewind | Play 8,000 games | Strawberry Neon |
| Past Your Bedtime | Play 10 games between midnight and 4am | Night Owl (icon) |
| Lift Off | Play on 10 different days | Rocket (icon) |

### Winning

| Milestone | How | Unlocks |
| --- | --- | --- |
| Opening Night | Win your first game | Popcorn |
| Roll Credits | Win 150 games | Barcelona: Sagrada Família |
| Page Turner | Win 300 games | Slaughterhouse-Five Book |
| Shutterbug | Win 500 games | Film Camera |
| Say Cheese | Win 800 games | Polaroid Camera |
| Blockbuster | Win 1,500 games | 487 |
| On Fire | Win 50 in a row on one tape | Mini Hoop |
| Gotta Go Fast | Win 250 games in under 3 minutes each | Sonic Pinball |
| No Rewinds | Win 300 games without touching Undo | Waluigi's Decor |
| Warp Zone | Win on 9 different tapes | Pixel Mario World |
| Mushroom Cup | Win 1,000 games | Shy Guy Figure |
| Tiki Time | Win 400 games | Tiki Bamboo |
| Fresh Cut | Open the present in your mail (a vase, and flowers to earn for it) | Vase & Flowers |
| Hall of Fame | Win 5,000 games | Trophy only |

### Day streaks

| Milestone | How | Unlocks |
| --- | --- | --- |
| Hot Streak | Play 7 days in a row | Lava Lamp |
| Movie Marathon | Play 14 days in a row | Beanie Babies |
| Three Weeks on the Couch | Play 21 days in a row | Lisbon: The Tram |
| Six-Week Rental | Play 45 days in a row | Douglas Fir under Northern Lights |
| Three-Month Membership | Play 90 days in a row | Concerts: Red Rocks |
| Encore | Play 120 days in a row | Red Rocks Dusk |
| Never Miss an Episode | Play 250 days in a row | Trophy only |

### Daily Tapes

| Milestone | How | Unlocks |
| --- | --- | --- |
| Morning Paper | Finish 100 Daily Tapes | Alani Witch's Brew |
| Daily Ritual | Finish 200 Daily Tapes | Mario Party |
| Daily Devotee | Finish 400 Daily Tapes | SpongeBob: Employee of the Month |
| Tape Archivist | Finish 900 Daily Tapes | New York: Chrysler Building, Mini Chrysler Building |
| The Daily Two Thousand | Finish 2,000 Daily Tapes | Trophy only |
| Star Cup | Finish 600 Daily Tapes | Kart Racer |
| Perfect Day | Finish all 9 Daily Tapes on 5 days | Alani Hawaiian Shaved Ice |
| Paws Up | Finish all 9 Daily Tapes on 15 days | Chapman: Paws Up! |
| Perfect Season | Finish all 9 Daily Tapes on 45 days | Haystack Rock |
| High Tide | Finish all 9 Daily Tapes on 90 days | Cannon Beach |
| Perfect Double Century | Finish all 9 Daily Tapes on 200 days | Trophy only |
| Prime Time | Score 15,000 combined in a day of Daily Tapes, on 10 days | Vinyl Record |
| Ratings Hit | Score 15,000 combined on 50 different days | Vote Vetter, Vote Vetter Pennant |
| Showstopper | Score 5,000 on a single Daily Tape, on 50 days | Bikini Bottom: Salty Spitoon |
| Season Finale | Score 25,000 combined in a day of Daily Tapes, on 10 days | Trophy only |
| Full Receipt | Finish all 9 Daily Tapes in one day | Perfect Day (icon) |

### Skill

| Milestone | How | Unlocks |
| --- | --- | --- |
| Record Breaker | Beat your own high score 75 times | Dino Figurines |
| Chart Topper | Beat your own high score 250 times | Mario Bros. Pixel |
| Unbeatable | Beat your own high score 600 times | Trophy only |
| Special Cup | Beat your own high score 400 times | Banana Peel |
| Figured It Out | Win without a single hint | Trophy only |
| No Peeking | Win 300 games with no hints | Waluigi: Classic |
| Purple Reign | Win 800 games with no hints | WAHH Neon |
| Master of WAH | Win 1,500 games with no hints | Waluigi Zigzag |
| Big Brain | Win with no hints on 9 different tapes | GameCube |
| Galaxy Brain | Win 3,000 games with no hints | Jurassic Park: Sunset Rex |
| Clean Sheet | Win with no hints and no Undo | Trophy only |
| Spotless | Win 100 games with no hints and no Undo | Trophy only |
| Immaculate | Win 400 games with no hints and no Undo | Crown |
| Untouchable | Win 1,000 games with no hints and no Undo | Trophy only |
| Squeaky Clean | Win with no hints and no Undo on 9 different tapes | Trophy only |
| Mode Hopper | Win 27 different game modes | Sage |
| Glow Up | Beat your warm-up average by 25% on 9 different tapes | Bikini Bottom: Weenie Hut Jr's |
| Variety Show | Win 10 different game modes | Disco Ball (icon) |

### Holidays: Christmas 2026 (2026-11-15 to 2027-01-01)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Deck the Walls | Play a game this season | Merry & Bright '26 |
| A Little Love | Finish 3 Daily Tapes this season | Charlie Brown Tree '26 |
| All Is Bright | Welcome back! Play on 2 days this season | Christmas Bulbs '26 |
| Hung with Care | Win 3 games this season | Hung Stockings '26 |
| Counting Down | Play a game this season | Christmas Countdown '26 |
| Snow Day | Win 5 games this season | Snow Globe '26 |
| Winter Village | Finish all 9 Daily Tapes in one day this season (or win 150 games) | Snow Globe Winter Village '26 (wide) |
| Wrapped Up | Win 10 games this season | Candy Cane Wrap '26 |
| Frosty Friend | Play a Daily Tape this season | Snowman '26 (icon) |

### Holidays: New Year's 2027 (2026-12-25 to 2027-01-31)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Ring It In | Play a game this season | Hello 2027 |
| First Toast | Play a Daily Tape this season | Midnight Toast '27 |
| Midnight Sparks | Win a Daily Tape this season | Midnight Fireworks '27 |
| Big Resolution | Play 25 games this season | Neon 2027 |
| Party Hat | Play on 2 days this season | Party Hat '27 (icon) |

### Spider Solitaire

| Milestone | How | Unlocks |
| --- | --- | --- |
| Web Weaver | Play 250 games of Spider | Barcelona: Gothic Quarter |
| Double Trouble | Win 25 two-suit games | Waluigi: Waluigi Time |
| Eight-Legged Ace | Hit the score 40 times in every Spider mode: 1 suit 1,300 · 2 suits 1,100 | L'Industrie Pizza Box |
| Spinning Up | Beat your Spider warm-up average 100 times (the average of your first 5 finished games in a mode) | SpongeBob: Pineapple House |

### Cafe Fizz

| Milestone | How | Unlocks |
| --- | --- | --- |
| Barista | Play 250 games of Cafe Fizz | Alani Nu |
| Perfect Pour | Serve 75 full six-drink orders | Strawberry Patch |
| Head Mixologist | Hit the score 40 times in every Cafe Fizz mode: 4 drinks 650 · 5 drinks 900 · 6 drinks 1,100 | Sleepy Monk Cup |
| Extra Shot | Beat your Cafe Fizz warm-up average 100 times (the average of your first 5 finished games in a mode) | Sleepy Monk: Monastery Arch |
| The Usual | Win 10 games of Cafe Fizz | Fizzy Drink (icon) |

### Zen Tile Match

| Milestone | How | Unlocks |
| --- | --- | --- |
| Tea Time | Play 250 games of Zen Tiles | Sleepy Monk |
| Still Water | Win 75 Zen Tiles games without Undo | Porto: The Bridges |
| Zen Master | Hit the score 40 times in every Zen Tiles mode: 60 tiles 3,400 · 90 tiles 5,200 · 120 tiles 8,000 | Bikini Bottom: Goofy Goober's |
| Inner Peace | Beat your Zen Tiles warm-up average 100 times (the average of your first 5 finished games in a mode) | Bikini Bottom: Jellyfish Fields |

### TriPeaks Solitaire

| Milestone | How | Unlocks |
| --- | --- | --- |
| Hill Walker | Play 250 games of TriPeaks | Porto: Douro Valley |
| Chain Reaction | Chain 8+ cards in 75 games | Twilight Saga: New Moon |
| Summit | Score 6,000 in TriPeaks, 150 times | Sevilla: Royal Alcázar |
| Higher Ground | Beat your TriPeaks warm-up average 100 times (the average of your first 5 finished games in a mode) | Bikini Bottom: Fry Cook Games |

### Arrow Tap-Away (shelved in v1.10; these no longer show)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Straight Arrow | Play 250 games of Arrows | Trophy only |
| Sharpshooter | Hit the score 40 times in every Arrows mode: 6×6 800 · 8×8 1,100 · 10×10 1,500 | Trophy only |
| Bullseye | Beat your Arrows warm-up average 100 times (the average of your first 5 finished games in a mode) | Trophy only |

### Bento Blocks

| Milestone | How | Unlocks |
| --- | --- | --- |
| Lunch Rush | Play 250 games of Bento | Trophy only |
| Bento Chef | Hit the score 40 times in every Bento mode: Endless 2,000 · Puzzle Easy 400 · Puzzle Medium 700 · Puzzle Hard 1,100 | Trophy only |
| Second Helping | Beat your Bento warm-up average 100 times (the average of your first 5 finished games in a mode) | Trophy only |

### Pop Them!

| Milestone | How | Unlocks |
| --- | --- | --- |
| Pop Star | Play 250 games of Pop Them! | DK Jamboree |
| Barrel Blast | Pop 15+ at once in 100 games | Sevilla: Flamenco |
| Stamp Collector | Hit the score 40 times in every Pop Them! mode: Classic 1,800 · Refill 4,500 · Zen 16,000 · Hard 18,000 | New York: L'Industrie Pizza |
| Bigger Pop | Beat your Pop Them! warm-up average 100 times (the average of your first 5 finished games in a mode) | SpongeBob: Free Balloon Day |

### Ten Crush

| Milestone | How | Unlocks |
| --- | --- | --- |
| Number Cruncher | Play 250 games of Ten Crush | Sardines |
| Front Page News | Clear the whole page 150 times | Sevilla: Real Betis |
| Perfect Ten Page | Score 2,000 in Ten Crush, 150 times | Tin of Sardines |
| Sharper Pencil | Beat your Ten Crush warm-up average 100 times (the average of your first 5 finished games in a mode) | Mt. Bachelor |

### Pocket Sudoku

| Milestone | How | Unlocks |
| --- | --- | --- |
| Cracking Toast | Play 250 games of Sudoku | Wallace & Gromit |
| Pen, Not Pencil | Solve 60 9×9 puzzles without one wrong number | Twilight Saga: Breaking Dawn |
| Grid Genius | Hit the score 40 times in every Sudoku mode: 6×6 Easy 400 · 6×6 Medium 600 · 6×6 Hard 800 · 9×9 Easy 1,300 · 9×9 Medium 2,100 · 9×9 Hard 3,100 | Sevilla: Cathedral |
| Smarter Every Day | Beat your Sudoku warm-up average 100 times (the average of your first 5 finished games in a mode) | SpongeBob: Imagination |

### Tape Return

| Milestone | How | Unlocks |
| --- | --- | --- |
| Video Store Regular | Play 250 games of Tape Return | Twilight Saga: Eclipse |
| Be Kind, Rewind | Free the Strawberry Electric tape in par (the fewest possible moves) 40 times | SpongeBob: Sky Flowers |
| Overnight Return | Clear 50 Hard Tape Returns | Trophy only |
| Rental Royalty | Hit the score 40 times in every Tape Return mode: Easy 1,300 · Medium 1,800 · Hard 2,400 | Trophy only |
| Fast Forward | Beat your Tape Return warm-up average 100 times (the average of your first 5 finished games in a mode) | Trophy only |

### Track Operator (v1.7)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Signal Box Regular | Play 250 games of Track Operator | Luray Caverns |
| Peak Service | Deliver 60+ trains in one Endless shift, 25 times | Trophy only |
| No Wrong Turns | Win 60 Short or Full shifts without a single wrong platform | X-Rays: Ankle |
| Double Shift | Win 50 Full shifts (40 trains) | X-Rays: Elbow |
| Chief Dispatcher | Hit the score 40 times in every Track Operator mode: Short Shift 3,500 · Full Shift 8,000 · Endless 3,000 | Krusty Krab Kitchen Window |
| On Schedule | Beat your Track Operator warm-up average 100 times (the average of your first 5 finished games in a mode) | Yellow-Dog Dingo |

### Tape Jam (v1.7; Night Drop until v1.8)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Night Owl | Play 250 games of Tape Jam | Zenon: Girl of the 21st Century |
| Perfect Return | Return every tape in par (the fewest possible moves) 60 times | A Christmas Carol at Ford's |
| Overnight Crunch | Clear 75 Hard Tape Jams | Cross-Stitch: So It Goes |
| Store Manager | Hit the score 40 times in every Tape Jam mode: Easy 1,300 · Medium 1,900 · Hard 2,600 | Cross-Stitch: January 4th |
| Rewound & Ready | Beat your Tape Jam warm-up average 100 times (the average of your first 5 finished games in a mode) | Pete the Penguin |

### Pocket Mahjong (v1.8)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Tea House Regular | Play 250 games of Pocket Mahjong | Trophy only |
| Pattern Collector | Win 50 hands with a named pattern (All Chows, All Pongs, a Flush or a Dragon Pong) | Trophy only |
| Teacher's Pet | Get all 8 Strategy Drills right, 30 times | Trophy only |
| Open Table | Win 75 hands at the Open Table (no coaching) | Trophy only |
| Grand Master of the Table | Hit the score 40 times in every Pocket Mahjong mode: Guided Table 1,200 · Strategy Drills 1,050 · Open Table 1,500 | Trophy only |
| Reading the Tiles | Beat your Pocket Mahjong warm-up average 100 times (the average of your first 5 finished games in a mode) | Trophy only |
| Bamboo Snack | Win 10 hands or matches of Pocket Mahjong | Table Panda (icon) |

### Wordberry (v1.11)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Word Nerd | Play 250 games of Wordberry | Trophy only |
| Wordsmith | Solve 5 words in Wordberry | Wordsmith (icon) |
| Lightning Round | Solve 3 bonus words in the Lightning Round (it opens when you solve in 3 tries or fewer) | Lightning Round (icon) |
| Berry Well Spoken | Score 1,200 in Wordberry, 150 times | Trophy only |
| Personal Best Seller | Beat your Wordberry warm-up average 100 times (the average of your first 5 finished games in a mode) | Trophy only |

### Berry Chords (v1.12)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Piano Lessons | Play 250 games of Berry Chords | Concerts: Djo |
| In the Loop | Close 3+ loops in one game of Berry Chords, 100 times | Shot Glass Shelf |
| Concert Pianist | Hit the score 40 times in every Berry Chords mode: 15 of each 2,200 · 25 of each 3,200 · 35 of each 4,500 | Concerts: Hippo Campus |
| Practice Makes Perfect | Beat your Berry Chords warm-up average 100 times (the average of your first 5 finished games in a mode) | Plant Shelf |

### Paper Moon (v1.12)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Paper Trail | Play 250 games of Paper Moon | Tillamook: Cheddar |
| First Folds | Finish 10 Paper Moon designs | Butter Pat (icon) |
| Crisp Edges | Finish 40 Paper Moon designs in the fewest possible folds | Cheddar Wheel |
| A Thousand Cranes | Finish 50 Hard Paper Moon designs | Neon Cheese |
| Origami Master | Hit the score 40 times in every Paper Moon mode: Easy 1,700 · Medium 2,200 · Hard 2,700 | Tillamook: Ice Cream |
| Sharper Creases | Beat your Paper Moon warm-up average 100 times (the average of your first 5 finished games in a mode) | Empty Tillamook Carton |

### Strawberry Fade (v1.12)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Paint Chip Collector | Play 250 games of Strawberry Fade | New York: Brooklyn Bridge |
| Color Theory | Finish 10 boards of Strawberry Fade | Bus Driver (icon) |
| Smooth Blend | Finish 75 boards of Strawberry Fade | Barcelona: Park Güell |
| True Colors | Finish 60 Large boards of Strawberry Fade | Astoria: Fighting Fishermen |
| Full Spectrum | Hit the score 40 times in every Strawberry Fade mode: Small 1,400 · Medium 2,000 · Large 2,900 | Trophy only |
| Eye for Color | Beat your Strawberry Fade warm-up average 100 times (the average of your first 5 finished games in a mode) | Lisbon: Pastéis de Nata |

### Triple Berry (v1.12)

| Milestone | How | Unlocks |
| --- | --- | --- |
| Third Time Lucky | Play 250 games of Triple Berry | Trophy only |
| Twins! | Make a 192 tile in 75 games of Triple Berry | Concerts: flipturn |
| Big Number | Make a 384 tile in 50 games of Triple Berry | Concerts: Arcy Drive |
| One More Swipe | Play 100 games of Triple Berry | Astoria: Sea Lion Docks |
| Rule of Three | Score 5,000 in Triple Berry, 150 times | Trophy only |
| Adding Up | Beat your Triple Berry warm-up average 100 times (the average of your first 5 finished games in a mode) | Trophy only |

## Made for you (v1.11)

These count play from December 25, 2026 on, so everybody starts at zero. Chris, the admin, can earn all of them.

### For Paula and Kristee: Tesla

| Milestone | How | Unlocks |
| --- | --- | --- |
| Keys in Hand | Play a game | Tesla: The Long Way Home |
| First Drive | Play 10 games | Red Tesla (icon) |
| Ludicrous Mode | Win 15 games | Little Red Tesla |
| Overnight Charge | Play on 2 different days | Tesla: Fully Charged |
| Bulletproof | Win 40 games | Mini Cybertruck + Cybertruck (icon) |
| Sharp Edges | Play on 5 different days | Tesla: Cybertruck |
| Plugged In | Finish 20 Daily Tapes | Mini Supercharger |
| Neon Garage | Play 150 games | Tesla Neon |
| Low Orbit | Play on 14 different days | Tesla: Don't Panic |
| Night Drive | Win 150 games | Night Drive |

### For Lynn: golden retrievers, Mississippi, Ole Miss, Maryland

| Milestone | How | Unlocks |
| --- | --- | --- |
| Good Dog | Play a game | Golden Retrievers: Good Dog |
| Crab Feast | Play 5 games | Maryland Blue Crab |
| Best Friend | Play 10 games | Golden Retriever (icon) |
| Fetch! | Play 15 games | Golden Retriever |
| The Magnolia State | Play on 2 different days | Mississippi |
| Hotty Toddy | Win 10 games | Ole Miss Rebels |
| Bay Breeze | Win 20 games | Maryland Blue Crab |
| Old Bay | Finish 5 Daily Tapes | Blue Crab (icon) |
| Beach Day | Play on 5 different days | Golden Retrievers: Best Day Ever |
| Dog Park Regular | Play 100 games | Good Dog Neon |
| All the Tennis Balls | Win 60 games | Paws & Tennis Balls |

## Profile icons (v1.11)

Strawberry, Electric Bolt, VHS Tape and Mahjong Tile are free. The other 18 are rewards marked "(icon)" in the tables above. Pick one in Decorate → Icon.

## Poster copies

Earn a poster milestone again to hang another copy (up to 4, one per poster spot): e.g. win 3,000 games for a second **487**. Pressed Play earns each extra Strawberry Wave every 500 further games; Deck the Walls every 10 further days, and Ring It In every 25 further games, of their season.
