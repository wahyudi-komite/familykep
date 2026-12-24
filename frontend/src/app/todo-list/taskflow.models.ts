export type TaskStatus = 'active' | 'progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskCategory =
  | 'personal'
  | 'work'
  | 'spadm'
  | 'study'
  | 'health'
  | 'finance'
  | 'other';
export type FilterTab = 'all' | 'incomplete' | 'active' | 'progress' | 'completed';
export type ToastType = 'success' | 'error' | 'info';
export type ThemeMode = 'dark' | 'light';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  title: string;
  completed: boolean;
}

export interface ParsedNotes {
  isJson: boolean;
  isDaily: boolean;
  subtasks: Subtask[];
  text: string;
  completedAt: string | null;
}

export interface StoredTodoRow {
  id: string;
  username: string;
  title: string;
  completed: boolean;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  due_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface UserSummary {
  username: string;
  total: number;
  active: number;
  completed: number;
}

export interface TaskView {
  task: Task;
  parsed: ParsedNotes;
  isOverdue: boolean;
  dueDateLabel: string;
  completedLabel: string | null;
  subtasksDone: number;
}

export const TASKFLOW_STORAGE_KEY = 'taskflow_todos_v1';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function normalizeStatus(status: unknown, completed: unknown): TaskStatus {
  if (status === 'active' || status === 'progress' || status === 'completed') {
    return status;
  }
  return completed ? 'completed' : 'active';
}

export function normalizePriority(value: unknown): TaskPriority {
  if (value === 'low' || value === 'medium' || value === 'high') {
    return value;
  }
  return 'medium';
}

export function normalizeCategory(value: unknown): TaskCategory {
  if (
    value === 'personal' ||
    value === 'work' ||
    value === 'spadm' ||
    value === 'study' ||
    value === 'health' ||
    value === 'finance' ||
    value === 'other'
  ) {
    return value;
  }
  return 'other';
}

export function createId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fall through to the timestamp-based id
  }
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function parseNotes(raw: string | null | undefined): ParsedNotes {
  const notesStr = raw ?? '';
  let isDaily = false;
  let subtasks: Subtask[] = [];
  let text = notesStr;
  let isJson = false;
  let completedAt: string | null = null;

  if (notesStr && notesStr.startsWith('{')) {
    try {
      const parsed = JSON.parse(notesStr) as {
        type?: string;
        isDaily?: boolean;
        items?: Subtask[];
        subtasks?: Subtask[];
        text?: string;
        completedAt?: string | null;
      };
      if (parsed.type === 'subtasks' || parsed.type === 'meta') {
        isJson = true;
        isDaily = !!parsed.isDaily;
        const rawSubtasks = parsed.items ?? parsed.subtasks ?? [];
        subtasks = Array.isArray(rawSubtasks)
          ? rawSubtasks
              .filter(
                (item): item is Subtask =>
                  typeof item === 'object' && item !== null,
              )
              .map((item) => ({
                title: String(item.title ?? ''),
                completed: !!item.completed,
              }))
          : [];
        text = typeof parsed.text === 'string' ? parsed.text : '';
        completedAt =
          typeof parsed.completedAt === 'string' ? parsed.completedAt : null;
      }
    } catch {
      // plain-text notes that happen to start with "{"
    }
  }

  return { isJson, isDaily, subtasks, text, completedAt };
}

export function buildNotes(
  isDaily: boolean,
  subtasks: Subtask[],
  text: string,
  completedAt: string | null = null,
): string {
  if (isDaily || subtasks.length > 0 || completedAt) {
    return JSON.stringify({
      type: 'meta',
      isDaily,
      subtasks,
      text,
      completedAt,
    });
  }
  return text;
}

export function localDateKey(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey(now: Date = new Date()): string {
  return localDateKey(now);
}

export function parseDateValue(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(value);
}

export function formatDate(value: string): string {
  const d = parseDateValue(value);
  if (Number.isNaN(d.getTime())) {
    return value;
  }
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTime(value: string): string {
  const d = parseDateValue(value);
  if (Number.isNaN(d.getTime())) {
    return '';
  }
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatCompletedAt(value: string): string {
  const time = formatTime(value);
  return time ? `${formatDate(value)} ${time}` : formatDate(value);
}

export function isDueDateOverdue(
  dueDate: string | null,
  status: TaskStatus,
  today: string,
): boolean {
  return !!dueDate && status !== 'completed' && dueDate < today;
}

export function taskToRow(task: Task, username: string): StoredTodoRow {
  return {
    id: task.id,
    username,
    title: task.title,
    completed: task.status === 'completed',
    status: task.status,
    priority: task.priority,
    category: task.category,
    due_date: task.dueDate,
    notes: task.notes,
    created_at: task.createdAt,
    updated_at: task.updatedAt,
  };
}

export function rowToTask(row: StoredTodoRow): Task {
  return {
    id: row.id,
    title: row.title,
    status: normalizeStatus(row.status, row.completed),
    priority: normalizePriority(row.priority),
    category: normalizeCategory(row.category),
    dueDate: row.due_date,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function sanitizeStoredRows(raw: unknown): StoredTodoRow[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const fallback = new Date().toISOString();
  const rows: StoredTodoRow[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const x = item as Record<string, unknown>;
    const username = typeof x['username'] === 'string' ? x['username'] : '';
    if (!username) {
      continue;
    }
    const rawId = x['id'];
    const id =
      typeof rawId === 'string' || typeof rawId === 'number'
        ? String(rawId)
        : createId();
    const createdAt =
      typeof x['created_at'] === 'string' && x['created_at']
        ? x['created_at']
        : fallback;
    rows.push({
      id,
      username,
      title: typeof x['title'] === 'string' ? x['title'] : '',
      completed: x['completed'] === true,
      status: normalizeStatus(x['status'], x['completed']),
      priority: normalizePriority(x['priority']),
      category: normalizeCategory(x['category']),
      due_date:
        typeof x['due_date'] === 'string' && x['due_date']
          ? x['due_date']
          : null,
      notes: typeof x['notes'] === 'string' ? x['notes'] : '',
      created_at: createdAt,
      updated_at:
        typeof x['updated_at'] === 'string' && x['updated_at']
          ? x['updated_at']
          : createdAt,
    });
  }
  return rows;
}

export function readStoredRows(): StoredTodoRow[] {
  try {
    if (typeof localStorage === 'undefined') {
      return [];
    }
    const raw = localStorage.getItem(TASKFLOW_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    return sanitizeStoredRows(JSON.parse(raw) as unknown);
  } catch {
    return [];
  }
}
