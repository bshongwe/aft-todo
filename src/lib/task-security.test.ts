import { describe, expect, it } from "vitest";
import { ownedItemFilter, ownedListFilter } from "@/lib/task-queries";
import {
  clearCompletedInputSchema,
  itemInputSchema,
  itemUpdateSchema,
  listInputSchema,
} from "@/lib/task-validation";

describe("ownership query filters", () => {
  it("scopes list operations to the authenticated owner", () => {
    expect(ownedListFilter("alice")).toEqual({ user_id: "alice" });
    expect(ownedListFilter("alice", "list-1")).toEqual({
      user_id: "alice",
      id: "list-1",
    });
    expect(ownedListFilter("alice", "list-1")).not.toEqual(
      ownedListFilter("bob", "list-1"),
    );
  });

  it("scopes task operations to owner, list, and task", () => {
    expect(ownedItemFilter("alice", "list-1", "item-1")).toEqual({
      user_id: "alice",
      list_id: "list-1",
      id: "item-1",
    });
    expect(ownedItemFilter("alice", "list-1")).not.toEqual(
      ownedItemFilter("bob", "list-1"),
    );
    expect(ownedItemFilter("alice", "list-1", "item-1")).not.toEqual(
      ownedItemFilter("alice", "list-2", "item-1"),
    );
  });
});

describe("task input validation", () => {
  it("trims valid names", () => {
    expect(listInputSchema.parse({ name: "  Personal  " }).name)
      .toBe("Personal");
    expect(itemInputSchema.parse({ text: "  Call supplier  " }).text)
      .toBe("Call supplier");
  });

  it("rejects empty and overlong names", () => {
    expect(listInputSchema.safeParse({ name: " " }).success).toBe(false);
    expect(listInputSchema.safeParse({ name: "x".repeat(81) }).success)
      .toBe(false);
    expect(itemInputSchema.safeParse({ text: " " }).success).toBe(false);
    expect(itemInputSchema.safeParse({ text: "x".repeat(281) }).success)
      .toBe(false);
  });

  it("validates a unique, bounded set of completed task IDs", () => {
    expect(clearCompletedInputSchema.safeParse({ itemIds: ["one", "two"] }).success)
      .toBe(true);
    expect(clearCompletedInputSchema.safeParse({ itemIds: [] }).success)
      .toBe(false);
    expect(clearCompletedInputSchema.safeParse({ itemIds: ["one", "one"] }).success)
      .toBe(false);
  });

  it("accepts only meaningful task updates", () => {
    expect(itemUpdateSchema.safeParse({}).success).toBe(false);
    expect(itemUpdateSchema.safeParse({ is_completed: true }).success)
      .toBe(true);
    expect(itemUpdateSchema.safeParse({ user_id: "bob" }).success)
      .toBe(false);
  });
});
