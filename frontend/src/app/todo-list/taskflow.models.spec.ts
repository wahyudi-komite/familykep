import {
  buildNotes,
  formatCompletedAt,
  formatDate,
  isDueDateOverdue,
  localDateKey,
  normalizeCategory,
  normalizePriority,
  normalizeStatus,
  parseNotes,
  rowToTask,
  sanitizeStoredRows,
  taskToRow,
  todayKey,
} from './taskflow.models';

describe('Taskflow notes helpers', () => {
  it('keeps plain text notes as-is', () => {
    expect(parseNotes('Catatan rapat')).toEqual({
      isJson: false,
      isDaily: false,
      subtasks: [],
      text: 'Catatan rapat',
      completedAt: null,
    });
    expect(buildNotes(false, [], 'Catatan rapat')).toBe('Catatan rapat');
  });

  it('round-trips daily, subtasks, and completedAt metadata', () => {
    const subtasks = [
      { title: 'Kumpulkan data', completed: true },
      { title: 'Buat grafik', completed: false },
    ];
    const raw = buildNotes(
      true,
      subtasks,
      'teks catatan',
      '2026-12-24T03:19:55.025Z',
    );
    const parsed = parseNotes(raw);
    expect(parsed.isJson).toBe(true);
    expect(parsed.isDaily).toBe(true);
    expect(parsed.subtasks).toEqual(subtasks);
    expect(parsed.text).toBe('teks catatan');
    expect(parsed.completedAt).toBe('2026-12-24T03:19:55.025Z');
  });

  it('builds metadata when only completedAt is present', () => {
    const raw = buildNotes(false, [], '', '2026-12-24T03:19:55.025Z');
    expect(raw.startsWith('{')).toBe(true);
    expect(parseNotes(raw).completedAt).toBe('2026-12-24T03:19:55.025Z');
  });

  it('falls back to plain text for broken JSON', () => {
    const parsed = parseNotes('{not json');
    expect(parsed.isJson).toBe(false);
    expect(parsed.text).toBe('{not json');
  });
});

describe('Taskflow date helpers', () => {
  it('formats dates and times in Indonesian', () => {
    expect(formatDate('2026-12-24')).toBe('24 Des 2026');
    expect(formatDate('2026-08-01')).toBe('1 Agu 2026');
    expect(formatCompletedAt('2026-12-24T03:19:55.025Z')).toMatch(
      /^24 Des 2026 \d{2}:\d{2}$/,
    );
  });

  it('marks only non-completed tasks before today as overdue', () => {
    expect(isDueDateOverdue('2026-12-23', 'active', '2026-12-24')).toBe(true);
    expect(isDueDateOverdue('2026-12-24', 'active', '2026-12-24')).toBe(false);
    expect(isDueDateOverdue('2026-12-23', 'completed', '2026-12-24')).toBe(
      false,
    );
    expect(isDueDateOverdue(null, 'active', '2026-12-24')).toBe(false);
  });

  it('builds local date keys', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(todayKey(new Date(2026, 11, 24))).toBe('2026-12-24');
  });
});

describe('Taskflow storage mapping', () => {
  it('normalizes invalid enum values', () => {
    expect(normalizeStatus('progress', false)).toBe('progress');
    expect(normalizeStatus(undefined, true)).toBe('completed');
    expect(normalizeStatus('bogus', false)).toBe('active');
    expect(normalizePriority('high')).toBe('high');
    expect(normalizePriority('bogus')).toBe('medium');
    expect(normalizeCategory('study')).toBe('study');
    expect(normalizeCategory('bogus')).toBe('other');
  });

  it('round-trips a task to a storage row', () => {
    const task = {
      id: 'abc',
      title: 'Belajar',
      status: 'completed' as const,
      priority: 'high' as const,
      category: 'study' as const,
      dueDate: '2026-12-30',
      notes: 'catatan',
      createdAt: '2026-12-20T01:00:00.000Z',
      updatedAt: '2026-12-21T01:00:00.000Z',
    };
    const row = taskToRow(task, 'wahyudi');
    expect(row.username).toBe('wahyudi');
    expect(row.completed).toBe(true);
    expect(rowToTask(row)).toEqual(task);
  });

  it('sanitizes stored rows and drops rows without a username', () => {
    const rows = sanitizeStoredRows([
      null,
      'nope',
      {
        id: 12,
        username: 'wahyudi',
        title: 'Tugas',
        completed: true,
        status: 'invalid',
        priority: 'nope',
        category: 'nope',
        due_date: '',
        notes: 42,
        created_at: '2026-12-20T01:00:00.000Z',
      },
      { id: 'x', title: 'Tanpa user' },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      id: '12',
      username: 'wahyudi',
      title: 'Tugas',
      completed: true,
      status: 'completed',
      priority: 'medium',
      category: 'other',
      due_date: null,
      notes: '',
      created_at: '2026-12-20T01:00:00.000Z',
      updated_at: '2026-12-20T01:00:00.000Z',
    });
  });

  it('returns an empty list for non-array input', () => {
    expect(sanitizeStoredRows(null)).toEqual([]);
    expect(sanitizeStoredRows({})).toEqual([]);
  });
});
