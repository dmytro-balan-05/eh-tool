import zipcodes from "zipcodes";
import hubs from "./lib/hubs.json";
import routes from "./lib/laneRoutes.json";
import type { LaneHint } from "./lib/stateSuggest";

type Hub = { zip: string; city: string; state: string };
type RouteData = { miles: number; roads: string[]; pts: [number, number][] };

const MAX_OFF = 60;
const MI_PER_DEG = 69.17;
const HUBS = new Map((hubs as Hub[]).map((h) => [h.zip, h]));
const ROUTES = routes as unknown as Record<string, RouteData>;

function project(lon: number, lat: number, cosLat: number): [number, number] {
    return [lon * cosLat * MI_PER_DEG, lat * MI_PER_DEG];
}

export function nearestOnRoute(pts: [number, number][], lon: number, lat: number) {
    const cosLat = Math.cos((lat * Math.PI) / 180);
    const [px, py] = project(lon, lat, cosLat);
    let best = { off: Infinity, pos: 0 };
    let along = 0;
    for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = project(pts[i - 1][0], pts[i - 1][1], cosLat);
        const [bx, by] = project(pts[i][0], pts[i][1], cosLat);
        const dx = bx - ax;
        const dy = by - ay;
        const len2 = dx * dx + dy * dy;
        const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
        const off = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
        const len = Math.sqrt(len2);
        if (off < best.off) best = { off, pos: along + t * len };
        along += len;
    }
    return best;
}

export function findRoadLanes(fromZip: string, toZip: string, limit = 12): LaneHint[] {
    const p = zipcodes.lookup(fromZip);
    const d = zipcodes.lookup(toZip);
    if (!p || !d) return [];
    const best = new Map<string, LaneHint>();
    for (const [key, r] of Object.entries(ROUTES)) {
        const [a, b] = key.split("-");
        const from = HUBS.get(a);
        const to = HUBS.get(b);
        if (!from || !to || from.state === to.state) continue;
        const np = nearestOnRoute(r.pts, p.longitude, p.latitude);
        if (np.off > MAX_OFF) continue;
        const nd = nearestOnRoute(r.pts, d.longitude, d.latitude);
        if (nd.off > MAX_OFF || nd.pos <= np.pos) continue;
        const hint = { from: from.state, to: to.state, roads: r.roads, pickupOff: Math.round(np.off), deliveryOff: Math.round(nd.off) };
        const pair = `${hint.from}-${hint.to}`;
        const prev = best.get(pair);
        if (!prev || hint.pickupOff + hint.deliveryOff < prev.pickupOff + prev.deliveryOff) best.set(pair, hint);
    }
    return [...best.values()]
        .sort((x, y) => x.pickupOff + x.deliveryOff - (y.pickupOff + y.deliveryOff))
        .slice(0, limit);
}
