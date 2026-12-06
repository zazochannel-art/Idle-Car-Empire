# Economy balance — how the money flows, and what changed

The core loop is **materials → plants → components → assembly → car → dealer → sale → cash → reinvestment**.
All numbers live in `src/game/config/economy.ts` and `src/game/config/chain.ts`; the engine only runs them.

## 1. The start, in numbers (Level 1 plants, list prices)

| | Materials | Standard cost (materials + running) | Sells for | After tax / fees | Margin |
|---|---|---|---|---|---|
| Car body (Body Works) | $1,593 | $1,772 | $2,118 (Parts Market) | $1,949 | +10% |
| Engine (Engine Factory) | $1,532 | $1,770 | $2,116 (Parts Market) | $1,947 | +10% |
| Tyres (Tire Factory) | $347 | $466 | $557 | $513 | +10% |
| Tyres bought from the supplier | — | — | costs $629 (+35%) | — | — |
| City car (body + engine + tyres + assembly) | — | $4,374 | $5,900 (dealer) | $5,074 | +$700 own tyres, +$537 bought tyres |

Running a Level 1 Body Works costs $3.97/s (4 workers, power, upkeep); the assembly line $5.61/s.
A Level 1 Body Works makes 1.33 bodies a minute — about $300/min of profit selling them.

The company starts with **$10,000** and a **Body Works already built**, with material for 3 bodies.
That is enough for about six more bodies' worth of steel and plastic: the first decisions are what to
buy, when to upgrade, and saving $4,000 for the Engine Factory (opens after 12 bodies). The first car
needs the Engine Factory, the Assembly Plant ($3,000 for the first) and tyres (bought, until the
$15,000 Tire Factory). The first sale opens the Local Dealer.

## 2. What changed — OLD → NEW → WHY

| Value | OLD | NEW | WHY |
|---|---|---|---|
| Plant level price (`UPGRADE_SCALING.level.base`) | 0.15 × plant cost | **0.30** × plant cost | Level 2 doubles a plant's output. At $1,200 for the Body Works it paid for itself in ~5 minutes, so levels were bought in a stream and the economy ran away. At $2,400 it is a real decision (~10 min of profit). |
| Speed upgrade price (`UPGRADE_SCALING.speed.base`) | 0.06 × plant cost | **0.08** × plant cost | Same reason, smaller step: +6% speed for $640 instead of $480 on the Body Works. |
| Bought-in finished parts (`OUTSOURCE.markup`) | +8%, instant, on account | **+35%**, paid on order, delivered by truck; with no cash, credit for the next batch only, within the account's limit | Buying parts made the company's own plants optional. Now it is the expensive, slow way; a plant pays for itself. Only tyres and drivetrain parts can be bought (design: the first cars and the Sedan line don't wait on those plants); bodies and engines never. |
| Backup parts when own plants stop | automatic, +8% | **off unless switched on** per assembly plant, +50% (`OUTSOURCE.emergency`), never on credit | An automatic bypass of the plants. |
| Rescue when stuck (`RESCUE`) | free material + **all debt written off**, every 15 min | material at **+50%** on the account (`RESCUE.markup`), nothing written off, within an emergency line of 2× the account's limit | Free material and forgiven debt could be farmed. |
| Last resort | (the rescue above) | stuck **and** the emergency line full: the account is cut back to its limit, the company loses **25 reputation** (car prices), at most once an hour | Without it, long simulations found companies stuck for good (no cash, no material, nothing to sell, account full). |
| Company account (`DEBT`) | unlimited; all incoming cash repaid it first | limit = 5 min of running costs (min **$10,000**); over it every plant is **SUSPENDED** until it is back at 50% of the limit (or cash covers it); repaid out of profit (**50%** of the average net income), cash covering it twice over settles it | "Virtual money" without limit; and repaying from every dollar that came in left no cash for materials — companies starved. |
| Parts Market (`PARTS_DEMAND`) | unlimited demand at full price | full price for 25 units per 5 min per level of the plants making the item (+1), then depth ÷ volume of the price, **floor 60%** | The wholesale outlet for components could absorb any amount. Cars are the business; parts are the overflow. |
| Car wholesale (`WHOLESALE`) | 0.7 | 0.7 (unchanged) | Only loads already on their way to the market in old saves use it; new cars wait for a dealer, so it can't be farmed. |
| Start cash (`START_CASH`) | $10,000 | $10,000 (unchanged) | Measured: with the starter Body Works it buys ~6 bodies of material — tight enough. The slower upgrades and the dearer tyres are what slow the start. |

## 3. Measured effect (goal-following bot, `npx tsx scripts/goal-bot.ts 8 q` / `8 full` / `24 sessions`)

| | Before | After |
|---|---|---|
| First car | 24 min 44 s | 43 min 44 s |
| Cars made, money earned after 1 h | 22 cars, $496K | 8 cars, $249K |
| After 3 h | 510 cars, $4.2M | 121 cars, $1.0M |
| After 8 h (quiet bot) | 3,482 cars, $58.8M | 1,694 cars, $22.9M |
| First Global Expansion (full bot) | 4 h 36 min | 5 h 46 min |
| Money earned in 8 h (full bot) | $372M | $101M |
| Highest debt in a run | $28.7K, no limit | $14.6K–$20.8K (8 h); $37.6K once in 24 h of play-1-h / away-7-h, cut back by the last resort |
| Companies stuck for good | — (debt written off) | none in any run (6 configurations × 8 h, 24 h quiet, 24 h sessions) |

## 4. The rules that keep money honest

- **Materials are paid when ordered.** Nothing is ever produced from material that wasn't bought
  (or delivered by the emergency supplier, at its price, on the account).
- **Each material keeps its own cost** in the warehouse (weighted average); using it books exactly that.
- **Every dollar is booked once** in the ledger, under one key: manufacturing revenue/costs, side
  businesses (garages, racing), and rewards below the line. HUD profit = dashboard net = stats.
- **Running costs on account**: over the limit nothing more is bought on credit, but plants with
  material keep working; at twice the limit they stop, and resume when sales and profit have paid
  it down (or the cash covers it). While they are stopped, "What's next" says so and suggests no
  spending.
- **Offline** runs the very same simulation (at the offline efficiency): it cannot create material,
  parts or cars that the online game couldn't; the Welcome Back report shows how the account changed.
- **Away never pays more than playing**: the offline bonuses count in full up to 80% of live
  production, then less and less, never reaching 100% (`offlineShare`). The dealers' customers and
  the parts market's memory slow to the same share (when they, not the plants, set the pace), and
  the absence is played in stretches of at most an hour that follow the calendar, so an event or a
  season counts only while it lasts. On fair mid and late saves, 1 h to 12 h away earns 0.94–0.96
  of the same hours played (it was up to 1.38 at 4 h, with a car show frozen in place).

## 5. After the first car: cash, debt and the profit shown (second pass)

A player who followed the goals found the money always at zero once the Assembly Plant opened.
Measured with the goal-following bot (`scripts/goal-bot.ts`), 10-minute windows from the first car
(0 h 44) to 2 h:

| | Before | After |
|---|---|---|
| Cash at $0 | 69–100% of the time, for ~75 min | about half the time, for ~30 min |
| Plants stopped (suspended for debt) | half the time, for 40 min | never |
| Highest debt | $18.6K | $1.3K |
| Profit shown negative | 58–98% of the time | 0% |
| After 3 h (quiet bot) | 111 cars, $972K earned, $26/s | 396 cars, $2.8M, $199/s |
| After 8 h (quiet bot) | 1,819 cars, $23.5M | 2,413 cars, $37.9M |
| After 8 h (full bot) | 3,336 cars, $175M, debt up to $14.6K | 3,480 cars, $274M, debt up to $412 |
| 24 h of 1 h play / 7 h away | 692 cars, $7.4M, debt up to $35.8K | 853 cars, $11.9M, debt up to $20.7K |

What was wrong, and what changed:

| | OLD | NEW | WHY |
|---|---|---|---|
| Over the account's limit | every plant **suspended** | nothing more bought on credit; plants with material **keep working**; only at **2×** the limit (`DEBT.halt`) does every plant stop | Stopping the plants stopped the cars that pay the account back: a spiral. |
| Paying the account back | 50% of the 10-min average net income (nothing when it is ≤ 0) | also **30% of every sale** (`DEBT.share`, after fees and tax) | A struggling company's average is ≤ 0, so it never paid anything back. |
| Suggested and automatic material orders | all the cash | leave **2 minutes of running costs** (`WAGE_RESERVE_SECONDS`); a plant with nothing to work with still gets 2 units from the whole cash | Each one-tap restock spent everything, so wages and power went on the account. |
| Profit shown (HUD, stats, dashboard) | ledger net: materials and wages booked when a part is made, revenue when the car sells | the same plus the **change in parts and cars made but not sold yet, at their standard cost** (`goodsValue`), shown on the dashboard as "Made, not sold yet" | Building stock looked like a loss (−$47/s right after the first car). |
| Car margins (`CLASS_MARGIN`) | economy 16%, sport 24%, premium 30%, luxury 38%, supercar 48%, hypercar 55% | **24%, 30%, 36%, 44%, 54%, 62%** | A car earned ~$700 against ~$350 for its body and engine sold as parts: not worth the money tied up in it. A City car now earns ~$1,050. |

The ledger itself is unchanged: every dollar is still booked once, and the Welcome Back report
still shows money in and out. Only the profit figure adds the stock change.


## 6. Nordheim (1.0.9): its lines, the Nordic package, the trade route

Nordheim's numbers were first picked by hand. Measured against the rest with
`npx tsx scripts/car-table.ts` (list prices, Level 1 plants, no bonuses): each Nordic line should
do about what its home twin does against the regular car of its tier: better in one way
(per second of assembly, the dealers' demand for its class, or per part), not worse in all of them.

| Value | OLD | NEW | WHY |
|---|---|---|---|
| Ore Hauler (t3) assembly time | 75 s | **65 s** | $51/s against the SUV's $64/s: only its economy-class demand made it worth building. Now $59/s and it still sells fastest. |
| Snow Crawler (t5) class, time | premium, 100 s | **luxury, 90 s** | Worse than the Luxury Coupe of its tier in every way (−23% per second, per part). Now about level with it ($134/s against $129/s), like the home Shooting Brake. |
| Northern Lights (t11) assembly time | 165 s | **145 s** | The flagship earned less per second than the tier 9 Electric ($559/s against $609/s). Now $636/s. |
| Research points of the Fjord Wagon, Snow Crawler, Aurora GT, Ice Rally | 9, 24, 120, 320 | **13, 32, 160, 420** | Below the regular cars of their tiers; the home lines give a little more than theirs. |
| Nordic package (`NORDIC.cost`) | 60 × a car's value | **30 ×** | +12% value only in Nordheim, −3% speed: it paid back in ~500 cars, twice the first Model refinement (25 ×, +10% everywhere). |
| Trade route (`TRADE_ROUTE`) | 30 min of income every 4 h | **20 min every 6 h** | Up to 3 h of income a day for a tap: four times the best login reward and more than all of a day's map bonuses. Now at most 80 min a day. |

Unchanged: Fjord Wagon, Aurora GT, Ice Rally and Polar Shuttle already sit where their home twins do;
the snowstorm (45 s, same slowdown as a breakdown) keeps Nordheim's average map bonus below the first
city's; opening Nordheim ($10B and every territory) is about 6 h of a 24 h company's income.

Measured with `goal-bot north` (a new company starting in Nordheim): it runs 15–25% behind the first
city in its first hours (`8 q`: $32M against $38M at 8 h) and about half as fast in `full` mode, where
its racing prizes go to the first city's wallet. That gap comes from the map, not the prices; a
real player arrives with the company's research, managers and Stars.

## 7. Tap rewards, Stars and paid items (audit of Nov 7, 2026)

The yardstick: a reward the player taps for should bring about 30–80 minutes of income a day, as
the map bonuses (~33 min) and the trade route (≤ 80 min) do. Measured with `goal-bot 24 full`: a
racing team wins ~13 races an hour.

| Value | OLD | NEW | WHY |
|---|---|---|---|
| Partner deals (`SPONSOR_TIERS`) | 3 / 6 / 10 wins in 6 / 12 / 24 h for 30 / 75 / 150 min of income and 0 / 1 / 2 ⭐ | **4 / 8 / 15 wins** for **15 / 40 / 90 min** and **0 / 0 / 1 ⭐**, at most one ⭐ a day | The big deal took under an hour of racing (and was done overnight by the automatic races), with new offers 15 min later: ~1.6 ⭐ and 2 h of income an hour. |
| New offers after a deal (`SPONSOR.afterDone`) | 15 min | **2 h** | Same reason. |
| The deals' brand Aurum | Aurum | **Zenith**; the card is "Partner deals" | The race sponsors (config/racing.ts) already have an Aurum Bank and are called Sponsors. |
| Quality control (`QC`) | 15 min of income every 30 min, no daily limit, +2 rep | **10 min every 60 min, 6 a day**, +1 rep; starting a round uses it | Up to 12 h of income a day for a 15-second game, and reputation pinned at 100. A round left half-way came back the same, so it could be learnt. |
| Rewards in seconds of income (`rewardCash`) | the steady income with every multiplier | the steady income **without the ones that only last a while** (the ×2 boost and market events, which can be timed; a season lasts weeks and stays in: `GlobalMods.tempIncome`, `chain.steadyBase`) | Stars and pass tiers kept for the ×2 boost paid double (a 24 h warp gave 48 h). The parked city and the trade route are sized on it too. |
| VIP Stars (`VIP`) | 1 per order, 2 for Premium-built, no limit | **0, 1 for Premium-built, 3 a day at most** | An order every ~45 min of play: with the automatic decisions on and the game left open, ~30 ⭐ a day. |
| Stars from earnings (`IMPERIUM.perDecade`) | 3 per tenfold (3 at $20B, 9 at $1T) | **5** (6 at $20B, 10 at $100B, 15 at $1T) | 3–6 ⭐ a month against ~100 from the fixed sources: growing the company hardly counted. |
| Starter pack | 8 h of income | the same, **at least $50,000** (`IAP.starterCashMin`) | Bought in the first hour, 8 h of income is under $1,000. |
| Premium pass tiers | seconds of income | the same, **at least $2,000** a tier | Same reason, for a young company. |
| Black Friday Star prices (`BLACK_FRIDAY.starPrices`) | × 0.6, rounded (pack 4 → 2, warp 8 h 3 → 2, warp 2 h unchanged) | fixed: warp 2 h **1**, 8 h **2**, 24 h **4**, research **1**, boost **1**, tycoon pack **3** | The pack cost the same as the 8 h warp it contains, and the cuts ran from 0% to 50%. |
| Used cars (`USED`) | worth 25 min of income; sold for 0.85 of it; the whole price counted as earned | worth **20 min**; sold for **0.70 + 0.20 × condition**; only the **profit** counts as earned; the purchase is booked | Every car made the same 25–29% whatever it was; and the gross sale inflated the Stars from earnings and the boards. Now 17% for the worst, 30% for the best. |

Stars a month for an engaged player (logs in daily, ~2 h of play), before → after: VIP 40–80 → ≤ 40
(premium orders only), partner deals 50–160 → ≤ 28, earnings 3–6 → 5–10; the fixed sources
(login 16, racing season ~12, Auto Show ~8, free pass 8, chest and box ~7) are unchanged. The
premium pass's 14 ⭐ go from ~10% of a month's Stars to about 15–20%.

## 8. The mid-game plateau: what the goals didn't say (Nov 16, 2026)

No number in `config/` changed. A player who only follows the **What's next** goals (`goal-bot.ts 6 q`)
stayed on one Economy Dealer for hours and never spent a research point: the goals suggested a dealer
only once finished cars piled up at the plant, and never suggested research. Sales were capped by
the one showroom (25–29 of its 30 cars waiting) and income stopped growing at about $200–550/s.

| Goal (`engine/insights.ts`) | When | Why |
|---|---|---|
| **dealerSlow** (new) | the open showrooms hold ≥ 60% of their room (`SHOWROOM_BACKLOG`) | the dealers, not the plants, set the pace of sales: open the cheapest dealer that can be opened, or upgrade one |
| **research** (new) | after the first car, the cheapest open node the research points already pay for | points piled up unused (13K after 6 h); it costs no cash, so it comes before the goals that spend money |

| Bot | Before | After |
|---|---|---|
| Goal-follower, 6 h (`6 q`): earned · steady income | $18.5M · $503/s | **$113M · $4,538/s** |
| Goal-follower, 6 h: research nodes · dealers | 0 · 1 | 24 · 2 |
| Full player, 8 h (`8 full`): earned | $271M | $327M (+21%) |
| 24 h of play-1-h / away-7-h (`24 sessions`) | — | $200M, max owed $13.6K, no rescues |

The full player already researched and opened dealers by itself, so it barely changes: the new goals
close the gap between a player who follows the hints and one who knows every system.

`scripts/simulate.ts` (the greedy bot) now saves up for the next plant of the chain instead of buying
the cheapest upgrade forever: the Suspension Factory came at 3 h 56 min (Sedan at 3 h 57 min); now at
1 h 0 min (Sedan 1 h 2 min). Its first car (18–22 min) is earlier than the goal-follower's (43 min 44 s)
because it doesn't wait for the goals: the two bots measure different players.

## 9. The first car sooner (Nov 17, 2026)

Before the first car the company only sells parts, at a thin margin (+10%): a player following the
goals made about $5–8/s and needed the next plant's price **plus** five units of material for every
plant kept back, twice (Engine Factory, then the Assembly Plant). The first car came at 43 min 44 s.

| Value | OLD | NEW | WHY |
|---|---|---|---|
| Engine Factory (`PLANTS`, chain.ts) | $6,000 | **$4,000** | the first saving goal; a second one still costs 2.5× |
| First Assembly Plant (`firstCost`) | $6,000 | **$3,000** | the next ones are unchanged ($30K × 2.5ⁿ) |
| Cash kept back for the next plant before the first car (`RESERVE_UNITS_FIRST_CAR`) | 5 units per plant | **2** | after the first car it is 5 again |

| Bot | Before | After |
|---|---|---|
| Goal-follower (`6 q`): first car | 43 min 44 s | **30 min 14 s** |
| Goal-follower, 1 h · 6 h earned | $292K · $113M | $376K · $119M |
| Full player, 8 h (`8 full`) | $327M | $329M, max owed $3.6K |
| 24 h of play-1-h / away-7-h (`24 sessions`) | $200M | $193M, max owed $2.4K, no rescues |

Only the start moves: from the first car on the economy is the same.

## 9. The late-game plateau, found and fixed (Nov 23, 2026)

A goal-following bot (`goal-bot.ts 24 full`) earned **$13.1B** in 24 h on Nov 9 and **$3.6B** on Nov 23, with
the same config numbers. Bisecting the commits with the same bot found two causes, both in *what the
What's-next goals suggest*, not in a price or a rate:

| Cause | What it did | Fix |
|---|---|---|
| **The next plant was the first one in the list's order** (#228 put the 150M Hydrogen Works before the transmission, wheel and brake plants, which cost 250–450K). Once its research was done, the goal became "save 150M" and the three cheap model lines were never built: the bot ended with 11 plants instead of 14, only mid-range cars, and empty luxury/supercar showrooms. | A player who follows the hints saves for hours for the wrong plant. | `pickNextPlant` (`engine/insights.ts`): the list's order, but never a plant that costs more than 20× the cheapest open one. The early game is untouched (first car still 30 min 14 s). |
| **The "dealers are the bottleneck" goal (`dealerSlow`, #218) came before the plant, car-model and upgrade goals.** A cheap dealer step was suggested again and again and kept the goals that raise the price of every car off the 2–3 places of the list. | 24 h: 2.4× less money. | It is listed after those goals, and only while there is room. |

Measured after the fix (same bot): first car 30 min 14 s (unchanged); 3 h $9.1M; 6 h goal-follower
(`6 q`) $144M (was $97M with the goal first, $18.5M before #218); 8 h `8 q` $299M; 10 h $670M; 24 h full
**$12.5B** (14–15 plants, $386K/s steady, was 11 plants and $46K/s). Nothing in `config/` changed.

Still true from Nov 9 (not touched): prices in ⭐ are "time of income" (a 24 h warp is worth more the richer the
company is), and the shop's money packs are 30 minutes of income each. The packs are now limited to 10 a
day each (`SHOP.packsPerDay`) and the mystery box to 5 (`SHOP.boxesPerDay`): without a limit, 20 ads
paid out 10 hours of income a day.

## 10. The first car in ~8 minutes (Dec 6, 2026)

The funnel (`analytics.funnel_report`, Oct 15 – Dec 5) showed where new players leave: 93 made a first
body, only **14** built the Engine Factory (median 13.5 min), 10 made a first car (median 30 min). The
goal-following bot showed why: before the first car the goals suggested speed upgrades of the Body
Works while the Engine Factory was still locked, so the starting $10K went into a plant whose bodies
sell at ~10% margin, and the player then saved for 20 minutes at a few dollars a second for the
Engine Factory and the Assembly Plant.

| Change | Before | After |
|---|---|---|
| Engine Factory unlock (`unlockMade` in `config/chain.ts`) | 12 bodies (9 min at 45 s each) | **5** (the starting stock + the tutorial's order) |
| Upgrade goals before the first car (`firstCarFocus` in `engine/insights.ts`) | hidden only once a plant was buildable | hidden until the first car |
| `first_car` achievement (`config/achievements.ts`) | 200 RP | **$10,000** + 200 RP: the upgrades come after the first car |

`scripts/goal-bot.ts` now pays achievement rewards like the game does (store/game-store.ts `commit`), so
the "before" numbers below are re-measured with that bot, not the ones in section 9.

| Bot | Before | After |
|---|---|---|
| Goal-follower: Engine Factory · Assembly Plant · first car | 10:00 · 15:00 · **16:24** | 4:00 · 6:50 · **8:24** |
| Goal-follower `3 q`: 1 h · 3 h earned | $1.0M · $21M | $1.1M · $15M |
| Goal-follower `24 q`: 10 h · 24 h earned / steady | $847M · $8.5B / $156K/s | $805M · $5.1B / $150K/s |
| Full player `24 full`: 1 h · 3 h · 10 h · 24 h earned | $1.0M · $27M · $273M · $3.1B | $1.1M · $34M · $982M · **$12.2B** |

The `q` bot's later totals move both ways with the order of its choices (its 24 h steady income is the
same); the full player is ahead at every checkpoint. Fuzz (`fuzz.ts`, 20,000 steps): 0 issues.
