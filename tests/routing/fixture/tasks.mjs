export function addTask(items, title) {
  return [...items, { id: items.length + 1, title, done: false }];
}
export function toggleTask(items, id) {
  return items.map(item => item.id === id ? { ...item, done: !item.done } : item);
}
export function countOpen(items) {
  return items.filter(item => !item.done).length;
}
