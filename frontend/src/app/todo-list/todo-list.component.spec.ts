import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TodoListComponent } from './todo-list.component';
import { parseNotes } from './taskflow.models';

describe('TodoListComponent', () => {
  let fixture: ComponentFixture<TodoListComponent>;
  let component: TodoListComponent;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TodoListComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(TodoListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    localStorage.clear();
  });

  function loginAs(username: string): void {
    component.loginName.set(username);
    const event = new Event('submit');
    component.onLoginSubmit(event);
    fixture.detectChanges();
  }

  function addTask(title: string): void {
    component.newTitle.set(title);
    component.addTask(new Event('submit'));
    fixture.detectChanges();
  }

  function submitEvent(): Event {
    return new Event('submit');
  }

  it('shows the login screen first and logs in with a lowercase username', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('#login-screen')).toBeTruthy();
    expect(el.querySelector('#app-container')).toBeNull();

    loginAs('Wahyudi');

    expect(component.username()).toBe('wahyudi');
    expect(el.querySelector('#app-container')).toBeTruthy();
    expect(el.querySelector('#user-badge')?.textContent).toContain('wahyudi');
    expect(localStorage.getItem('taskflow_user')).toBe('wahyudi');
  });

  it('rejects usernames shorter than 3 characters', () => {
    loginAs('ab');
    expect(component.username()).toBe('');
    expect(component.toasts().at(-1)?.message).toBe(
      'Username minimal 3 karakter',
    );
  });

  it('adds a task with priority, category, daily flag, and subtasks', () => {
    loginAs('tester');
    component.newTitle.set('  Laporan bulanan  ');
    component.newPriority.set('high');
    component.newCategory.set('work');
    component.addHasDaily.set(true);
    component.addHasSubtasks.set(true);
    component.addSubtasks.set([
      { title: 'Kumpulkan data', completed: false },
      { title: '   ', completed: false },
      { title: 'Buat grafik', completed: false },
    ]);

    component.addTask(submitEvent());
    fixture.detectChanges();

    expect(component.tasks()).toHaveLength(1);
    const task = component.tasks()[0];
    expect(task.title).toBe('Laporan bulanan');
    expect(task.status).toBe('active');
    expect(task.priority).toBe('high');
    expect(task.category).toBe('work');
    const parsed = parseNotes(task.notes);
    expect(parsed.isDaily).toBe(true);
    expect(parsed.subtasks.map((subtask) => subtask.title)).toEqual([
      'Kumpulkan data',
      'Buat grafik',
    ]);
    expect(component.newTitle()).toBe('');
    expect(component.addHasSubtasks()).toBe(false);
    expect(component.addHasDaily()).toBe(false);
    expect(component.stats().total).toBe(1);
    expect(component.stats().active).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.task-item')).toHaveLength(
      1,
    );
  });

  it('cycles status active -> progress -> completed -> active and records completedAt', () => {
    loginAs('tester');
    addTask('Tugas');
    const id = component.tasks()[0].id;

    component.cycleStatus(id);
    expect(component.tasks()[0].status).toBe('progress');
    expect(component.stats().progress).toBe(1);

    component.cycleStatus(id);
    expect(component.tasks()[0].status).toBe('completed');
    const completedAt = parseNotes(component.tasks()[0].notes).completedAt;
    expect(completedAt).toBeTruthy();
    expect(component.stats().completed).toBe(1);

    component.cycleStatus(id);
    expect(component.tasks()[0].status).toBe('active');
    expect(parseNotes(component.tasks()[0].notes).completedAt).toBeNull();
  });

  it('toggles subtasks and preserves completedAt on a completed task', () => {
    loginAs('tester');
    component.newTitle.set('Tugas');
    component.addHasSubtasks.set(true);
    component.addSubtasks.set([
      { title: 'Satu', completed: false },
      { title: 'Dua', completed: false },
    ]);
    component.addTask(submitEvent());
    const id = component.tasks()[0].id;
    component.cycleStatus(id);
    component.cycleStatus(id); // completed
    const before = parseNotes(component.tasks()[0].notes).completedAt;

    component.toggleSubtask(id, 1);
    const parsed = parseNotes(component.tasks()[0].notes);
    expect(parsed.subtasks.map((subtask) => subtask.completed)).toEqual([
      false,
      true,
    ]);
    expect(parsed.completedAt).toBe(before);
  });

  it('edits a task through the edit modal state', () => {
    loginAs('tester');
    addTask('Judul lama');
    const id = component.tasks()[0].id;

    component.openEdit(id);
    expect(component.editModalOpen()).toBe(true);
    component.editTitle.set('Judul baru');
    component.editStatus.set('completed');
    component.editPriority.set('low');
    component.editCategory.set('finance');
    component.editDueDate.set('2026-12-31');
    component.editNotes.set('Catatan baru');
    component.saveEdit(submitEvent());
    fixture.detectChanges();

    const task = component.tasks()[0];
    expect(task.title).toBe('Judul baru');
    expect(task.status).toBe('completed');
    expect(task.priority).toBe('low');
    expect(task.category).toBe('finance');
    expect(task.dueDate).toBe('2026-12-31');
    expect(parseNotes(task.notes).text).toBe('Catatan baru');
    expect(parseNotes(task.notes).completedAt).toBeTruthy();
    expect(component.editModalOpen()).toBe(false);
  });

  it('filters by tab, search query, and completion date', () => {
    loginAs('tester');
    addTask('Tugas aktif');
    addTask('Tugas selesai');
    const doneId = component.tasks()[0].id;
    component.cycleStatus(doneId);
    component.cycleStatus(doneId); // completed
    fixture.detectChanges();

    // Default tab: incomplete only.
    expect(component.filteredTasks().map((task) => task.title)).toEqual([
      'Tugas aktif',
    ]);

    component.setFilter('all');
    expect(component.filteredTasks()).toHaveLength(2);

    component.setFilter('completed');
    expect(component.filteredTasks().map((task) => task.title)).toEqual([
      'Tugas selesai',
    ]);

    component.setFilter('all');
    component.searchQuery.set('aktif');
    expect(component.filteredTasks().map((task) => task.title)).toEqual([
      'Tugas aktif',
    ]);

    component.searchQuery.set('');
    component.onFilterDateChange({
      target: { value: new Date().toISOString().split('T')[0] },
    } as unknown as Event);
    expect(component.filteredTasks().map((task) => task.title)).toEqual([
      'Tugas selesai',
    ]);
  });

  it('clears completed tasks after confirmation', () => {
    loginAs('tester');
    addTask('Satu');
    addTask('Dua');
    const doneId = component.tasks()[0].id;
    component.cycleStatus(doneId);
    component.cycleStatus(doneId); // completed
    fixture.detectChanges();
    expect(component.hasCompleted()).toBe(true);

    const originalConfirm = window.confirm;
    window.confirm = () => true;
    try {
      component.clearCompleted();
    } finally {
      window.confirm = originalConfirm;
    }
    fixture.detectChanges();

    expect(component.tasks().map((task) => task.title)).toEqual(['Satu']);
    expect(component.hasCompleted()).toBe(false);
  });

  it('persists tasks per user and restores them after login', () => {
    loginAs('alice');
    addTask('Tugas Alice');
    component.logout();
    fixture.detectChanges();
    expect(component.username()).toBe('');
    expect(component.tasks()).toEqual([]);

    loginAs('bob');
    expect(component.tasks()).toEqual([]);
    addTask('Tugas Bob');
    component.logout();

    loginAs('alice');
    expect(component.tasks().map((task) => task.title)).toEqual([
      'Tugas Alice',
    ]);
    expect(component.usersList()).toEqual([]); // not opened yet
    component.openUsersModal();
    expect(
      component
        .usersList()
        .map((user) => [user.username, user.total, user.active]),
    ).toEqual([
      ['alice', 1, 1],
      ['bob', 1, 1],
    ]);
  });

  it('rolls over a daily task completed on an earlier day', () => {
    loginAs('tester');
    component.newTitle.set('Olahraga');
    component.addHasDaily.set(true);
    component.addTask(submitEvent());
    const id = component.tasks()[0].id;
    component.cycleStatus(id);
    component.cycleStatus(id); // completed
    fixture.detectChanges();

    // Rewrite stored timestamps so the task was completed yesterday.
    const rows = JSON.parse(
      localStorage.getItem('taskflow_todos_v1') ?? '[]',
    ) as Array<Record<string, unknown>>;
    rows[0]['updated_at'] = '2020-01-01T01:00:00.000Z';
    localStorage.setItem('taskflow_todos_v1', JSON.stringify(rows));

    component.logout();
    loginAs('tester');

    expect(component.tasks()[0].status).toBe('active');
    expect(parseNotes(component.tasks()[0].notes).completedAt).toBeNull();
  });

  it('deletes a task after the removal animation delay', () => {
    vi.useFakeTimers();
    try {
      loginAs('tester');
      addTask('Akan dihapus');
      const id = component.tasks()[0].id;
      component.deleteTask(id);
      expect(component.removingIds().has(id)).toBe(true);
      vi.advanceTimersByTime(300);
      fixture.detectChanges();
      expect(component.tasks()).toHaveLength(0);
      expect(component.removingIds().has(id)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
