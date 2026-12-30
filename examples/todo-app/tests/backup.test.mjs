import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeBackup, encodeBackup } from '../src/backup.mjs';

const first = { id: '2', title: '买菜', done: false };
const second = { id: '1', title: '<script>alert("你好")</script>', done: true };
const chineseError = { name: 'Error', message: /\p{Script=Han}/u };

test('导出只含版本和任务字段，往返保留顺序、状态和原文', () => {
  const text = encodeBackup([{ ...first, extra: 1 }, second]);
  assert.deepEqual(JSON.parse(text), { version: 1, tasks: [first, second] });
  assert.deepEqual(decodeBackup(text), [first, second]);
});

test('容量上限内即使大量转义，备份也可原样导入，超出上限的旧版列表不载入', () => {
  const tasks = Array.from({length:5000}, (_,i) => ({
    ...first, id:String(i).padStart(128,'\u0001'), title:'\u0001'.repeat(70)
  }));
  const backup = encodeBackup(tasks);
  assert.ok(Buffer.byteLength(backup) <= 10 * 1024 * 1024);
  assert.deepEqual(decodeBackup(backup), tasks);
  const oversized = Array.from({length:5001}, (_,id) => ({...first, id}));
  assert.throws(() => decodeBackup(JSON.stringify(oversized)), /5000/);
});

test('新版与旧版均可恢复空清单', () => {
  assert.deepEqual(JSON.parse(encodeBackup([])), { version: 1, tasks: [] });
  assert.deepEqual(decodeBackup('{"version":1,"tasks":[]}'), []);
  assert.deepEqual(decodeBackup('[]'), []);
});

test('读取带 BOM 的旧版数组，转换数字编号，去掉标题首尾空白', () => {
  const text = '\uFEFF[{"id":0,"title":"  买菜　","done":false},{"id":9007199254740991,"title":"读书","done":true}]';
  assert.deepEqual(decodeBackup(text), [
    { id: '0', title: '买菜', done: false },
    { id: '9007199254740991', title: '读书', done: true },
  ]);
});

test('读取带偏好的快照时只返回新任务对象，忽略附加字段', () => {
  const text = JSON.stringify({
    version: 1, theme: 'dark', density: 'compact', tasks: [{ ...first, extra: true }],
  });
  const tasks = decodeBackup(text);
  assert.deepEqual(tasks, [first]);
  tasks[0].done = true;
  assert.deepEqual(decodeBackup(text), [first]);
});

test('拒绝损坏的 JSON、错误的根结构和不支持的版本', () => {
  for (const text of [
    '', '{', 'null', '42', '"[]"', '{}', '{"tasks":[]}', '{"version":1}',
    '{"version":1,"tasks":{}}', '{"version":2,"tasks":[]}', '{"version":"1","tasks":[]}',
  ]) {
    assert.throws(() => decodeBackup(text), chineseError, text);
  }
});

test('拒绝重复编号，包括字符串与数字转换后重复的编号', () => {
  for (const id of ['2', 2]) {
    const text = JSON.stringify([first, { ...second, id }]);
    assert.throws(() => decodeBackup(text), chineseError);
  }
});

test('接受 128 位编号和去掉首尾空白后恰满 70 个 UTF-16 码元的标题', () => {
  const id = 'a'.repeat(128);
  const title = '🐈'.repeat(35);
  const text = JSON.stringify([{ id, title: ' ' + title + ' ', done: false }]);
  assert.deepEqual(decodeBackup(text), [{ id, title, done: false }]);
});

test('任意一项无效就拒绝整份备份，不返回部分结果', () => {
  const badIds = ['', '  ', 'a'.repeat(129), -1, 0.5, 9007199254740992, null, false, {}, []];
  const badTitles = ['', ' \n　', '🐈'.repeat(35) + '字', null, 1, []];
  const badStates = ['false', 0, 1, null, undefined];
  for (const task of [
    null, [], '任务', {},
    ...badIds.map(id => ({ ...second, id })),
    ...badTitles.map(title => ({ ...second, title })),
    ...badStates.map(done => ({ ...second, done })),
  ]) {
    const text = JSON.stringify({ version: 1, tasks: [first, task] });
    assert.throws(() => decodeBackup(text), chineseError, text);
  }
});
