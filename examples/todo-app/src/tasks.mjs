function taskTitle(value) {
  const title = typeof value === 'string' ? value.trim() : '';
  if (!title) throw new Error('请输入任务内容。');
  if (title.length > 70) throw new Error('任务内容不能超过 70 个字符。');
  return title;
}

export function change(tasks, action) {
  const { type, id, title } = action ?? {};
  if (type === 'add') {
    if (typeof id !== 'string' || !id.trim()) throw new Error('任务标识不能为空。');
    if (tasks.some(task => task.id === id)) throw new Error('任务标识重复。');
    return [{ id, title: taskTitle(title), done: false }, ...tasks];
  }
  if (type === 'clearDone') return tasks.filter(task => !task.done);
  if (!['edit', 'toggle', 'remove'].includes(type)) throw new Error('无法识别这项操作。');

  const index = tasks.findIndex(task => task.id === id);
  if (index < 0) throw new Error('找不到这项任务。');
  const task = tasks[index];
  const next = tasks.slice();
  if (type === 'remove') next.splice(index, 1);
  if (type === 'toggle') next[index] = { ...task, done: !task.done };
  if (type === 'edit') next[index] = { ...task, title: taskTitle(title) };
  return next;
}

export function view(tasks, filter = 'all') {
  const total = tasks.length;
  const done = tasks.reduce((count, task) => count + Number(task.done), 0);
  const visible = filter === 'all' ? tasks : tasks.filter(task => task.done === (filter === 'done'));
  return { visible, total, open: total - done, done };
}

export function restoreRemoved(current, before, removedIds) {
  const removed = new Set(removedIds);
  const present = new Set(current.map(task => task.id));
  const insertBefore = new Map();
  let pending = [];
  for (const task of before) {
    if (present.has(task.id)) {
      if (!pending.length) continue;
      insertBefore.set(task.id, pending);
      pending = [];
    } else if (removed.has(task.id)) {
      pending.push(task);
    }
  }

  const restored = [];
  for (const task of current) {
    for (const item of insertBefore.get(task.id) ?? []) restored.push(item);
    restored.push(task);
  }
  return restored.concat(pending);
}
