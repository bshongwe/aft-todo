export type TaskList = {
  id: string;
  name: string;
  outstanding_count: number;
};

export type TaskItem = {
  id: string;
  list_id: string;
  text: string;
  is_completed: boolean;
};
