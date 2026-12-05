// survey.js — the mission ledger: resources, the survey count, the mission
// clock and the discovery log. Discoveries pay out ore, data cores and
// sometimes fuel, and what you find decides where you can afford to go next.

export const START_FUEL = 100;
export const FUEL_PER_ORE = 4;        // station trade: 1 ore -> 4 fuel
export const SOL_SECONDS = 12;        // one sol of mission clock per 12 s flown
export const SCAN_RANGE = 120;        // px: how close you must drift to scan

export function createMission() {
  return {
    fuel: START_FUEL,
    ore: 0,
    data: 0,
    elapsed: 0,
    surveyedCount: 0,
    over: false,
    won: false,
    log: [],
  };
}

export function solOf(mission) {
  return 1 + Math.floor(mission.elapsed / SOL_SECONDS);
}

/** Append a line to the discovery log (newest first), stamped with the sol. */
export function logDiscovery(mission, title, text) {
  mission.log.unshift({ sol: solOf(mission), title, text });
  if (mission.log.length > 9) mission.log.pop();
}

/** Apply a world's discovery: mark it surveyed and pay out its findings. */
export function applyDiscovery(mission, planet) {
  planet.surveyed = true;
  mission.surveyedCount += 1;
  mission.ore += planet.ore;
  mission.data += planet.data;
  mission.fuel = Math.min(START_FUEL, mission.fuel + planet.fuel);
  const gains = [];
  if (planet.ore) gains.push(`+${planet.ore} ore`);
  if (planet.data) gains.push(`+${planet.data} data cores`);
  if (planet.fuel) gains.push(`+${planet.fuel} fuel`);
  logDiscovery(mission, `${planet.name} surveyed`, `${planet.found} (${gains.join(', ') || 'charted'})`);
}

/** Trade ore for fuel at Waypoint Anchor. Returns how much fuel was bought. */
export function tradeOreForFuel(mission) {
  const bought = mission.ore * FUEL_PER_ORE;
  if (bought <= 0) return 0;
  mission.fuel = Math.min(START_FUEL, mission.fuel + bought);
  logDiscovery(mission, 'Waypoint Anchor', `Traded ${mission.ore} ore for ${bought} fuel at the Anchor's exchange.`);
  mission.ore = 0;
  return bought;
}

/** Rough fuel cost of a straight burn-and-coast hop of `dist` px. */
export function estimateHopCost(dist) {
  return Math.max(1, Math.round(dist / 90));
}
