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
  const database = getMongoClient().db(getDatabaseName());
  const result = await database.collection("lists").deleteOne(
    ownedListFilter(userId, listId),
  );

  if (result.deletedCount !== 1) {
    return NextResponse.json({ error: "List not found." }, { status: 404 });
  }

  await database.collection("items").deleteMany(
    ownedItemFilter(userId, listId),
  );
  return NextResponse.json({ success: true });
}
