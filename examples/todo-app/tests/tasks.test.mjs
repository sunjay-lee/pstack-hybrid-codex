import test from 'node:test';
import assert from 'node:assert/strict';
import { change, view, restoreRemoved } from '../src/tasks.mjs';

const a = Object.freeze({ id: 'a', title: '买菜', done: true });
const b = Object.freeze({ id: 'b', title: '还书', done: false });
const c = Object.freeze({ id: 'c', title: '浇花', done: true });
const list = Object.freeze([a, b, c]);
const chineseError = { name: 'Error', message: /\p{Script=Han}/u };

test('新增置顶，删除后继续新增不会覆盖其他任务', () => {
  const afterRemove = change(list, { type: 'remove', id: 'b' });
  assert.deepEqual(afterRemove, [a, c]);
  const next = change(afterRemove, { type: 'add', id: 'd', title: '  买菜\t' });
  assert.deepEqual(next, [{ id: 'd', title: '买菜', done: false }, a, c]);
  assert.deepEqual(afterRemove, [a, c]);
});

test('新增拒绝无效或重复的任务标识', () => {
  for (const id of [undefined, 1, '', '\t ', 'b']) {
    assert.throws(() => change(list, { type: 'add', id, title: '喝水' }), chineseError);
  }
});

test('新增和编辑都校验去除首尾空白后的标题，最多 70 个 UTF-16 码元', () => {
  const limit = '🐈'.repeat(35);
  for (const action of [{ type: 'add', id: 'd' }, { type: 'edit', id: 'a' }]) {
    for (const title of [null, 123, '', ' \t\n　', limit + '字']) {
      assert.throws(() => change(list, { ...action, title }), chineseError);
    }
    assert.equal(change(list, { ...action, title: ' ' + limit + ' ' })[0].title, limit);
  }
});

test('编辑保持原位置和完成状态，勾选可逆', () => {
  const edited = change(list, { type: 'edit', id: 'c', title: '  浇兰花 ' });
  assert.deepEqual(edited, [a, b, { ...c, title: '浇兰花' }]);
  const toggled = change(edited, { type: 'toggle', id: 'c' });
  assert.deepEqual(toggled, [a, b, { ...c, title: '浇兰花', done: false }]);
  assert.deepEqual(change(toggled, { type: 'toggle', id: 'c' }), edited);
});

test('未知操作和不存在的任务均提示中文错误', () => {
  assert.throws(() => change(list, { type: 'unknown', id: 'a' }), chineseError);
  for (const type of ['toggle', 'edit', 'remove']) {
    assert.throws(() => change(list, { type, id: 'missing', title: '喝水' }), chineseError);
  }
});

test('筛选只改变可见任务，计数始终对应全部任务', () => {
  const counts = { total: 3, open: 1, done: 2 };
  assert.deepEqual(view([]), { visible: [], total: 0, open: 0, done: 0 });
  assert.deepEqual(view(list), { visible: list, ...counts });
  assert.deepEqual(view(list, 'all'), { visible: list, ...counts });
  assert.deepEqual(view(list, 'open'), { visible: [b], ...counts });
  assert.deepEqual(view(list, 'done'), { visible: [a, c], ...counts });
});

test('撤销清除已完成时恢复原顺序，保留后续新增、编辑和勾选', () => {
  const cleared = change(list, { type: 'clearDone' });
  assert.deepEqual(cleared, [b]);
  assert.notEqual(change(cleared, { type: 'clearDone' }), cleared);
  const edited = change(cleared, { type: 'edit', id: 'b', title: '还两本书' });
  const checked = change(edited, { type: 'toggle', id: 'b' });
  const current = change(checked, { type: 'add', id: 'd', title: '喝水' });
  const restored = restoreRemoved(current, list, ['c', 'a']);
  assert.deepEqual(restored, [
    { id: 'd', title: '喝水', done: false }, a, { id: 'b', title: '还两本书', done: true }, c
  ]);
  assert.deepEqual(restoreRemoved(restored, list, ['c', 'a']), restored);
});

test('只撤销指定删除，不覆盖仍存在的同标识任务，不恢复另一次删除', () => {
  const edited = { ...a, title: '买水果' };
  const current = Object.freeze([edited]);
  assert.deepEqual(restoreRemoved(current, list, ['a', 'b', 'b', 'x']), [edited, b]);
});

test('连续删除的任务按原顺序恢复到相邻任务之前', () => {
  const fresh = { id: 'd', title: '买花', done: false };
  assert.deepEqual(restoreRemoved([fresh, c], list, ['b', 'a']), [fresh, a, b, c]);
});

test('原任务全部删除后，撤销的条目排在后来新增的任务后面', () => {
  const fresh = { id: 'd', title: '洗衣', done: false };
  assert.deepEqual(restoreRemoved([fresh], list, ['a', 'b', 'c']), [fresh, a, b, c]);
});
