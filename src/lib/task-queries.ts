export function ownedListFilter(userId: string, listId?: string) {
  return listId === undefined
    ? { user_id: userId }
    : { user_id: userId, id: listId };
}

export function ownedItemFilter(
  userId: string,
  listId?: string,
  itemId?: string,
) {
  return {
    user_id: userId,
    ...(listId === undefined ? {} : { list_id: listId }),
    ...(itemId === undefined ? {} : { id: itemId }),
  };
}
