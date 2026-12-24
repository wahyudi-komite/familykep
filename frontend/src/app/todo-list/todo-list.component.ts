import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import {
  FilterTab,
  ParsedNotes,
  StoredTodoRow,
  Subtask,
  TASKFLOW_STORAGE_KEY,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  TaskView,
  ThemeMode,
  ToastType,
  UserSummary,
  buildNotes,
  createId,
  formatCompletedAt,
  formatDate,
  isDueDateOverdue,
  localDateKey,
  normalizeCategory,
  normalizePriority,
  normalizeStatus,
  parseDateValue,
  parseNotes,
  readStoredRows,
  rowToTask,
  taskToRow,
  todayKey,
} from './taskflow.models';

interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
  removing: boolean;
}

interface DropIndicator {
  id: string;
  position: 'before' | 'after';
}

function storageGet(key: string): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): boolean {
  try {
    if (typeof localStorage === 'undefined') {
      return false;
    }
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function storageRemove(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch {
    // storage is unavailable; nothing to clear
  }
}

@Component({
  selector: 'app-todo-list',
  templateUrl: './todo-list.component.html',
  styleUrl: './todo-list.component.scss',
})
export class TodoListComponent implements OnInit, OnDestroy {
  private readonly taskInputEl =
    viewChild<ElementRef<HTMLInputElement>>('taskInput');

  readonly theme = signal<ThemeMode>('dark');
  readonly loginName = signal('');
  readonly username = signal('');
  readonly isLoggedIn = computed(() => this.username().length > 0);

  readonly tasks = signal<Task[]>([]);
  readonly currentFilter = signal<FilterTab>('incomplete');
  readonly searchQuery = signal('');
  readonly filterDate = signal('');

  readonly filterTabs: readonly { value: FilterTab; label: string }[] = [
    { value: 'all', label: 'Semua' },
    { value: 'incomplete', label: 'Belum Selesai' },
    { value: 'active', label: 'Aktif' },
    { value: 'progress', label: 'Proses' },
    { value: 'completed', label: 'Selesai' },
  ];

  // Add-task form
  readonly newTitle = signal('');
  readonly newPriority = signal<TaskPriority>('medium');
  readonly newCategory = signal<TaskCategory>('personal');
  readonly taskDate = signal(todayKey());
  readonly addHasSubtasks = signal(false);
  readonly addHasDaily = signal(false);
  readonly addSubtasks = signal<Subtask[]>([{ title: '', completed: false }]);

  // Edit modal
  readonly editModalOpen = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly editTitle = signal('');
  readonly editStatus = signal<TaskStatus>('active');
  readonly editPriority = signal<TaskPriority>('medium');
  readonly editCategory = signal<TaskCategory>('personal');
  readonly editDueDate = signal('');
  readonly editHasDaily = signal(false);
  readonly editHasSubtasks = signal(false);
  readonly editNotes = signal('');
  readonly editSubtasks = signal<Subtask[]>([{ title: '', completed: false }]);

  // Users modal
  readonly usersModalOpen = signal(false);
  readonly usersList = signal<UserSummary[]>([]);

  // Toast
  readonly toasts = signal<ToastMessage[]>([]);
  private toastSeq = 0;

  // Task removal animation
  readonly removingIds = signal<ReadonlySet<string>>(new Set());

  // Drag & drop reordering
  readonly draggedId = signal<string | null>(null);
  readonly dropIndicator = signal<DropIndicator | null>(null);
  private dragArmed = false;

  private previousTitle = '';
  private destroyed = false;
  private readonly pendingTimers = new Set<ReturnType<typeof setTimeout>>();

  readonly stats = computed(() => {
    const tasks = this.tasks();
    return {
      total: tasks.length,
      active: tasks.filter((task) => task.status === 'active').length,
      progress: tasks.filter((task) => task.status === 'progress').length,
      completed: tasks.filter((task) => task.status === 'completed').length,
    };
  });

  readonly hasCompleted = computed(() => this.stats().completed > 0);

  readonly filteredTasks = computed<Task[]>(() => {
    const filter = this.currentFilter();
    const query = this.searchQuery();
    const filterDate = this.filterDate();

    return this.tasks().filter((task) => {
      const matchFilter =
        filter === 'all' ||
        (filter === 'incomplete' &&
          (task.status === 'active' || task.status === 'progress')) ||
        task.status === filter;

      const matchSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (!!task.notes && task.notes.toLowerCase().includes(query));

      let matchDate = true;
      if (filterDate) {
        if (task.status === 'completed') {
          const parsed = parseNotes(task.notes);
          if (parsed.completedAt) {
            matchDate =
              localDateKey(parseDateValue(parsed.completedAt)) === filterDate;
          } else {
            const fallbackDate = (task.updatedAt || task.dueDate || '').split(
              'T',
            )[0];
            matchDate = fallbackDate === filterDate;
          }
        } else {
          matchDate = false;
        }
      }

      return matchFilter && matchSearch && matchDate;
    });
  });

  readonly taskViews = computed<TaskView[]>(() => {
    const today = todayKey();
    return this.filteredTasks().map((task) => {
      const parsed: ParsedNotes = parseNotes(task.notes);
      return {
        task,
        parsed,
        isOverdue: isDueDateOverdue(task.dueDate, task.status, today),
        dueDateLabel: task.dueDate ? formatDate(task.dueDate) : '',
        completedLabel:
          task.status === 'completed' && parsed.completedAt
            ? formatCompletedAt(parsed.completedAt)
            : null,
        subtasksDone: parsed.subtasks.filter((subtask) => subtask.completed)
          .length,
      };
    });
  });

  ngOnInit(): void {
    this.previousTitle =
      typeof document === 'undefined' ? '' : document.title;
    if (typeof document !== 'undefined') {
      document.title = 'Taskflow — Smart Todo List';
    }

    if (storageGet('taskflow_theme') === 'light') {
      this.theme.set('light');
    }

    const savedUser = storageGet('taskflow_user');
    if (savedUser) {
      this.username.set(savedUser);
      this.refreshTasks();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    for (const timer of this.pendingTimers) {
      clearTimeout(timer);
    }
    this.pendingTimers.clear();
    if (typeof document !== 'undefined' && this.previousTitle) {
      document.title = this.previousTitle;
    }
  }

  private schedule(callback: () => void, delay: number): void {
    const handle = setTimeout(() => {
      this.pendingTimers.delete(handle);
      if (!this.destroyed) {
        callback();
      }
    }, delay);
    this.pendingTimers.add(handle);
  }

  // ===== STORAGE =====
  private refreshTasks(): void {
    const user = this.username();
    if (!user) {
      this.tasks.set([]);
      return;
    }

    const today = todayKey();
    const rows = readStoredRows();
    const updates = new Map<
      string,
      Pick<StoredTodoRow, 'status' | 'completed' | 'notes' | 'updated_at'>
    >();
    const mine: Task[] = [];

    for (const row of rows) {
      if (row.username !== user) {
        continue;
      }
      const parsed = parseNotes(row.notes);
      let status = normalizeStatus(row.status, row.completed);
      let notes = row.notes;

      // Daily tasks completed on a previous day roll over to active.
      if (parsed.isDaily && status === 'completed') {
        const updatedDate = localDateKey(
          parseDateValue(row.updated_at || row.created_at),
        );
        if (updatedDate < today) {
          status = 'active';
          const resetSubtasks = parsed.subtasks.map((subtask) => ({
            ...subtask,
            completed: false,
          }));
          notes = buildNotes(true, resetSubtasks, parsed.text, null);
          updates.set(row.id, {
            status: 'active',
            completed: false,
            notes,
            updated_at: new Date().toISOString(),
          });
        }
      }

      mine.push(
        rowToTask({
          ...row,
          status,
          notes,
          completed: status === 'completed',
        }),
      );
    }

    if (updates.size > 0) {
      const merged = rows.map((row) => {
        const update = updates.get(row.id);
        return update ? { ...row, ...update } : row;
      });
      storageSet(TASKFLOW_STORAGE_KEY, JSON.stringify(merged));
    }

    mine.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    this.tasks.set(mine);
  }

  private persistTasks(): void {
    const user = this.username();
    if (!user) {
      return;
    }
    const others = readStoredRows().filter((row) => row.username !== user);
    const mine = this.tasks().map((task) => taskToRow(task, user));
    const saved = storageSet(
      TASKFLOW_STORAGE_KEY,
      JSON.stringify([...others, ...mine]),
    );
    if (!saved) {
      this.showToast('Gagal menyimpan data', 'error');
    }
  }

  // ===== AUTH (simple username) =====
  onLoginSubmit(event: Event): void {
    event.preventDefault();
    this.login();
  }

  login(): void {
    const username = this.loginName().trim().toLowerCase();
    if (!username || username.length < 3) {
      this.showToast('Username minimal 3 karakter', 'error');
      return;
    }
    this.username.set(username);
    storageSet('taskflow_user', username);
    this.refreshTasks();
  }

  logout(): void {
    this.username.set('');
    this.tasks.set([]);
    this.loginName.set('');
    this.usersModalOpen.set(false);
    this.closeEditModal();
    storageRemove('taskflow_user');
  }

  // ===== THEME =====
  toggleTheme(): void {
    const next: ThemeMode = this.theme() === 'light' ? 'dark' : 'light';
    this.theme.set(next);
    storageSet('taskflow_theme', next);
  }

  // ===== ADD TASK =====
  onAddHasSubtasksChange(event: Event): void {
    this.addHasSubtasks.set((event.target as HTMLInputElement).checked);
  }

  addAddSubtaskRow(): void {
    this.addSubtasks.update((list) => [...list, { title: '', completed: false }]);
  }

  removeAddSubtask(index: number): void {
    this.addSubtasks.update((list) => list.filter((_, i) => i !== index));
  }

  updateAddSubtaskTitle(index: number, title: string): void {
    this.addSubtasks.update((list) =>
      list.map((subtask, i) => (i === index ? { ...subtask, title } : subtask)),
    );
  }

  addTask(event: Event): void {
    event.preventDefault();
    const title = this.newTitle().trim();
    if (!title) {
      return;
    }

    const subtasks: Subtask[] = this.addHasSubtasks()
      ? this.addSubtasks()
          .map((subtask) => ({
            title: subtask.title.trim(),
            completed: false,
          }))
          .filter((subtask) => subtask.title)
      : [];

    const notes = buildNotes(this.addHasDaily(), subtasks, '');
    const now = new Date().toISOString();
    const task: Task = {
      id: createId(),
      title,
      status: 'active',
      priority: this.newPriority(),
      category: this.newCategory(),
      dueDate: this.taskDate() || null,
      notes,
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.update((list) => [task, ...list]);
    this.persistTasks();

    // Reset the fields the original app resets after adding a task.
    this.newTitle.set('');
    this.taskDate.set(todayKey());
    this.addHasSubtasks.set(false);
    this.addHasDaily.set(false);
    this.addSubtasks.set([{ title: '', completed: false }]);

    this.showToast('Tugas berhasil ditambahkan!', 'success');
    this.taskInputEl()?.nativeElement.focus();
  }

  // ===== TASK ACTIONS =====
  cycleStatus(taskId: string): void {
    const task = this.tasks().find((item) => item.id === taskId);
    if (!task) {
      return;
    }

    const cycle: Record<TaskStatus, TaskStatus> = {
      active: 'progress',
      progress: 'completed',
      completed: 'active',
    };
    const newStatus = cycle[task.status];
    const parsed = parseNotes(task.notes);
    let newNotes = task.notes;

    if (newStatus === 'completed') {
      newNotes = buildNotes(
        parsed.isDaily,
        parsed.subtasks,
        parsed.text,
        new Date().toISOString(),
      );
    } else if (parsed.completedAt) {
      newNotes = buildNotes(parsed.isDaily, parsed.subtasks, parsed.text, null);
    }

    const now = new Date().toISOString();
    this.tasks.update((list) =>
      list.map((item) =>
        item.id === taskId
          ? { ...item, status: newStatus, notes: newNotes, updatedAt: now }
          : item,
      ),
    );
    this.persistTasks();
  }

  toggleSubtask(taskId: string, subtaskIndex: number): void {
    this.tasks.update((list) =>
      list.map((task) => {
        if (task.id !== taskId) {
          return task;
        }
        const parsed = parseNotes(task.notes);
        if (!parsed.subtasks[subtaskIndex]) {
          return task;
        }
        const subtasks = parsed.subtasks.map((subtask, index) =>
          index === subtaskIndex
            ? { ...subtask, completed: !subtask.completed }
            : subtask,
        );
        const notes = buildNotes(
          parsed.isDaily,
          subtasks,
          parsed.text,
          parsed.completedAt,
        );
        return { ...task, notes, updatedAt: new Date().toISOString() };
      }),
    );
    this.persistTasks();
  }

  deleteTask(taskId: string): void {
    if (this.removingIds().has(taskId)) {
      return;
    }
    this.removingIds.update((ids) => new Set(ids).add(taskId));

    this.schedule(() => {
      this.tasks.update((list) => list.filter((task) => task.id !== taskId));
      this.removingIds.update((ids) => {
        const next = new Set(ids);
        next.delete(taskId);
        return next;
      });
      this.persistTasks();
      this.showToast('Tugas dihapus', 'info');
    }, 300);
  }

  clearCompleted(): void {
    const count = this.tasks().filter(
      (task) => task.status === 'completed',
    ).length;
    if (count === 0) {
      return;
    }
    if (!confirm(`Hapus ${count} tugas yang sudah selesai?`)) {
      return;
    }
    this.tasks.update((list) =>
      list.filter((task) => task.status !== 'completed'),
    );
    this.persistTasks();
    this.showToast(`${count} tugas dihapus`, 'info');
  }

  // ===== EDIT MODAL =====
  openEdit(taskId: string): void {
    const task = this.tasks().find((item) => item.id === taskId);
    if (!task) {
      return;
    }
    const parsed = parseNotes(task.notes);
    const isSubtask = parsed.subtasks.length > 0;

    this.editingId.set(taskId);
    this.editTitle.set(task.title);
    this.editStatus.set(task.status);
    this.editPriority.set(task.priority);
    this.editCategory.set(task.category);
    this.editDueDate.set(task.dueDate ?? '');
    this.editHasDaily.set(parsed.isDaily);
    this.editHasSubtasks.set(isSubtask);
    this.editNotes.set(parsed.text || '');
    this.editSubtasks.set(
      isSubtask
        ? parsed.subtasks.map((subtask) => ({ ...subtask }))
        : [{ title: '', completed: false }],
    );
    this.editModalOpen.set(true);
  }

  closeEditModal(): void {
    this.editModalOpen.set(false);
    this.editingId.set(null);
  }

  onEditOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeEditModal();
    }
  }

  onEditHasSubtasksChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.editHasSubtasks.set(checked);
    if (checked && this.editSubtasks().length === 0) {
      this.editSubtasks.set([{ title: '', completed: false }]);
    }
  }

  addEditSubtaskRow(): void {
    this.editSubtasks.update((list) => [
      ...list,
      { title: '', completed: false },
    ]);
  }

  removeEditSubtask(index: number): void {
    this.editSubtasks.update((list) => list.filter((_, i) => i !== index));
  }

  updateEditSubtaskTitle(index: number, title: string): void {
    this.editSubtasks.update((list) =>
      list.map((subtask, i) => (i === index ? { ...subtask, title } : subtask)),
    );
  }

  updateEditSubtaskCompleted(index: number, completed: boolean): void {
    this.editSubtasks.update((list) =>
      list.map((subtask, i) =>
        i === index ? { ...subtask, completed } : subtask,
      ),
    );
  }

  saveEdit(event: Event): void {
    event.preventDefault();
    const taskId = this.editingId();
    if (!taskId) {
      return;
    }
    const task = this.tasks().find((item) => item.id === taskId);
    if (!task) {
      return;
    }
    const title = this.editTitle().trim();
    if (!title) {
      return;
    }

    const parsed = parseNotes(task.notes);
    const newStatus = this.editStatus();
    let completedAt = parsed.completedAt;
    if (newStatus === 'completed' && task.status !== 'completed') {
      completedAt = new Date().toISOString();
    } else if (newStatus !== 'completed') {
      completedAt = null;
    }

    let notesValue: string;
    if (this.editHasSubtasks()) {
      const items = this.editSubtasks()
        .map((subtask) => ({
          title: subtask.title.trim(),
          completed: subtask.completed,
        }))
        .filter((subtask) => subtask.title);
      notesValue = buildNotes(
        this.editHasDaily(),
        items,
        this.editNotes().trim(),
        completedAt,
      );
    } else {
      notesValue = buildNotes(
        this.editHasDaily(),
        [],
        this.editNotes().trim(),
        completedAt,
      );
    }

    const now = new Date().toISOString();
    this.tasks.update((list) =>
      list.map((item) =>
        item.id === taskId
          ? {
              ...item,
              title,
              status: newStatus,
              priority: this.editPriority(),
              category: this.editCategory(),
              dueDate: this.editDueDate() || null,
              notes: notesValue,
              updatedAt: now,
            }
          : item,
      ),
    );
    this.persistTasks();
    this.closeEditModal();
    this.showToast('Tugas berhasil diperbarui!', 'success');
  }

  // ===== FILTERS =====
  setFilter(filter: FilterTab): void {
    this.currentFilter.set(filter);
    if (filter !== 'completed' && filter !== 'all') {
      this.filterDate.set('');
    }
  }

  onFilterDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterDate.set(value);
    const filter = this.currentFilter();
    if (value && filter !== 'completed' && filter !== 'all') {
      this.currentFilter.set('completed');
    }
  }

  // ===== USERS MODAL =====
  openUsersModal(): void {
    const map = new Map<string, UserSummary>();
    for (const row of readStoredRows()) {
      let summary = map.get(row.username);
      if (!summary) {
        summary = {
          username: row.username,
          total: 0,
          active: 0,
          completed: 0,
        };
        map.set(row.username, summary);
      }
      summary.total++;
      if (row.status === 'completed' || row.completed) {
        summary.completed++;
      } else {
        summary.active++;
      }
    }
    this.usersList.set(
      [...map.values()].sort((a, b) => b.total - a.total),
    );
    this.usersModalOpen.set(true);
  }

  onUsersOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.usersModalOpen.set(false);
    }
  }

  // ===== EXPORT / IMPORT =====
  exportJSON(): void {
    const data = JSON.stringify(this.tasks(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `taskflow_${this.username()}_${todayKey()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    this.showToast('Data berhasil di-export!', 'success');
  }

  importJSON(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data: unknown = JSON.parse(String(reader.result));
        if (!Array.isArray(data)) {
          throw new Error('Format tidak valid');
        }
        if (!confirm(`Import ${data.length} tugas?`)) {
          return;
        }
        const now = new Date().toISOString();
        const imported = data.map((raw) => this.importedToTask(raw, now));
        this.tasks.update((list) =>
          [...imported, ...list].sort(
            (a, b) =>
              new Date(b.createdAt).getTime() -
              new Date(a.createdAt).getTime(),
          ),
        );
        this.persistTasks();
        this.showToast(
          `${imported.length} tugas berhasil di-import!`,
          'success',
        );
      } catch (err) {
        this.showToast(
          'Gagal import: ' +
            (err instanceof Error ? err.message : 'File tidak valid'),
          'error',
        );
      }
    };
    reader.onerror = () => {
      this.showToast('Gagal import: File tidak valid', 'error');
    };
    reader.readAsText(file);
    input.value = '';
  }

  private importedToTask(raw: unknown, now: string): Task {
    const record = (
      typeof raw === 'object' && raw !== null ? raw : {}
    ) as Record<string, unknown>;
    const pickString = (...keys: string[]): string => {
      for (const key of keys) {
        const value = record[key];
        if (typeof value === 'string' && value) {
          return value;
        }
      }
      return '';
    };

    return {
      id: createId(),
      title: pickString('title') || 'Tanpa judul',
      status: normalizeStatus(record['status'], record['completed']),
      priority: normalizePriority(record['priority']),
      category: normalizeCategory(record['category']),
      dueDate: pickString('dueDate', 'due_date') || null,
      notes: pickString('notes'),
      createdAt: pickString('createdAt', 'created_at') || now,
      updatedAt: now,
    };
  }

  // ===== DRAG & DROP =====
  armDrag(): void {
    this.dragArmed = true;
  }

  disarmDrag(): void {
    this.dragArmed = false;
  }

  onDragStart(event: DragEvent, task: Task): void {
    if (!this.dragArmed) {
      event.preventDefault();
      return;
    }
    this.dragArmed = false;
    this.draggedId.set(task.id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', task.id);
    }
  }

  onDragOver(event: DragEvent, task: Task): void {
    const draggedId = this.draggedId();
    if (!draggedId || draggedId === task.id) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const position: 'before' | 'after' =
      event.clientY > rect.top + rect.height / 2 ? 'after' : 'before';
    const current = this.dropIndicator();
    if (
      !current ||
      current.id !== task.id ||
      current.position !== position
    ) {
      this.dropIndicator.set({ id: task.id, position });
    }
  }

  onDrop(event: DragEvent, target: Task): void {
    event.preventDefault();
    const draggedId = this.draggedId();
    if (!draggedId || draggedId === target.id) {
      this.onDragEnd();
      return;
    }
    const indicator = this.dropIndicator();
    const position =
      indicator && indicator.id === target.id ? indicator.position : 'before';

    this.tasks.update((list) => {
      const fromIndex = list.findIndex((task) => task.id === draggedId);
      if (fromIndex < 0) {
        return list;
      }
      const next = [...list];
      const [moved] = next.splice(fromIndex, 1);
      const targetIndex = next.findIndex((task) => task.id === target.id);
      if (targetIndex < 0) {
        return list;
      }
      next.splice(targetIndex + (position === 'after' ? 1 : 0), 0, moved);
      const anchor = Date.now();
      return next.map((task, index) => ({
        ...task,
        createdAt: new Date(anchor - index * 60_000).toISOString(),
      }));
    });

    this.onDragEnd();
    this.persistTasks();
  }

  onDragEnd(): void {
    this.draggedId.set(null);
    this.dropIndicator.set(null);
    this.dragArmed = false;
  }

  // ===== PRESENTATION HELPERS =====
  statusIcon(status: TaskStatus): string {
    if (status === 'progress') {
      return '◐';
    }
    return status === 'completed' ? '✓' : '';
  }

  statusTitle(status: TaskStatus): string {
    if (status === 'active') {
      return 'Klik: Mulai Proses';
    }
    if (status === 'progress') {
      return 'Klik: Tandai Selesai';
    }
    return 'Klik: Reset ke Aktif';
  }

  statusLabel(status: TaskStatus): string {
    const labels: Record<TaskStatus, string> = {
      active: '📝 Aktif',
      progress: '🔄 Proses',
      completed: '✅ Selesai',
    };
    return labels[status];
  }

  priorityLabel(priority: TaskPriority): string {
    const labels: Record<TaskPriority, string> = {
      high: 'Tinggi',
      medium: 'Sedang',
      low: 'Rendah',
    };
    return labels[priority];
  }

  categoryEmoji(category: TaskCategory): string {
    const emojis: Record<TaskCategory, string> = {
      personal: '👤',
      work: '💼',
      spadm: '🏢',
      study: '📚',
      health: '💪',
      finance: '💰',
      other: '📌',
    };
    return emojis[category] || '📌';
  }

  // ===== TOAST =====
  showToast(message: string, type: ToastType = 'info'): void {
    const id = ++this.toastSeq;
    this.toasts.update((list) => [
      ...list,
      { id, message, type, removing: false },
    ]);
    this.schedule(() => {
      this.toasts.update((list) =>
        list.map((toast) =>
          toast.id === id ? { ...toast, removing: true } : toast,
        ),
      );
      this.schedule(() => {
        this.toasts.update((list) => list.filter((toast) => toast.id !== id));
      }, 300);
    }, 3000);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.editModalOpen()) {
      this.closeEditModal();
    }
    if (this.usersModalOpen()) {
      this.usersModalOpen.set(false);
    }
  }
}
