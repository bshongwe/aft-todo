import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDatabaseName, getMongoClient } from "@/lib/mongodb";
import { getAuthenticatedUserId } from "@/lib/task-auth";
import { listInputSchema } from "@/lib/task-validation";
import { ownedListFilter } from "@/lib/task-queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const database = getMongoClient().db(getDatabaseName());
  const lists = await database.collection("lists").aggregate([
    { $match: ownedListFilter(userId) },
    {
      $lookup: {
        from: "items",
        let: { listId: "$id" },
        pipeline: [{
          $match: {
            $expr: {
              $and: [
                { $eq: ["$list_id", "$$listId"] },
                { $eq: ["$user_id", userId] },
                { $eq: ["$is_completed", false] },
              ],
            },
          },
        }, { $count: "total" }],
        as: "outstanding",
      },
    },
    {
      $addFields: {
        outstanding_count: {
          $ifNull: [{ $arrayElemAt: ["$outstanding.total", 0] }, 0],
        },
      },
    },
    { $project: { outstanding: 0, _id: 0 } },
    { $sort: { created_at: 1 } },
  ]).toArray();

  return NextResponse.json({ lists });
}

export async function POST(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = listInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "List name must be between 1 and 80 characters." },
      { status: 400 },
    );
  }

  const now = new Date();
  const list = {
    id: randomUUID(),
    user_id: userId,
    name: parsed.data.name,
    created_at: now,
    updated_at: now,
  };

  await getMongoClient().db(getDatabaseName())
    .collection("lists").insertOne(list);
  return NextResponse.json({ list }, { status: 201 });
}
