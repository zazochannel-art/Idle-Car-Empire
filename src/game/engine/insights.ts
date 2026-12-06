// Read-only helpers that explain the game to the player: what to aim for next
// and why something is locked. They return data, not text — the UI words it
// in the player's language. Never mutate state.
import { constructionCost, freePlotFor, landCost, ownsLand, progressOf, remainingOf } from "./construction";
import { atTrack, racingCost } from "./racing";
import { nextTerritory, territoryLock } from "./territory";
import type { TerritoryId } from "../config/city";
import { DEBT, LOW_STOCK_UNITS, MATERIAL_BY_ID, RESERVE_UNITS, RESERVE_UNITS_FIRST_CAR, RESTOCK_UNITS, WAREHOUSE_MINUTES, type MaterialId } from "../config/economy";
import { buyPlan, plantMaterials, restockPlan, stockTotal, suggestedRestock, supplierOf, unitsInStock, warehouseCap, warehouseCost } from "./materials";
import { debtLimit } from "./ledger";
import { CARS } from "../config/cars";
import { MAKER, PLANTS, PLANT_BY_ID } from "../config/chain";
import { DEALERS } from "../config/dealerships";
import { MANAGERS } from "../config/managers";
import { RESEARCH } from "../config/research";
import { ZONE_BY_ID } from "../config/city";
import { WORLD_MAP, dealerPlot } from "../city/layout";
import type { CarId, ComponentId, DealerId, GameState, ManagerId, MaterialStock, PlantType, StructureType, ZoneId } from "../types";
import { canOpenDealers, canResearch, isManagerUnlocked } from "./actions";
import { bestGrade, carLock, carTrip, gradeCost, levelCost, plantLock, speedCost } from "./chain";
import { hasPlant, plantsOf } from "./plants";
import { isPlotUnlocked, nextZone, zoneBlocker } from "./city";
import { dealerUpgradeCost, type EconomySnapshot } from "./economy";
import { canImperium, pendingStars } from "./imperium";
import { cityUnlockStatus } from "./cities";
import { CITIES, HOME_CITY, OPENABLE_CITIES } from "../config/cities";
import type { CityId } from "../types";

export type Requirement =
  | { kind: "city"; city: CityId }
  | { kind: "research"; research: string }
  | { kind: "plant"; plant: PlantType }
  | { kind: "grade"; plant: PlantType; grade: number }
  | { kind: "zone"; zone: ZoneId }
  | { kind: "firstCar" }
  | { kind: "made"; item: ComponentId; n: number; have: number }
  | { kind: "unavailable" };

export type Goal =
  | { kind: "plant"; icon: string; cost: number; plant: PlantType; plot: string; /** Cash to keep for materials after building. */ reserve: number }
  /** The next plant is going up: how far it is and how long it still takes. */
  | { kind: "site"; icon: string; plot: string; type: StructureType; progress: number; left: number }
  | { kind: "upgrade"; icon: string; cost: number; plot: string; what: "speed" | "level" }
  /** cost/what: the cheapest upgrade on the maker plot (tapping the goal opens it). */
  | { kind: "shortage"; icon: string; plot: string; component: ComponentId; cost?: number; what?: "speed" | "level" }
  | { kind: "dealer"; icon: string; cost: number; dealer: DealerId }
  /** Every dealer is full and cars wait at the plants: the cheapest way to sell more (perMin: cars waiting). */
  | { kind: "dealerFull"; icon: string; cost: number; dealer: DealerId; open: boolean; perMin: number }
  /** The showrooms hold most of what they can and sell slower than the line builds: open or upgrade a dealer (waiting: cars in the showrooms). */
  | { kind: "dealerSlow"; icon: string; cost: number; dealer: DealerId; open: boolean; waiting: number }
  /** Enough research points for a node that is open: research it (the cheapest). */
  | { kind: "research"; icon: string; research: string; points: number }
  /** A plant is out of (or low on) material and nothing is on the way: buy for up to 10 units (`units`: what fits and is affordable). */
  | { kind: "materials"; icon: string; plot: string; material: MaterialId; cost: number; units: number }
  | { kind: "autoBuy"; icon: string; plots: string[] }
  | { kind: "warehouse"; icon: string; plot: string; cost: number; minutes: number }
  /** The Racing District: build it, send it a car, enter the first race. */
  | { kind: "racing"; icon: string; cost: number }
  | { kind: "raceCar"; icon: string }
  | { kind: "sendCar"; icon: string; car: number; cost: number }
  | { kind: "firstRace"; icon: string }
  | { kind: "car"; icon: string; cost?: number; car: CarId; plot: string | null; requirement: Requirement | null }
  | { kind: "manager"; icon: string; cost: number; manager: ManagerId }
  /** gain: extra income share the points add; stalled: income stopped growing. */
  | { kind: "imperium"; icon: string; stars: number; stalled: boolean }
  | { kind: "facility"; icon: string; plot: string }
  | { kind: "worker"; icon: string; plot: string; idle: number }
  | { kind: "zone"; icon: string; cost: number; zone: ZoneId }
  | { kind: "territory"; icon: string; cost: number; territory: TerritoryId }
  /** A new city: every territory of the first city is open (cost: from its wallet). */
  | { kind: "city"; icon: string; cost: number; city: CityId }
  | { kind: "made"; icon: string; plant: PlantType; item: ComponentId; n: number; have: number; plot: string | null }
  /** The company's account is over its limit: every plant is suspended until sales pay it down. */
  | { kind: "debt"; icon: string; owed: number; limit: number; resume: number };

export function dealerRequirement(s: GameState, id: DealerId): Requirement | null {
  if (!canOpenDealers(s)) return { kind: "firstCar" };
  const plot = dealerPlot(id);
  return plot && !isPlotUnlocked(s, plot) ? { kind: "zone", zone: plot.zone } : null;
}

/**
 * One tap for every plant running low (fewest units first, while the cash
 * lasts), so the materials goal doesn't come back plant after plant.
 * Returns how many plants were restocked.
 */
export function restockLow(s: GameState, snap: EconomySnapshot): number {
  const low: { id: string; n: number; need: MaterialStock }[] = [];
  for (const [id, b] of plantsOf(s)) {
    const st = snap.chain.plants[id];
    if (!st || !Object.keys(st.need).length) continue;
    if (s.chain.shipments.some((sh) => !sh.back && sh.to === id && sh.materials)) continue;
    const n = unitsInStock(b.plant, st.need).n;
    if (n < LOW_STOCK_UNITS || b.plant.status === "noRaw") low.push({ id, n, need: st.need });
  }
  low.sort((a, b) => a.n - b.n);
  let done = 0;
  for (const l of low) if (buyPlan(s, l.id, suggestedRestock(s, l.id, l.need, RESTOCK_UNITS))) done++;
  return done;
}

/** A free plot in an unlocked district, if there is one. */
export function freePlot(s: GameState): string | null {
  const p = WORLD_MAP.plots.find((pl) => pl.kind === "plot" && isPlotUnlocked(s, pl) && !s.city.buildings[pl.id] && !s.city.sites[pl.id]);
  return p?.id ?? null;
}

/** The plot of the plant that makes a component (the slowest one if there are several). */
function makerPlot(s: GameState, snap: EconomySnapshot, c: ComponentId): string | null {
  let best: string | null = null;
  let rate = Infinity;
  for (const [id, b] of plantsOf(s)) {
    if (b.type !== MAKER[c]) continue;
    const r = snap.chain.plants[id]?.unitsPerSec ?? 0;
    if (r < rate) {
      rate = r;
      best = id;
    }
  }
  return best;
}

/** Plants cost at most this many times the cheapest open one to be "the next plant" of the chain. */
export const NEXT_PLANT_SPREAD = 20;

/** The next plant to suggest among the open ones: the first in the chain's order that isn't far dearer than the cheapest. */
export function pickNextPlant<T extends { cost: number }>(open: readonly T[]): T | undefined {
  const cheapest = Math.min(...open.map((p) => p.cost));
  return open.find((p) => p.cost <= cheapest * NEXT_PLANT_SPREAD);
}

export function nextGoals(s: GameState, snap: EconomySnapshot, max = 3): Goal[] {
  const goals: Goal[] = [];
  const gm = snap.gm;

  // A plant out of material (or about to be), with nothing on the way, is the most urgent thing on the map.
  {
    const auto = supplierOf(s).autoBuy;
    let low: { id: string; units: number; material: MaterialId; need: MaterialStock } | null = null;
    for (const [id, b] of plantsOf(s)) {
      const st = snap.chain.plants[id];
      if (!st || !Object.keys(st.need).length) continue;
      if (s.chain.shipments.some((sh) => !sh.back && sh.to === id && sh.materials)) continue;
      const have = unitsInStock(b.plant, st.need);
      const out = b.plant.status === "noRaw";
      // auto-restock looks after a plant that is only running low
      if (!out && (have.n >= LOW_STOCK_UNITS || (auto && b.plant.autoBuy))) continue;
      const material = b.plant.short ?? have.short ?? (Object.keys(st.need)[0] as MaterialId);
      const units = out ? -1 : have.n;
      if (!low || units < low.units) low = { id, units, material, need: st.need };
    }
    if (low) {
      // the biggest order (up to 10 units) that fits the warehouse and the cash above the wage
      // reserve; else what one unit costs. A plant that is only running low waits for the cash.
      const plan = suggestedRestock(s, low.id, low.need, RESTOCK_UNITS);
      const shown = plan.units ? plan : restockPlan(s, low.id, low.need, 1, true);
      if (plan.units || low.units < 1)
        goals.push({ kind: "materials", icon: MATERIAL_BY_ID[low.material].emoji, plot: low.id, material: low.material, cost: shown.cost, units: Math.max(1, shown.units) });
    }
  }

  // Once the supplier delivers automatically, switch it on: no more buying by hand.
  if (supplierOf(s).autoBuy) {
    const off = plantsOf(s)
      .filter(([, b]) => !b.plant.autoBuy && plantMaterials(b.type as PlantType).length > 0)
      .map(([id]) => id);
    if (off.length) goals.push({ kind: "autoBuy", icon: "🔁", plots: off });
  }

  // A warehouse that holds only a few minutes of work keeps running dry: make it bigger.
  {
    let worst: Extract<Goal, { kind: "warehouse" }> | null = null;
    for (const [id, b] of plantsOf(s)) {
      const st = snap.chain.plants[id];
      const per = st ? stockTotal(st.need) : 0;
      if (!st || per <= 0 || st.unitsPerSec <= 0) continue;
      const minutes = warehouseCap(b.plant) / per / st.unitsPerSec / 60;
      const cost = warehouseCost(b, gm.costMult);
      if (minutes < WAREHOUSE_MINUTES && cost !== null && (!worst || minutes < worst.minutes)) worst = { kind: "warehouse", icon: "🏬", plot: id, cost, minutes };
    }
    if (worst) goals.push(worst);
  }

  // An assembly line starved of parts is next.
  for (const [id, b] of plantsOf(s)) {
    if (b.type === "assemblyPlant" && b.plant.status === "noParts" && b.plant.missing) {
      const plot = makerPlot(s, snap, b.plant.missing) ?? id;
      const maker = s.city.buildings[plot];
      const fix = maker?.plant ? cheapestUpgrade(maker, gm) : null;
      goals.push({ kind: "shortage", icon: "⚠️", plot, component: b.plant.missing, ...(fix ?? {}) });
      break;
    }
  }

  // The first car is built: open a dealership to sell it.
  if (canOpenDealers(s) && !DEALERS.some((d) => s.dealers[d.id].owned)) {
    const d = DEALERS[0];
    goals.push({ kind: "dealer", icon: d.emoji, cost: d.cost, dealer: d.id });
  }

  // Dealers can't keep up: finished cars are waiting at the plants.
  let slowGoal: Extract<Goal, { kind: "dealerSlow" }> | null = null;
  const waiting = plantsOf(s).reduce((a, [, b]) => (b.type === "assemblyPlant" && b.plant.status === "full" ? a + Math.floor(b.plant.out) : a), 0);
  if (waiting >= 1) {
    const best = cheapestDealerStep(s);
    if (best) goals.push({ kind: "dealerFull", icon: best.icon, cost: best.cost, dealer: best.dealer, open: best.open, perMin: waiting });
  } else {
    // ...or before that: the showrooms are nearly full, so they (not the plants) set the pace of sales.
    // Without this a player who follows the goals keeps one dealer for hours and sales stop growing.
    // (listed after the plant, car and upgrade goals, below: a cheap dealer step first, every time,
    // kept the goals that grow the empire off the list; the 24 h goal-follower earned 2.4 times less)
    const slow = showroomBacklog(s, snap);
    if (slow) {
      const best = cheapestDealerStep(s);
      if (best) slowGoal = { kind: "dealerSlow", icon: best.icon, cost: best.cost, dealer: best.dealer, open: best.open, waiting: slow };
    }
  }

  // Research points piling up unused: the cheapest open node they already pay for. It costs no
  // cash and only makes the empire better, so it comes before the goals that spend money.
  if (s.chain.firstCar) {
    const node = RESEARCH.filter((r) => r.cost <= s.rp && canResearch(s, r.id)).sort((a, b) => a.cost - b.cost)[0];
    if (node) goals.push({ kind: "research", icon: "🔬", research: node.id, points: node.cost });
  }

  // A production milestone that unlocks the next plant (5 bodies → Engine Factory).
  for (const p of PLANTS) {
    const lock = hasPlant(s, p.id) ? null : plantLock(s, p.id);
    if (lock?.kind !== "made") continue;
    const plot = plantsOf(s).find(([, b]) => b.type === MAKER[lock.item])?.[0] ?? null;
    goals.push({ kind: "made", icon: PLANT_BY_ID[p.id].emoji, plant: p.id, item: lock.item, n: lock.n, have: lock.have, plot });
    break;
  }

  // The next plant in the chain.
  // (a plant whose site is going up already counts: the next one can start alongside it)
  const building = (t: PlantType) => Object.entries(s.city.sites).find(([, st]) => st.type === t)?.[0];
  // (the landmark works have their own screen and steps: config/landmarks.ts)
  // (in the list's order, but not one that costs 20 times the cheapest open one: the order would put
  // the 150M Hydrogen Works ahead of the transmission, wheel and brake plants that cost a few hundred
  // thousand, and a player following the goals saved up for it for hours with those lines unbuilt)
  const next = pickNextPlant(PLANTS.filter((p) => !p.landmark && !hasPlant(s, p.id) && !building(p.id) && plantLock(s, p.id) === null));
  if (next) {
    const plot = freePlotFor(s, next.id);
    if (plot) {
      const land = ownsLand(s, plot) ? 0 : landCost(s, plot);
      goals.push({ kind: "plant", icon: next.emoji, cost: land + constructionCost(s, plot), plant: next.id, plot, reserve: workingCapital(s, snap, s.chain.firstCar ? RESERVE_UNITS : RESERVE_UNITS_FIRST_CAR) });
    } else {
      const z = nextZone(s);
      if (z && !zoneBlocker(s, z.id)) goals.push({ kind: "zone", icon: "🗺️", cost: ZONE_BY_ID[z.id].cost, zone: z.id });
    }
  }

  // The next car model: usually a better component grade somewhere.
  if (hasPlant(s, "assemblyPlant")) {
    const car = CARS.find((c) => carLock(s, c, gm) !== null);
    if (car) {
      const lock = carLock(s, car, gm);
      if (lock?.kind === "grade") {
        const comp = (Object.keys(MAKER) as ComponentId[]).find((c) => MAKER[c] === lock.plant && bestGrade(s, c) < lock.grade);
        const plot = comp ? plantsOf(s).find(([, b]) => b.type === lock.plant)?.[0] ?? null : null;
        const b = plot ? s.city.buildings[plot] : null;
        goals.push({ kind: "car", icon: car.emoji, cost: b ? (gradeCost(b, gm) ?? undefined) : undefined, car: car.id, plot, requirement: lock });
      } else if (lock && lock.kind !== "plant") {
        goals.push({ kind: "car", icon: car.emoji, car: car.id, plot: null, requirement: lock });
      }
    }
  }

  // While saving up: the cheapest upgrade that makes more of something.
  // When it is affordable now and the next plant is still far away, it comes first.
  // Never at the cost of the materials: keep enough cash to restock every plant for a few units,
  // and don't speed up a plant that is waiting for material anyway.
  const reserve = workingCapital(s, snap);
  // While an assembly line is busy with every part it needs, it is the bottleneck: upgrade it first.
  const busyLine = plantsOf(s).some(([, b]) => b.type === "assemblyPlant" && b.plant.status === "ok");
  let best: Extract<Goal, { kind: "upgrade" }> | null = null;
  for (const [id, b] of plantsOf(s)) {
    if (b.plant.status === "noRaw") continue;
    if (busyLine && b.type !== "assemblyPlant") continue;
    for (const what of ["speed", "level"] as const) {
      const cost = what === "speed" ? speedCost(b, gm) : levelCost(b, gm);
      if (cost !== null && (!best || cost < best.cost)) best = { kind: "upgrade", icon: what === "speed" ? "⚡" : "⬆️", cost, plot: id, what };
    }
  }
  const plantGoal = goals.find((g) => g.kind === "plant");
  if (best && best.cost <= s.cash && best.cost + reserve > s.cash) best = null;
  // before the first car, everything goes towards the next plant of the chain (no detours), also while
  // the Engine Factory is still locked: the starting cash then pays for it and the Assembly Plant, and
  // the first car comes in ~8 minutes. Upgrades bought with it meant 20 more minutes of saving up at a
  // few dollars a second, and most new players left in that wait (funnel, Dec 2026). The upgrades come
  // back with the first car, paid by its reward (config/achievements.ts, first_car).
  const firstCarFocus = !s.chain.firstCar;
  if (firstCarFocus) best = null;
  // the next plant is "far" when it takes more than ~10 minutes of income to save up for it
  const far = !plantGoal || ("cost" in plantGoal && plantGoal.cost - s.cash > Math.max(s.cash * 2, snap.incomePerSec * 600));
  if (best && best.cost <= s.cash && far) {
    const urgent = goals[0]?.kind === "shortage" || goals[0]?.kind === "dealer" || goals[0]?.kind === "materials" ? 1 : 0;
    goals.splice(urgent, 0, best);
  } else if (best && goals.length < max) goals.push(best);
  if (slowGoal && goals.length < max) goals.push(slowGoal);

  // Garages are a side business: keep them staffed.
  for (const [plot, st] of Object.entries(snap.city.garages)) {
    const g = s.city.buildings[plot]?.garage;
    if (g && g.facilities.length === 0) {
      goals.push({ kind: "facility", icon: "🛠️", plot });
      break;
    }
    if (st.workstations > st.staffed && st.workers < st.workerCap) {
      goals.push({ kind: "worker", icon: "👷", plot, idle: st.workstations - st.staffed });
      break;
    }
  }

  // the Racing District, once there is a car to race (the racing team is in the first city)
  if (s.chain.firstCar && s.activeCity === HOME_CITY) {
    const R = s.racing;
    if (!R.unlocked) goals.push({ kind: "racing", icon: "🏁", cost: racingCost(s) });
    else if (!R.cars.length && !R.orders.length && !R.arrivals.length) goals.push({ kind: "raceCar", icon: "🚛" });
    else if (R.cars.length && !R.cars.some((c) => atTrack(c) || c.location === "transit")) {
      // every car is at the factory lot: one has to make the trip to the paddock
      const rc = R.cars[0];
      const trip = carTrip(s, rc, "racing");
      if (trip) goals.push({ kind: "sendCar", icon: "🚚", car: rc.id, cost: trip.fee });
    }
    else if (R.cars.length && R.stats.races === 0 && !R.live) goals.push({ kind: "firstRace", icon: "🏎️" });
  }

  // new land around the districts, once the requirements are met
  const terr = nextTerritory(s);
  if (terr && s.chain.firstCar) {
    const lock = territoryLock(s, terr.id);
    if (!lock || lock.kind === "cash") goals.push({ kind: "territory", icon: terr.emoji, cost: terr.cost, territory: terr.id });
  }

  // a new city, once the first one has opened all its land
  for (const city of OPENABLE_CITIES) {
    const st = cityUnlockStatus(s, city);
    if (!st.owned && s.activeCity === st.after && st.territories >= st.needed) {
      goals.push({ kind: "city", icon: CITIES[city].emoji, cost: st.price, city });
      break;
    }
  }

  const nextManager = MANAGERS.find((m) => !s.managers[m.id].hired && isManagerUnlocked(s, m.id));
  if (nextManager && !firstCarFocus) goals.push({ kind: "manager", icon: nextManager.avatar, cost: nextManager.cost, manager: nextManager.id });

  if (canImperium(s)) {
    const stalled = incomeStalled(s);
    const g: Goal = { kind: "imperium", icon: "⭐", stars: pendingStars(s), stalled };
    // worth it now (growth stalled) → first; otherwise a quiet option
    if (stalled) goals.unshift(g);
    else goals.splice(Math.min(goals.length, max - 1), 0, g);
  }
  // a plant going up: shown once nothing more urgent needs doing (it only needs waiting)
  const firstSite = PLANTS.map((p) => (hasPlant(s, p.id) ? undefined : building(p.id))).find(Boolean);
  if (firstSite) {
    const st = s.city.sites[firstSite];
    goals.push({ kind: "site", icon: "🏗️", plot: firstSite, type: st.type, progress: progressOf(s, firstSite) ?? 0, left: remainingOf(s, firstSite) });
  }
  // over the account's limit: say so first, and suggest nothing that spends money it doesn't have
  if (s.chain.suspended) {
    const limit = debtLimit(s);
    const spending: Goal["kind"][] = ["plant", "upgrade", "warehouse", "dealer", "dealerFull", "dealerSlow", "zone", "territory", "manager", "car", "racing", "imperium"];
    const keep = goals.filter((g) => !spending.includes(g.kind) && !(g.kind === "shortage" && g.what));
    return [{ kind: "debt" as const, icon: "⛔", owed: s.chain.owed, limit, resume: limit * DEBT.halt * DEBT.resume }, ...keep].slice(0, max);
  }
  return goals.slice(0, max);
}

/** Cash that should stay free to buy materials for the next few units of every plant. */
export function workingCapital(s: GameState, snap: EconomySnapshot, units = RESERVE_UNITS): number {
  let c = 0;
  for (const [id] of plantsOf(s)) {
    const st = snap.chain.plants[id];
    if (st && Object.keys(st.need).length) c += restockPlan(s, id, st.need, units, true).cost;
  }
  return c;
}

/** Share of the showrooms' room that has to be taken before the dealers count as the bottleneck. */
export const SHOWROOM_BACKLOG = 0.6;

/** Cars in the showrooms when they hold at least SHOWROOM_BACKLOG of their room (else 0). */
export function showroomBacklog(s: GameState, snap: EconomySnapshot): number {
  let cars = 0;
  let cap = 0;
  for (const d of DEALERS) {
    if (!s.dealers[d.id].owned) continue;
    const info = snap.chain.dealers[d.id];
    if (!info) continue;
    cars += s.chain.dealers[d.id]?.cars ?? 0;
    cap += info.stockCap;
  }
  return cap > 0 && cars >= 2 && cars >= cap * SHOWROOM_BACKLOG ? Math.floor(cars) : 0;
}

/** The cheapest way to sell more cars: open a dealer the player can open, or upgrade one. */
function cheapestDealerStep(s: GameState): { icon: string; cost: number; dealer: DealerId; open: boolean } | null {
  let best: { icon: string; cost: number; dealer: DealerId; open: boolean } | null = null;
  for (const d of DEALERS) {
    const st = s.dealers[d.id];
    const open = !st.owned;
    if (open && dealerRequirement(s, d.id) !== null) continue;
    const cost = open ? d.cost : dealerUpgradeCost(s, d.id);
    if (!Number.isFinite(cost)) continue;
    if (!best || cost < best.cost) best = { icon: d.emoji, cost, dealer: d.id, open };
  }
  return best;
}

/** The cheaper of a plant's speed and level upgrades. */
function cheapestUpgrade(b: Parameters<typeof speedCost>[0], gm: EconomySnapshot["gm"]): { cost: number; what: "speed" | "level" } | null {
  const sp = speedCost(b, gm);
  const lv = levelCost(b, gm);
  if (sp === null && lv === null) return null;
  return lv === null || (sp !== null && sp <= lv) ? { cost: sp!, what: "speed" } : { cost: lv, what: "level" };
}

/** How many minutes of income history the stall check looks back over. */
export const STALL_WINDOW_MIN = 20;

/** Income has grown less than 15% over the last 20 minutes of play. */
export function incomeStalled(s: GameState): boolean {
  // only this run: an expansion resets income on purpose
  const h = s.history.filter((p) => p.t >= s.runStartedAt);
  if (h.length < 2) return false;
  const last = h[h.length - 1];
  const past = [...h].reverse().find((p) => last.t - p.t >= STALL_WINDOW_MIN * 60_000);
  return !!past && past.income > 0 && last.income < past.income * 1.15;
}
