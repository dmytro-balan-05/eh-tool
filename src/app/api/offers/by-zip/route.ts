import { NextRequest, NextResponse } from "next/server";
import zipcodes from "zipcodes";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/server/db";
import { extractZip } from "@/features/offer/lib/zipSuggest";

function stateOf(place: string | null): string | null {
    const zip = extractZip(place);
    return zip ? zipcodes.lookup(zip)?.state ?? null : null;
}

export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const params = req.nextUrl.searchParams;
    const fromState = zipcodes.lookup(params.get("from") ?? "")?.state;
    const toState = zipcodes.lookup(params.get("to") ?? "")?.state ?? null;
    if (!fromState) return NextResponse.json({ route: [], pickup: [] });

    const offers = await prisma.offer.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        select: {
            vin: true, make: true, model: true, year: true, price: true,
            pickupPlace: true, deliveryPlace: true, createdAt: true,
            recipients: { select: { companyName: true, phone: true } },
        },
    });

    const route = [];
    const pickup = [];
    for (const o of offers) {
        if (stateOf(o.pickupPlace) !== fromState) continue;
        if (toState && stateOf(o.deliveryPlace) === toState) {
            if (route.length < 20) route.push(o);
        } else if (pickup.length < 20) {
            pickup.push(o);
        }
        if (route.length >= 20 && pickup.length >= 20) break;
    }
    return NextResponse.json({ route, pickup });
}

export const dynamic = "force-dynamic";
