import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDatabaseName, getMongoClient } from "@/lib/mongodb";
import { getAuthenticatedUserId } from "@/lib/task-auth";
import { itemInputSchema } from "@/lib/task-validation";
import { ownedItemFilter, ownedListFilter } from "@/lib/task-queries";

type RouteContext = { params: Promise<{ listId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const { listId } = await context.params;
  const database = getMongoClient().db(getDatabaseName());
  const list = await database.collection("lists").findOne(
    ownedListFilter(userId, listId),
  );
  if (!list) {
    return NextResponse.json({ error: "List not found." }, { status: 404 });
  }

  const items = await database.collection("items").find(
    ownedItemFilter(userId, listId),
    { projection: { _id: 0 } },
  ).sort({ created_at: 1 }).toArray();

  return NextResponse.json({ items });
}

export async function POST(request: Request, context: RouteContext) {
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

  const parsed = itemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Task text must be between 1 and 280 characters." },
      { status: 400 },
    );
  }

  const { listId } = await context.params;
  const database = getMongoClient().db(getDatabaseName());
  const list = await database.collection("lists").findOne(
    ownedListFilter(userId, listId),
  );
  if (!list) {
    return NextResponse.json({ error: "List not found." }, { status: 404 });
  }

  const now = new Date();
  const item = {
    id: randomUUID(),
    list_id: listId,
    user_id: userId,
    text: parsed.data.text,
    is_completed: false,
    created_at: now,
    updated_at: now,
  };

  await database.collection("items").insertOne(item);
  return NextResponse.json({ item }, { status: 201 });
}
