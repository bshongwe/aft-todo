import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";

const password = randomBytes(32).toString("hex");

test("users cannot access another user’s lists or tasks", async ({ playwright, baseURL }) => {
  const origin = baseURL || "http://localhost:3000";
  const alice = await playwright.request.newContext({
    baseURL: origin, extraHTTPHeaders: { origin },
  });
  const bob = await playwright.request.newContext({
    baseURL: origin, extraHTTPHeaders: { origin },
  });
  const register = async (context: typeof alice, name: string) => {
    const email = `aft-e2e-${name}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`;
    const response = await context.post("/api/auth/sign-up/email", {
      data: { name, email, password },
    });
    expect(response.status()).toBe(200);
  };

  try {
    await register(alice, "alice");
    await register(bob, "bob");
    const createdList = await alice.post("/api/lists", {
      data: { name: "Alice private list" },
    });
    expect(createdList.status()).toBe(201);
    const { list } = await createdList.json();
    const createdTask = await alice.post(`/api/lists/${list.id}/items`, {
      data: { text: "Alice private task" },
    });
    expect(createdTask.status()).toBe(201);
    const { item } = await createdTask.json();

    const aliceLists = await alice.get("/api/lists");
    expect((await aliceLists.json()).lists[0].outstanding_count).toBe(1);
    const bobLists = await bob.get("/api/lists");
    expect(JSON.stringify(await bobLists.json())).not.toContain(list.id);

    expect((await bob.get(`/api/lists/${list.id}/items`)).status()).toBe(404);
    expect((await bob.post(`/api/lists/${list.id}/items`, {
      data: { text: "Injected task" },
    })).status()).toBe(404);
    expect((await bob.patch(`/api/lists/${list.id}`, {
      data: { name: "Taken over" },
    })).status()).toBe(404);
    expect((await bob.delete(`/api/lists/${list.id}`)).status()).toBe(404);
    const taskPath = `/api/lists/${list.id}/items/${item.id}`;
    expect((await bob.patch(taskPath, { data: { is_completed: true } })).status()).toBe(404);
    expect((await bob.delete(taskPath)).status()).toBe(404);

    expect((await alice.patch(`/api/lists/${list.id}`, {
      data: { name: "Alice renamed list" },
    })).status()).toBe(200);
    expect((await alice.patch(taskPath, {
      data: { text: "Updated private task" },
    })).status()).toBe(200);
    expect((await alice.patch(taskPath, {
      data: { is_completed: true },
    })).status()).toBe(200);
    const completed = await alice.get("/api/lists");
    expect((await completed.json()).lists[0].outstanding_count).toBe(0);
    expect((await alice.patch(taskPath, {
      data: { is_completed: false },
    })).status()).toBe(200);
    expect((await alice.delete(taskPath)).status()).toBe(200);
    expect((await alice.delete(`/api/lists/${list.id}`)).status()).toBe(200);
  } finally {
    await alice.dispose();
    await bob.dispose();
  }
});
