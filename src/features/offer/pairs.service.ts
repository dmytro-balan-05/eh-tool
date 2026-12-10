import zipcodes from "zipcodes";
import { buildLocalPairs, buildPairs, candidates, localCandidates, straightHooks, type Candidate, type Hook, type StatePair } from "./lib/stateSuggest";
import { findRoadLanes } from "./lanes.service";

export type PairsResult = { close: StatePair[]; far: StatePair[]; other?: StatePair[]; road: boolean };

const OSRM = process.env.OSRM_URL ?? "https://router.project-osrm.org";
const METERS_PER_MILE = 1609.34;
const cache = new Map<string, PairsResult>();

async function roadHooks(p: { lat: number; lon: number }, d: { lat: number; lon: number }, list: Candidate[]): Promise<Hook[] | null> {
    const pts = [p, d, ...list.map((c) => c.city)];
    const coords = pts.map((x) => `${x.lon.toFixed(5)},${x.lat.toFixed(5)}`).join(";");
    try {
        const res = await fetch(`${OSRM}/table/v1/driving/${coords}?annotations=distance`, { signal: AbortSignal.timeout(10000) });
        if (!res.ok) return null;
        const m: (number | null)[][] | undefined = (await res.json())?.distances;
        if (!m) return null;
        const mi = (i: number, j: number) => (m[i]?.[j] == null ? null : (m[i][j] as number) / METERS_PER_MILE);
        const pd = mi(0, 1);
        if (pd == null) return null;
        const out: Hook[] = [];
        list.forEach((c, k) => {
            const i = k + 2;
            if (c.side === "pickup") {
                const cp = mi(i, 0);
                const cd = mi(i, 1);
                if (cp == null || cd == null) return;
                out.push({ ...c, extra: cp + pd - cd, anchorMiles: cp });
            } else {
                const dc = mi(1, i);
                const pc = mi(0, i);
                if (dc == null || pc == null) return;
                out.push({ ...c, extra: pd + dc - pc, anchorMiles: dc });
            }
        });
        return out;
    } catch {
        return null;
    }
}

export async function suggestPairs(fromZip: string, toZip: string): Promise<PairsResult | null> {
    const key = `${fromZip}-${toZip}`;
    const cached = cache.get(key);
    if (cached) return cached;
    const a = zipcodes.lookup(fromZip);
    const b = zipcodes.lookup(toZip);
    if (!a || !b) return null;
    const p = { lat: a.latitude, lon: a.longitude };
    const d = { lat: b.latitude, lon: b.longitude };
    const list = candidates(p, d, a.state, b.state);
    const road = await roadHooks(p, d, list);
    const hooks = road ?? straightHooks(p, d, list);
    const result = { ...buildPairs({ zip: fromZip, state: a.state }, { zip: toZip, state: b.state }, hooks, findRoadLanes(fromZip, toZip)), road: !!road };
    if (road) cache.set(key, result);
    return result;
}

export async function suggestLocalPairs(fromZip: string, toZip: string): Promise<PairsResult | null> {
    const key = `local:${fromZip}-${toZip}`;
    const cached = cache.get(key);
    if (cached) return cached;
    const a = zipcodes.lookup(fromZip);
    const b = zipcodes.lookup(toZip);
    if (!a || !b) return null;
    const p = { lat: a.latitude, lon: a.longitude };
    const d = { lat: b.latitude, lon: b.longitude };
    const list = localCandidates(p, d, a.state);
    const road = await roadHooks(p, d, list);
    const hooks = road ?? straightHooks(p, d, list);
    const inter = await suggestPairs(fromZip, toZip);
    const other = [...(inter?.close ?? []), ...(inter?.far ?? [])].filter((x) => !x.note.includes("highway lane")).sort((x, y) => x.extra - y.extra).slice(0, 8);
    const result = { ...buildLocalPairs({ zip: fromZip, city: a.city }, { zip: toZip, city: b.city }, hooks), other, road: !!road };
    if (road) cache.set(key, result);
    return result;
}
