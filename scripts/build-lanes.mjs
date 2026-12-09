import { readFileSync, writeFileSync, existsSync } from "node:fs";
import zipcodes from "zipcodes";

const HUBS = JSON.parse(readFileSync("src/features/offer/lib/hubs.json", "utf8"));
const OUT = "src/features/offer/lib/laneRoutes.json";
const OSRM = process.env.OSRM_URL ?? "https://router.project-osrm.org";
const MIN_MILES = 200;

const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function summarize(steps) {
    const miles = new Map();
    for (const s of steps) {
        const ref = (s.ref || "").split(";")[0].trim();
        if (!/^(I|US)[ -]?\d+/.test(ref)) continue;
        const key = ref.replace(/^I[ -]?/, "I-").replace(/^US[ -]?/, "US-");
        miles.set(key, (miles.get(key) ?? 0) + s.distance);
    }
    return [...miles.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
}

const pairs = [];
for (const a of HUBS) for (const b of HUBS) {
    if (a.zip === b.zip) continue;
    const d = zipcodes.distance(a.zip, b.zip);
    if (d != null && d >= MIN_MILES) pairs.push([a, b]);
}

let done = 0;
for (const [a, b] of pairs) {
    const key = `${a.zip}-${b.zip}`;
    done++;
    if (existing[key]) continue;
    const pa = zipcodes.lookup(a.zip);
    const pb = zipcodes.lookup(b.zip);
    const url = `${OSRM}/route/v1/driving/${pa.longitude},${pa.latitude};${pb.longitude},${pb.latitude}?overview=full&geometries=geojson&steps=true`;
    let data = null;
    for (let attempt = 0; attempt < 4 && !data; attempt++) {
        try {
            const res = await fetch(url);
            if (res.ok) data = await res.json();
            else await sleep(3000 * (attempt + 1));
        } catch {
            await sleep(3000 * (attempt + 1));
        }
    }
    const route = data?.routes?.[0];
    if (!route) {
        console.log(`fail ${key}`);
        continue;
    }
    const coords = route.geometry.coordinates;
    const pts = [];
    let last = null;
    for (const [lon, lat] of coords) {
        const p = [Math.round(lon * 100) / 100, Math.round(lat * 100) / 100];
        if (last && Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 0.08) continue;
        pts.push(p);
        last = p;
    }
    const end = coords[coords.length - 1];
    pts.push([Math.round(end[0] * 100) / 100, Math.round(end[1] * 100) / 100]);
    existing[key] = {
        miles: Math.round(route.distance / 1609.34),
        roads: summarize(route.legs.flatMap((l) => l.steps)),
        pts,
    };
    if (done % 20 === 0) {
        writeFileSync(OUT, JSON.stringify(existing));
        console.log(`${done}/${pairs.length}`);
    }
    await sleep(1100);
}
writeFileSync(OUT, JSON.stringify(existing));
console.log(`done ${Object.keys(existing).length}/${pairs.length}`);
