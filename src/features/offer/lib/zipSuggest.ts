import zipcodes from "zipcodes";

export type Ring = "near" | "mid" | "far";
export type SuggestedZip = { zip: string; city: string; state: string; dir: string; miles: number };

export const RINGS: Record<Ring, { min: number; max: number }> = {
    near: { min: 25, max: 60 },
    mid: { min: 60, max: 120 },
    far: { min: 120, max: 200 },
};

const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export function extractZip(address: string | null | undefined): string | null {
    if (!address) return null;
    const state = address.match(/\b[A-Z]{2} (\d{5})(?:-\d{4})?\b/);
    if (state) return state[1];
    const all = address.match(/\b\d{5}\b/g);
    return all ? all[all.length - 1] : null;
}

export function zipsInRadius(zip: string, maxMiles: number): string[] {
    if (!zipcodes.lookup(zip)) return [];
    return zipcodes.radius(zip, maxMiles) as string[];
}

function bearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const r = Math.PI / 180;
    const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
    const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
    return ((Math.atan2(y, x) / r) + 360) % 360;
}

export function suggestZips(zip: string, ring: Ring): SuggestedZip[] {
    const origin = zipcodes.lookup(zip);
    if (!origin) return [];
    const { min, max } = RINGS[ring];
    const cities = new Map<string, { zips: string[]; lat: number; lon: number; city: string; state: string }>();
    for (const z of zipsInRadius(zip, max)) {
        const info = zipcodes.lookup(z);
        if (!info) continue;
        const d = zipcodes.distance(zip, z);
        if (d == null || d < min) continue;
        const key = `${info.city}|${info.state}`;
        const c = cities.get(key);
        if (c) c.zips.push(z);
        else cities.set(key, { zips: [z], lat: info.latitude, lon: info.longitude, city: info.city, state: info.state });
    }
    const bySector = new Map<number, { zips: string[]; lat: number; lon: number; city: string; state: string }>();
    for (const c of cities.values()) {
        const sector = Math.round(bearing(origin.latitude, origin.longitude, c.lat, c.lon) / 45) % 8;
        const prev = bySector.get(sector);
        if (!prev || c.zips.length > prev.zips.length) bySector.set(sector, c);
    }
    return [...bySector.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([sector, c]) => {
            const z = [...c.zips].sort()[0];
            return { zip: z, city: c.city, state: c.state, dir: DIRS[sector], miles: Math.round(zipcodes.distance(zip, z) ?? 0) };
        });
}

export function zipCity(zip: string): string | null {
    const info = zipcodes.lookup(zip);
    return info ? `${info.city}, ${info.state}` : null;
}


export function zipState(zip: string | null): string | null {
    if (!zip) return null;
    return zipcodes.lookup(zip)?.state ?? null;
}
