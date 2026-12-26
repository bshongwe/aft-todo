import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDatabaseName, getMongoClient } from "@/lib/mongodb";
import { getAuthenticatedUserId } from "@/lib/task-auth";
import { clearCompletedInputSchema, itemInputSchema } from "@/lib/task-validation";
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
  const client = getMongoClient();
  const database = client.db(getDatabaseName());
  const session = client.startSession();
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
  let listExists = false;

  try {
    await session.withTransaction(async () => {
      listExists = false;
      // This write serializes task creation with deletion of the parent list.
      const list = await database.collection("lists").findOneAndUpdate(
        ownedListFilter(userId, listId),
        { $set: { updated_at: now } },
        { returnDocument: "after", session },
      );
      if (!list) return;

      listExists = true;
      await database.collection("items").insertOne(item, { session });
    });
  } finally {
    await session.endSession();
  }

  if (!listExists) {
    return NextResponse.json({ error: "List not found." }, { status: 404 });
  }
  return NextResponse.json({ item }, { status: 201 });
}


export async function DELETE(request: Request, context: RouteContext) {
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

  const parsed = clearCompletedInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a valid set of task IDs to clear." },
      { status: 400 },
    );
  }

  const { listId } = await context.params;
  const client = getMongoClient();
  const database = client.db(getDatabaseName());
  const session = client.startSession();
  let listExists = false;
  let deletedIds: string[] = [];

  try {
    await session.withTransaction(async () => {
      listExists = false;
      deletedIds = [];
      // Serialize bulk deletion with task creation and parent-list deletion.
      const list = await database.collection("lists").findOneAndUpdate(
        ownedListFilter(userId, listId),
        { $set: { updated_at: new Date() } },
        { returnDocument: "after", session },
      );
      if (!list) return;

      listExists = true;
      const requestedItems = await database.collection("items").find(
        {
          ...ownedItemFilter(userId, listId),
          id: { $in: parsed.data.itemIds },
          is_completed: true,
        },
        { projection: { id: 1, _id: 0 }, session },
      ).toArray();
      deletedIds = requestedItems.map((item) => String(item.id));
      if (deletedIds.length > 0) {
        await database.collection("items").deleteMany(
          {
            ...ownedItemFilter(userId, listId),
            id: { $in: deletedIds },
            is_completed: true,
          },
          { session },
        );
      }
    });
  } finally {
    await session.endSession();
  }

  if (!listExists) {
    return NextResponse.json({ error: "List not found." }, { status: 404 });
  }
  return NextResponse.json({ deletedCount: deletedIds.length, deletedIds });
}
