// Bound DOM size and keep even fully escaped exports below the 10 MiB import limit.
export function checkCapacity(tasks) {
  if (tasks.length > 5000) throw new Error('每份清单最多 5000 条任务，请先减少任务数量。');
}

function backupTasks(tasks) {
  if (!Array.isArray(tasks)) throw new Error('备份中的任务列表格式不正确。');
  checkCapacity(tasks);

  const ids = new Set();
  return Array.from(tasks, (task, index) => {
    const item = `第 ${index + 1} 项`;
    if (!task || typeof task !== 'object' || Array.isArray(task)) {
      throw new Error(`${item}的格式不正确。`);
    }

    const id = Number.isSafeInteger(task.id) && task.id >= 0 ? String(task.id) : task.id;
    if (typeof id !== 'string' || !id.trim() || id.length > 128) {
      throw new Error(`${item}的编号无效。`);
    }
    if (ids.has(id)) throw new Error(`${item}的编号与前面的任务重复。`);
    ids.add(id);

    const title = typeof task.title === 'string' ? task.title.trim() : '';
    if (!title) throw new Error(`${item}需要填写文字标题。`);
    if (title.length > 70) throw new Error(`${item}的标题超过 70 个字符。`);
    if (typeof task.done !== 'boolean') throw new Error(`${item}的完成状态无效。`);
    return { id, title, done: task.done };
  });
}

export function encodeBackup(tasks) {
  return JSON.stringify({ version: 1, tasks: backupTasks(tasks) });
}

export function decodeBackup(text) {
  let data;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('无法读取 JSON，请检查备份文件是否完整。');
  }

  if (Array.isArray(data)) return backupTasks(data);
  if (!data || typeof data !== 'object' || !('version' in data)) {
    throw new Error('这份文件的备份格式不正确。');
  }
  if (data.version !== 1) throw new Error('暂不支持这个备份版本。');
  return backupTasks(data.tasks);
}
