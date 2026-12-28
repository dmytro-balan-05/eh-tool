import { NextResponse } from "next/server";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/server/db";
import { mondayOf, countLateDeliveries } from "@/features/late/late.service";
import { countLatePickups } from "@/features/late/pickup.service";

export async function GET() {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const weekStart = mondayOf(new Date());

    const [requests, lateDeliveries, latePickups] = await Promise.all([
        prisma.request.count({ where: { userId, status: { not: "RESOLVED" } } }),
        countLateDeliveries(userId, weekStart),
        countLatePickups(userId, weekStart),
    ]);

    return NextResponse.json({ requests, lateDeliveries, latePickups });
}

export const dynamic = "force-dynamic";
