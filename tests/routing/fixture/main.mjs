import { addTask, toggleTask, countOpen } from './tasks.mjs';
import { load, save } from './storage.mjs';

export function update(action) {
  let tasks = load();
  if (action.type === 'add') tasks = addTask(tasks, action.title);
  if (action.type === 'toggle') tasks = toggleTask(tasks, action.id);
  save(tasks);
  return { tasks, remaining: countOpen(tasks) };
}
