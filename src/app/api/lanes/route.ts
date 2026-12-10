import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/features/auth/auth";
import { suggestLocalPairs, suggestPairs } from "@/features/offer/pairs.service";

const EMPTY = { close: [], far: [], road: false };

export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const from = req.nextUrl.searchParams.get("from") ?? "";
    const to = req.nextUrl.searchParams.get("to") ?? "";
    if (!/^\d{5}$/.test(from) || !/^\d{5}$/.test(to)) return NextResponse.json(EMPTY);
    const local = req.nextUrl.searchParams.get("local") === "1";
    return NextResponse.json((await (local ? suggestLocalPairs(from, to) : suggestPairs(from, to))) ?? EMPTY);
}

export const dynamic = "force-dynamic";
