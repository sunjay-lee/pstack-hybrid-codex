const key = 'tasks.v1';
export const load = () => JSON.parse(localStorage.getItem(key) || '[]');
export const save = items => localStorage.setItem(key, JSON.stringify(items));
