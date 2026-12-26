import { NextResponse } from "next/server";
import { getDatabaseName, getMongoClient } from "@/lib/mongodb";
import { getAuthenticatedUserId } from "@/lib/task-auth";
import { itemUpdateSchema } from "@/lib/task-validation";
import { ownedItemFilter } from "@/lib/task-queries";

type RouteContext = {
  params: Promise<{ listId: string; itemId: string }>;
};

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

  const parsed = itemUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task update." }, { status: 400 });
  }

  const { listId, itemId } = await context.params;
  const update: Record<string, unknown> = { updated_at: new Date() };
  if (parsed.data.text !== undefined) update.text = parsed.data.text;
  if (parsed.data.is_completed !== undefined) {
    update.is_completed = parsed.data.is_completed;
  }

  const result = await getMongoClient().db(getDatabaseName())
    .collection("items").findOneAndUpdate(
      ownedItemFilter(userId, listId, itemId),
      { $set: update },
      { returnDocument: "after", projection: { _id: 0 } },
    );

  if (!result) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }
  return NextResponse.json({ item: result });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const { listId, itemId } = await context.params;
  const result = await getMongoClient().db(getDatabaseName())
    .collection("items").deleteOne(
      ownedItemFilter(userId, listId, itemId),
    );

  if (result.deletedCount !== 1) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
