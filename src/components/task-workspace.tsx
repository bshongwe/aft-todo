"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { TaskItem, TaskList } from "@/lib/task-types";

type ApiError = { error?: string };
type TaskFilter = "all" | "outstanding" | "completed";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  const data = await response.json().catch(() => ({})) as T & ApiError;
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong. Try again.");
  }
  return data;
}

export function TaskWorkspace() {
  const [lists, setLists] = useState<TaskList[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const itemRequestSeq = useRef(0);
  const [items, setItems] = useState<TaskItem[]>([]);
  const [itemsForListId, setItemsForListId] = useState<string | null>(null);
  const [newListName, setNewListName] = useState("");
  const [renameName, setRenameName] = useState("");
  const [newTaskText, setNewTaskText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("all");

  const activeList = lists.find((list) => list.id === activeId) ?? null;
  const currentItems = itemsForListId === activeId ? items : [];
  const completed = currentItems.filter((item) => item.is_completed).length;
  const outstanding = currentItems.length - completed;
  const visibleItems = currentItems.filter((item) => {
    if (taskFilter === "outstanding") return !item.is_completed;
    if (taskFilter === "completed") return item.is_completed;
    return true;
  });

  async function refreshLists(preferredId?: string | null) {
    const data = await api<{ lists: TaskList[] }>("/api/lists");
    setLists(data.lists);
    const desired = preferredId === undefined
      ? activeIdRef.current
      : preferredId;
    const nextId = desired && data.lists.some((list) => list.id === desired)
      ? desired
      : data.lists[0]?.id ?? null;
    if (activeIdRef.current !== nextId) {
      itemRequestSeq.current += 1;
      setItems([]);
      setItemsForListId(null);
      setTaskFilter("all");
    }
    activeIdRef.current = nextId;
    setActiveId(nextId);
  }

  async function refreshItems(listId: string) {
    if (activeIdRef.current !== listId) return;
    const requestId = ++itemRequestSeq.current;
    const data = await api<{ items: TaskItem[] }>(
      `/api/lists/${encodeURIComponent(listId)}/items`,
    );
    if (requestId === itemRequestSeq.current
      && activeIdRef.current === listId) {
      setItems(data.items);
      setItemsForListId(listId);
    }
  }

  function selectList(listId: string) {
    itemRequestSeq.current += 1;
    activeIdRef.current = listId;
    setActiveId(listId);
    setItems([]);
    setItemsForListId(null);
    setRenameName("");
    setTaskFilter("all");
  }

  useEffect(() => {
    let cancelled = false;
    api<{ lists: TaskList[] }>("/api/lists")
      .then(({ lists: initial }) => {
        if (!cancelled) {
          setLists(initial);
          const firstId = initial[0]?.id ?? null;
          activeIdRef.current = firstId;
          setActiveId(firstId);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Unable to load lists.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const requestId = ++itemRequestSeq.current;
    if (!activeId) {
      return () => { cancelled = true; };
    }
    api<{ items: TaskItem[] }>(
      `/api/lists/${encodeURIComponent(activeId)}/items`,
    ).then(({ items: current }) => {
      if (!cancelled && requestId === itemRequestSeq.current) {
        setItems(current);
        setItemsForListId(activeId);
      }
    }).catch((cause: unknown) => {
      if (!cancelled && requestId === itemRequestSeq.current) {
        setError(cause instanceof Error ? cause.message : "Unable to load tasks.");
      }
    });
    return () => { cancelled = true; };
  }, [activeId]);

  async function createList(event: FormEvent) {
    event.preventDefault();
    if (!newListName.trim()) return;
    setSaving(true);
    setError("");
    try {
      const data = await api<{ list: TaskList }>("/api/lists", {
        method: "POST",
        body: JSON.stringify({ name: newListName }),
      });
      setNewListName("");
      await refreshLists(data.list.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create list.");
    } finally {
      setSaving(false);
    }
  }

  async function renameList(event: FormEvent) {
    event.preventDefault();
    if (!activeList || !renameName.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api(`/api/lists/${encodeURIComponent(activeList.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ name: renameName }),
      });
      setRenameName("");
      await refreshLists();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to rename list.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteList() {
    if (!activeList || !window.confirm(`Delete "${activeList.name}" and its tasks?`)) return;
    const deletedListId = activeList.id;
    setSaving(true);
    setError("");
    try {
      await api(`/api/lists/${encodeURIComponent(activeList.id)}`, {
        method: "DELETE",
      });
      setRenameName("");
      const deletedListIsActive = activeIdRef.current === deletedListId;
      if (deletedListIsActive) setItems([]);
      await refreshLists(deletedListIsActive ? null : undefined);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to delete list.");
    } finally {
      setSaving(false);
    }
  }

  async function createTask(event: FormEvent) {
    event.preventDefault();
    if (!activeId || !newTaskText.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api(`/api/lists/${encodeURIComponent(activeId)}/items`, {
        method: "POST",
        body: JSON.stringify({ text: newTaskText }),
      });
      setNewTaskText("");
      await Promise.all([refreshItems(activeId), refreshLists()]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create task.");
    } finally {
      setSaving(false);
    }
  }

  async function clearCompleted() {
    if (!activeId || itemsForListId !== activeId || completed === 0) return;
    const listId = activeId;
    const confirmedIds = currentItems
      .filter((item) => item.is_completed)
      .map((item) => item.id);
    if (!window.confirm(`Clear all ${confirmedIds.length} completed tasks from this list?`)) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await api<{ deletedCount: number; deletedIds: string[] }>(
        `/api/lists/${encodeURIComponent(listId)}/items`,
        {
          method: "DELETE",
          body: JSON.stringify({ itemIds: confirmedIds }),
        },
      );
      if (activeIdRef.current === listId) {
        const deleted = new Set(result.deletedIds);
        setItems((current) => current.filter((item) => !deleted.has(item.id)));
        setTaskFilter("all");
      }
      const refreshResults = await Promise.allSettled([
        refreshItems(listId),
        refreshLists(),
      ]);
      if (activeIdRef.current === listId) {
        if (result.deletedCount === 0) {
          setError("No confirmed completed tasks were still eligible to clear.");
        } else if (refreshResults.some((entry) => entry.status === "rejected")) {
          setError("Completed tasks were cleared, but the latest data could not be refreshed. Reload to sync the workspace.");
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to clear completed tasks.");
    } finally {
      setSaving(false);
    }
  }

  async function updateTask(item: TaskItem, changes: Partial<TaskItem>) {
    setError("");
    try {
      await api(
        `/api/lists/${encodeURIComponent(item.list_id)}/items/${encodeURIComponent(item.id)}`,
        { method: "PATCH", body: JSON.stringify(changes) },
      );
      await Promise.all([refreshItems(item.list_id), refreshLists()]);
      setEditingId(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update task.");
    }
  }

  async function deleteTask(item: TaskItem) {
    setError("");
    try {
      await api(
        `/api/lists/${encodeURIComponent(item.list_id)}/items/${encodeURIComponent(item.id)}`,
        { method: "DELETE" },
      );
      await Promise.all([refreshItems(item.list_id), refreshLists()]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to delete task.");
    }
  }

  if (loading) return <p className="workspace-loading">Loading your workspace…</p>;

  return (
    <section className="workspace">
      <aside className="lists-panel">
        <div className="panel-heading">
          <p className="eyebrow">YOUR LISTS</p><span>{lists.length}</span>
        </div>
        <nav className="list-navigation" aria-label="Task lists">
          {lists.map((list) => (
            <button
              className={list.id === activeId ? "list-choice active" : "list-choice"}
              key={list.id}
              onClick={() => selectList(list.id)}
              type="button"
            >
              <span>{list.name}</span><small>{list.outstanding_count}</small>
            </button>
          ))}
          {lists.length === 0 && <p className="muted-copy">Create your first list.</p>}
        </nav>
        <form className="list-create-form" onSubmit={createList}>
          <label htmlFor="new-list">Create a list</label>
          <input id="new-list" maxLength={80} value={newListName}
            onChange={(event) => setNewListName(event.target.value)}
            placeholder="e.g. Personal" />
          <button className="button button-small"
            disabled={saving || !newListName.trim()}>Add list</button>
        </form>
      </aside>

      <div className="tasks-panel">
        {error && <p className="form-error workspace-error" role="alert">{error}</p>}
        {activeList ? (
          <>
            <div className="tasks-heading">
              <div>
                <p className="eyebrow">YOUR WORKSPACE</p>
                <h2>{activeList.name}</h2>
                <p className="muted-copy">
                  {outstanding} outstanding · {completed} completed
                </p>
              </div>
              <div className="list-actions">
                <button className="button button-outline button-small"
                  onClick={() => setRenameName(activeList.name)} type="button">
                  Rename
                </button>
                <button className="button button-outline button-small danger-button"
                  disabled={saving} onClick={deleteList} type="button">
                  Delete
                </button>
              </div>
            </div>
            {renameName !== "" && (
              <form className="inline-edit-form" onSubmit={renameList}>
                <input aria-label="New list name" maxLength={80}
                  value={renameName}
                  onChange={(event) => setRenameName(event.target.value)} />
                <button className="button button-small" disabled={saving}>Save</button>
                <button className="button button-outline button-small"
                  onClick={() => setRenameName("")} type="button">Cancel</button>
              </form>
            )}
            <form className="task-create-form" onSubmit={createTask}>
              <input aria-label="New task" maxLength={280}
                value={newTaskText}
                onChange={(event) => setNewTaskText(event.target.value)}
                placeholder="What needs to get done?" />
              <button className="button" disabled={saving || !newTaskText.trim()}>
                Add task
              </button>
            </form>
            <div className="task-toolbar">
              <div className="task-filters" aria-label="Filter tasks">
                {(["all", "outstanding", "completed"] as const).map((filter) => (
                  <button
                    aria-pressed={taskFilter === filter}
                    className={taskFilter === filter ? "task-filter active" : "task-filter"}
                    key={filter}
                    onClick={() => setTaskFilter(filter)}
                    type="button"
                  >
                    {filter === "all" ? "All" : filter === "outstanding" ? "Outstanding" : "Completed"}
                  </button>
                ))}
              </div>
              <button
                className="text-link danger-text clear-completed"
                disabled={saving || itemsForListId !== activeId || completed === 0}
                onClick={() => void clearCompleted()}
                type="button"
              >
                Clear completed
              </button>
            </div>
            <ul className="task-list">
              {visibleItems.map((item) => (
                <li className={item.is_completed ? "task-row completed" : "task-row"}
                  key={item.id}>
                  <input aria-label={item.is_completed ? "Reopen task" : "Complete task"}
                    checked={item.is_completed}
                    onChange={(event) => void updateTask(item, {
                      is_completed: event.target.checked,
                    })} type="checkbox" />
                  {editingId === item.id ? (
                    <form className="task-edit-form" onSubmit={(event) => {
                      event.preventDefault();
                      void updateTask(item, { text: editingText });
                    }}>
                      <input aria-label="Edit task" maxLength={280}
                        value={editingText}
                        onChange={(event) => setEditingText(event.target.value)} />
                      <button className="text-link" type="submit">Save</button>
                      <button className="text-link" type="button"
                        onClick={() => setEditingId(null)}>Cancel</button>
                    </form>
                  ) : <span className="task-text">{item.text}</span>}
                  {editingId !== item.id && (
                    <div className="task-row-actions">
                      <button className="text-link" type="button" onClick={() => {
                        setEditingId(item.id);
                        setEditingText(item.text);
                      }}>Edit</button>
                      <button className="text-link danger-text" type="button"
                        onClick={() => void deleteTask(item)}>Delete</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {currentItems.length === 0 && (
              <div className="task-empty">
                <span className="empty-state-mark">✓</span>
                <h3>A clear start.</h3>
                <p>Add a task above and keep your next step in view.</p>
              </div>
            )}
            <div role="status">
              {currentItems.length > 0 && visibleItems.length === 0 && (
                <p className="muted-copy filter-empty">
                  No {taskFilter} tasks in this list.
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="task-empty">
            <span className="empty-state-mark">＋</span>
            <h2>Start with a list.</h2>
            <p>Create a list to collect the tasks you want to focus on.</p>
          </div>
        )}
      </div>
    </section>
  );
}
