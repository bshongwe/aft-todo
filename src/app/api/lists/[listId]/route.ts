import { NextResponse } from "next/server";
import { getDatabaseName, getMongoClient } from "@/lib/mongodb";
import { getAuthenticatedUserId } from "@/lib/task-auth";
import { listInputSchema } from "@/lib/task-validation";
import { ownedItemFilter, ownedListFilter } from "@/lib/task-queries";

type RouteContext = { params: Promise<{ listId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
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

  const { listId } = await context.params;
  const result = await getMongoClient().db(getDatabaseName())
    .collection("lists").findOneAndUpdate(
      ownedListFilter(userId, listId),
      { $set: { name: parsed.data.name, updated_at: new Date() } },
      { returnDocument: "after", projection: { _id: 0 } },
    );

  if (!result) {
    return NextResponse.json({ error: "List not found." }, { status: 404 });
  }
  return NextResponse.json({ list: result });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const { listId } = await context.params;
  const client = getMongoClient();
  const database = client.db(getDatabaseName());
  const session = client.startSession();
  let deleted = false;

  try {
    await session.withTransaction(async () => {
      deleted = false;
      const result = await database.collection("lists").deleteOne(
        ownedListFilter(userId, listId),
        { session },
      );

      if (result.deletedCount !== 1) return;

      await database.collection("items").deleteMany(
        ownedItemFilter(userId, listId),
        { session },
      );
      deleted = true;
    });
  } finally {
    await session.endSession();
  }

  if (!deleted) {
    return NextResponse.json({ error: "List not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
