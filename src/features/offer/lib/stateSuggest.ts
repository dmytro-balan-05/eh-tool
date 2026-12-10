import zipcodes from "zipcodes";

export type StatePair = {
    from: string;
    to: string;
    fromZip: string;
    toZip: string;
    extra: number;
    note: string;
};

export type LaneHint = { from: string; to: string; roads: string[]; pickupOff: number; deliveryOff: number };

export const FREQUENT = ["CA", "VA", "PA", "NJ", "TN", "NY", "CT", "GA", "MD", "IL", "KY", "IN"];

export const NEIGHBORS: Record<string, string[]> = {
    AL: ["FL", "GA", "MS", "TN"],
    AZ: ["CA", "CO", "NM", "NV", "UT"],
    AR: ["LA", "MO", "MS", "OK", "TN", "TX"],
    CA: ["AZ", "NV", "OR"],
    CO: ["AZ", "KS", "NE", "NM", "OK", "UT", "WY"],
    CT: ["MA", "NY", "RI"],
    DE: ["MD", "NJ", "PA"],
    DC: ["MD", "VA"],
    FL: ["AL", "GA"],
    GA: ["AL", "FL", "NC", "SC", "TN"],
    ID: ["MT", "NV", "OR", "UT", "WA", "WY"],
    IL: ["IN", "IA", "KY", "MO", "WI"],
    IN: ["IL", "KY", "MI", "OH"],
    IA: ["IL", "MN", "MO", "NE", "SD", "WI"],
    KS: ["CO", "MO", "NE", "OK"],
    KY: ["IL", "IN", "MO", "OH", "TN", "VA", "WV"],
    LA: ["AR", "MS", "TX"],
    ME: ["NH"],
    MD: ["DE", "PA", "VA", "WV", "DC"],
    MA: ["CT", "NH", "NY", "RI", "VT"],
    MI: ["IN", "OH", "WI"],
    MN: ["IA", "ND", "SD", "WI"],
    MS: ["AL", "AR", "LA", "TN"],
    MO: ["AR", "IL", "IA", "KS", "KY", "NE", "OK", "TN"],
    MT: ["ID", "ND", "SD", "WY"],
    NE: ["CO", "IA", "KS", "MO", "SD", "WY"],
    NV: ["AZ", "CA", "ID", "OR", "UT"],
    NH: ["ME", "MA", "VT"],
    NJ: ["DE", "NY", "PA"],
    NM: ["AZ", "CO", "OK", "TX", "UT"],
    NY: ["CT", "MA", "NJ", "PA", "VT"],
    NC: ["GA", "SC", "TN", "VA"],
    ND: ["MN", "MT", "SD"],
    OH: ["IN", "KY", "MI", "PA", "WV"],
    OK: ["AR", "CO", "KS", "MO", "NM", "TX"],
    OR: ["CA", "ID", "NV", "WA"],
    PA: ["DE", "MD", "NJ", "NY", "OH", "WV"],
    RI: ["CT", "MA"],
    SC: ["GA", "NC"],
    SD: ["IA", "MN", "MT", "NE", "ND", "WY"],
    TN: ["AL", "AR", "GA", "KY", "MS", "MO", "NC", "VA"],
    TX: ["AR", "LA", "NM", "OK"],
    UT: ["AZ", "CO", "ID", "NV", "NM", "WY"],
    VT: ["MA", "NH", "NY"],
    VA: ["KY", "MD", "NC", "TN", "WV", "DC"],
    WA: ["ID", "OR"],
    WV: ["KY", "MD", "OH", "PA", "VA"],
    WI: ["IL", "IA", "MI", "MN"],
    WY: ["CO", "ID", "MT", "NE", "SD", "UT"],
};

export const STATE_ZIP: Record<string, string> = {
    AL: "35203", AZ: "85009", AR: "72201", CA: "90021", CO: "80216", CT: "06103", DE: "19801", DC: "20001",
    FL: "32801", GA: "30303", ID: "83702", IL: "60607", IN: "46204", IA: "50309", KS: "67202", KY: "40202",
    LA: "70112", ME: "04101", MD: "21201", MA: "02110", MI: "48201", MN: "55401", MS: "39201", MO: "64106",
    MT: "59101", NE: "68102", NV: "89101", NH: "03101", NJ: "07102", NM: "87102", NY: "10001", NC: "28202",
    ND: "58102", OH: "43215", OK: "73102", OR: "97210", PA: "19104", RI: "02903", SC: "29201", SD: "57104",
    TN: "37203", TX: "75207", UT: "84101", VT: "05401", VA: "23219", WA: "98108", WV: "25301", WI: "53202",
    WY: "82001",
};

type City = { zip: string; city: string; state: string; lat: number; lon: number; n: number };

export const CLOSE_EXTRA = 80;
export const FAR_EXTRA = 200;
const CANDIDATE_EXTRA = 300;
const CANDIDATE_REACH = 500;
const PER_STATE = 2;
const FAR_LIMIT = 12;
let byState: Map<string, City[]> | null = null;

function citiesByState(): Map<string, City[]> {
    if (byState) return byState;
    const groups = new Map<string, { zip: string; city: string; state: string; lat: number; lon: number; n: number }>();
    for (const info of Object.values(zipcodes.codes)) {
        if (!info?.latitude || !info.city) continue;
        const key = `${info.city}|${info.state}`;
        const g = groups.get(key);
        if (g) {
            g.n++;
            g.lat += info.latitude;
            g.lon += info.longitude;
            if (info.zip < g.zip) g.zip = info.zip;
        } else {
            groups.set(key, { zip: info.zip, city: info.city, state: info.state, lat: info.latitude, lon: info.longitude, n: 1 });
        }
    }
    byState = new Map();
    for (const g of groups.values()) {
        if (g.n < 2) continue;
        const list = byState.get(g.state) ?? [];
        list.push({ zip: g.zip, city: g.city, state: g.state, lat: g.lat / g.n, lon: g.lon / g.n, n: g.n });
        byState.set(g.state, list);
    }
    return byState;
}

type Point = { lat: number; lon: number };

export function miles(a: Point, b: Point): number {
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r;
    const dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

function ring2(state: string): string[] {
    const first = new Set(NEIGHBORS[state] ?? []);
    const out = new Set<string>();
    for (const n of first) for (const m of NEIGHBORS[n] ?? []) if (m !== state && !first.has(m)) out.add(m);
    return [...out];
}

export type Side = "pickup" | "delivery";
export type Candidate = { side: Side; state: string; city: City };
export type Hook = { side: Side; state: string; city: City; extra: number; anchorMiles: number };

export function candidates(p: Point, d: Point, fromState: string, toState: string): Candidate[] {
    const pd = miles(p, d);
    const out: Candidate[] = [];
    const scan = (states: string[], side: Side) => {
        const anchor = side === "pickup" ? p : d;
        for (const st of states) {
            const ranked: { city: City; score: number }[] = [];
            for (const c of citiesByState().get(st) ?? []) {
                const reach = miles(c, anchor);
                if (reach > CANDIDATE_REACH) continue;
                const extra = side === "pickup" ? reach + pd - miles(c, d) : pd + reach - miles(p, c);
                if (extra > CANDIDATE_EXTRA) continue;
                ranked.push({ city: c, score: extra + 0.15 * reach });
            }
            ranked.sort((x, y) => x.score - y.score);
            for (const r of ranked.slice(0, PER_STATE)) out.push({ side, state: st, city: r.city });
        }
    };
    scan([...(NEIGHBORS[fromState] ?? []), ...ring2(fromState)], "pickup");
    scan([...(NEIGHBORS[toState] ?? []), ...ring2(toState)], "delivery");
    return out;
}

export function straightHooks(p: Point, d: Point, list: Candidate[]): Hook[] {
    const pd = miles(p, d);
    return list.map((c) => {
        const anchorMiles = miles(c.city, c.side === "pickup" ? p : d);
        const extra = c.side === "pickup" ? anchorMiles + pd - miles(c.city, d) : pd + anchorMiles - miles(p, c.city);
        return { ...c, extra, anchorMiles };
    });
}

export function buildPairs(
    from: { zip: string; state: string },
    to: { zip: string; state: string },
    hooks: Hook[],
    lanes: LaneHint[] = [],
): { close: StatePair[]; far: StatePair[] } {
    const best = new Map<string, Hook>();
    for (const h of hooks) {
        const key = `${h.side}|${h.state}`;
        const prev = best.get(key);
        const score = h.extra + 0.15 * h.anchorMiles;
        if (!prev || score < prev.extra + 0.15 * prev.anchorMiles) best.set(key, h);
    }
    const pick = [...best.values()].filter((h) => h.side === "pickup");
    const drop = [...best.values()].filter((h) => h.side === "delivery");
    const nbFrom = new Set(NEIGHBORS[from.state] ?? []);
    const nbTo = new Set(NEIGHBORS[to.state] ?? []);

    const seen = new Set([`${from.state}-${to.state}`, `${to.state}-${from.state}`]);
    const zipFor = (state: string) => (state === from.state ? from.zip : state === to.state ? to.zip : STATE_ZIP[state]);
    const make = (f: string, t: string, extra: number, note: string, fz?: string, tz?: string): StatePair | null => {
        const key = `${f}-${t}`;
        if (f === t || seen.has(key)) return null;
        const fromZip = fz ?? zipFor(f);
        const toZip = tz ?? zipFor(t);
        if (!fromZip || !toZip) return null;
        seen.add(key);
        return { from: f, to: t, fromZip, toZip, extra: Math.max(0, Math.round(extra)), note };
    };
    const via = (h: Hook) => `${h.city.city}, ${h.city.state}`;
    const byExtra = (a: StatePair, b: StatePair) =>
        a.extra - b.extra || (FREQUENT.includes(a.from) ? 0 : 1) - (FREQUENT.includes(b.from) ? 0 : 1);

    const close: StatePair[] = [];
    const far: StatePair[] = [];
    const place = (x: StatePair | null, isNeighbor: boolean) => {
        if (!x) return;
        if (isNeighbor && x.extra <= CLOSE_EXTRA) close.push(x);
        else if (x.extra <= FAR_EXTRA) far.push(x);
        else seen.delete(`${x.from}-${x.to}`);
    };

    for (const h of pick) place(make(h.state, to.state, h.extra, `from ${via(h)}`, h.city.zip), nbFrom.has(h.state));
    for (const h of drop) place(make(from.state, h.state, h.extra, `to ${via(h)}`, undefined, h.city.zip), nbTo.has(h.state));
    for (const a of pick) {
        if (!nbFrom.has(a.state)) continue;
        for (const b of drop) {
            if (!nbTo.has(b.state)) continue;
            place(make(a.state, b.state, a.extra + b.extra, `${via(a)} → ${via(b)}`, a.city.zip, b.city.zip), true);
        }
    }
    for (const l of lanes) {
        const roads = l.roads.length ? `${l.roads.join(", ")}, ` : "";
        const x = make(l.from, l.to, l.pickupOff + l.deliveryOff, `${roads}highway lane`);
        if (x) far.push(x);
    }
    close.sort(byExtra);
    far.sort(byExtra);
    return { close, far: far.slice(0, FAR_LIMIT) };
}

export const LOCAL_RADIUS = 50;
const LOCAL_MIN = 40;
const LOCAL_MAX = 150;
const LOCAL_MIN_ZIPS = 8;
const LOCAL_CLOSE = 60;
const LOCAL_FAR = 150;
const LOCAL_PER_SIDE = 20;
const LOCAL_PICK = 6;

export function localCandidates(p: Point, d: Point, state: string): Candidate[] {
    const pd = miles(p, d);
    const ranked: { c: Candidate; score: number }[] = [];
    for (const city of citiesByState().get(state) ?? []) {
        if (city.n < LOCAL_MIN_ZIPS) continue;
        const size = 25 * Math.log2(city.n);
        const rp = miles(city, p);
        if (rp >= LOCAL_MIN && rp <= LOCAL_MAX) {
            ranked.push({ c: { side: "pickup", state, city }, score: rp + pd - miles(city, d) - size });
        }
        const rd = miles(city, d);
        if (rd >= LOCAL_MIN && rd <= LOCAL_MAX) {
            ranked.push({ c: { side: "delivery", state, city }, score: pd + rd - miles(p, city) - size });
        }
    }
    ranked.sort((x, y) => x.score - y.score);
    const pick = ranked.filter((r) => r.c.side === "pickup").slice(0, LOCAL_PER_SIDE);
    const drop = ranked.filter((r) => r.c.side === "delivery").slice(0, LOCAL_PER_SIDE);
    return [...pick, ...drop].map((r) => r.c);
}

export function buildLocalPairs(
    from: { zip: string; city: string },
    to: { zip: string; city: string },
    hooks: Hook[],
): { close: StatePair[]; far: StatePair[] } {
    const spread = (side: Side) => {
        const rank = (h: Hook) => h.extra - 25 * Math.log2(h.city.n);
        const list = hooks.filter((h) => h.side === side).sort((a, b) => rank(a) - rank(b));
        const out: Hook[] = [];
        for (const h of list) {
            if (out.length >= LOCAL_PICK) break;
            if (out.some((o) => miles(o.city, h.city) < LOCAL_RADIUS * 0.8)) continue;
            out.push(h);
        }
        return out;
    };
    const pick = spread("pickup");
    const drop = spread("delivery");
    const seen = new Set<string>();
    const close: StatePair[] = [];
    const far: StatePair[] = [];
    const place = (x: StatePair) => {
        const key = `${x.fromZip}-${x.toZip}`;
        if (seen.has(key)) return;
        seen.add(key);
        if (x.extra <= LOCAL_CLOSE) close.push(x);
        else if (x.extra <= LOCAL_FAR) far.push(x);
    };
    const mi = (h: Hook) => Math.round(h.anchorMiles);
    for (const h of pick) {
        place({ from: h.city.city, to: to.city, fromZip: h.city.zip, toZip: to.zip, extra: Math.max(0, Math.round(h.extra)), note: `pickup circle moved ${mi(h)} mi` });
    }
    for (const h of drop) {
        place({ from: from.city, to: h.city.city, fromZip: from.zip, toZip: h.city.zip, extra: Math.max(0, Math.round(h.extra)), note: `delivery circle moved ${mi(h)} mi` });
    }
    for (const a of pick.slice(0, 2)) {
        for (const b of drop.slice(0, 2)) {
            place({ from: a.city.city, to: b.city.city, fromZip: a.city.zip, toZip: b.city.zip, extra: Math.max(0, Math.round(a.extra + b.extra)), note: "both circles moved" });
        }
    }
    return { close, far: far.slice(0, FAR_LIMIT) };
}
