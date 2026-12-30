import { change, view, restoreRemoved } from './tasks.mjs';
import { decodeBackup, encodeBackup, checkCapacity } from './backup.mjs';
import { openList, listKey } from './storage.mjs';

const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const list = $('#list');
const input = $('#title');
const pop = $('#pop');
const dialog = $('#dlg');
const store = openList();
let filter = 'all';
let selected = null;
let editor = null;
let reversal = null;
let noticeTimer;

function dateText(date) {
  const pad = n => String(n).padStart(2,'0');
  return [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join('-');
}

function refreshDate() {
  const now = new Date();
  $('#ymd').textContent = (now.getMonth()+1) + ' 月 ' + now.getDate() + ' 日';
  $('#weekday').textContent = '星期' + '日一二三四五六'[now.getDay()];
}

function dismiss() {
  clearTimeout(noticeTimer);
  reversal = null;
  $('#notice').hidden = true;
}

function notice(text, undo = null) {
  dismiss();
  reversal = undo;
  $('#notice span').textContent = text;
  $('#undo').hidden = !undo;
  $('#notice').hidden = false;
  noticeTimer = setTimeout(dismiss, undo ? 12000 : 3200);
}

function ask(title, copy, button = '知道了', onConfirm, raw = false) {
  if (dialog.open) dialog.close();
  $('#modalTitle').textContent = title;
  $('#modalCopy').textContent = copy;
  $('#go').textContent = button;
  $('#cancel').hidden = !onConfirm;
  $('#raw').hidden = !raw;
  $('#go').onclick = () => {
    dialog.close();
    onConfirm?.();
  };
  dialog.showModal();
}

function buttonLabel(button, text) {
  button.title = text;
  button.setAttribute('aria-label', text);
}

function renderPreferences() {
  const dark = store.data.theme === 'dark';
  const compact = store.data.density === 'compact';
  root.classList.toggle('night',dark);
  root.classList.toggle('compact',compact);
  buttonLabel($('#theme'), dark ? '切换到浅色模式' : '切换到深色模式');
  buttonLabel($('#density'), compact ? '切换到舒展视图' : '切换到紧凑视图');
  $('#density span').textContent = compact ? '紧凑' : '舒展';
  $('#density use').setAttribute('href', compact ? '#compact' : '#room');
}

function renderStorage() {
  const saved = store.mode === 'saved';
  $('#storage').classList.toggle('temporary', !saved);
  $('#storage span').textContent = saved ? (store.original ? '已保存到本机' : '本地保存') : '仅本次有效';
  $('#storage use').setAttribute('href',saved ? '#saved' : '#info');
  $('#warning').hidden = saved;
  $('#repair').hidden = saved;
  $('#warningText').textContent = store.mode === 'damaged'
    ? '原清单无法读取，已保留原始内容。新改动暂未保存，请先导出备份。'
    : '当前无法保存。关闭或刷新前，请导出清单。';
}

function renderHeader(counts) {
  const {open,total,done} = counts;
  const summary = $('#summary');
  summary.classList.toggle('long', !total || open > 9);
  const accent = document.createElement('em');
  if (!total) {
    const mark = document.createElement('span');
    mark.className = 'question';
    mark.textContent = '？';
    summary.replaceChildren('今天想做什么',mark);
  } else if (open) {
    accent.textContent = String(open);
    summary.replaceChildren('今天还有',accent,'件事');
  } else {
    summary.textContent = '今天都完成啦！';
  }
  $('#status').textContent = total ? '已完成 ' + done + ' / ' + total : '已完成 0 件';
  $('#bar').style.width = (total ? 100 * done / total : 0) + '%';
  for (const tab of document.querySelectorAll('.tab')) {
    const key = tab.dataset.tab;
    tab.setAttribute('aria-pressed',String(filter === key));
    tab.querySelector('.counter').textContent = String(key === 'all' ? total : counts[key]);
  }
  $('#clear').disabled = !done;
  $('#empty').hidden = counts.visible.length > 0;
  $('#emptyTitle').textContent = !total ? '清单还是空的' : filter === 'open' ? '全部完成啦' : '还没有已完成的任务';
  $('#emptyTip').textContent = !total ? '在上方写下第一件事，按回车添加' : filter === 'open' ? '今天辛苦了，休息一下吧' : '点一下任务前的圆圈，就能标记完成';
}

function closeMenu() {
  selected?.querySelector('.more').setAttribute('aria-expanded','false');
  selected = null;
  pop.hidden = true;
}

function draw() {
  closeMenu();
  editor = null;
  const counts = view(store.data.tasks,filter);
  renderHeader(counts);
  renderPreferences();
  renderStorage();
  const fragment = document.createDocumentFragment();
  for (const task of counts.visible) {
    const row = $('#item').content.firstElementChild.cloneNode(true);
    row.dataset.id = task.id;
    row.classList.toggle('done',task.done);
    row.querySelector('.task-name').textContent = task.title;
    const check = row.querySelector('.check');
    check.setAttribute('aria-checked', String(task.done));
    check.setAttribute('aria-label', task.title);
    row.querySelector('.more').setAttribute('aria-label', '更多操作，' + task.title);
    fragment.append(row);
  }
  list.replaceChildren(fragment);
}

function externalUpdate() {
  if (!store.sync()) {
    renderStorage();
    return;
  }
  showRemoteChange('已同步其他窗口的更改');
}

function showRemoteChange(message) {
  const draft = editor?.field.value;
  // An open decision uses an old snapshot. Keep informational dialogs (including drafts) visible.
  if (dialog.open && !$('#cancel').hidden) dialog.close();
  dismiss();
  draw();
  if (draft !== undefined) {
    ask('其他窗口更新了清单','为避免覆盖更新，本次编辑尚未保存。可复制以下草稿后重新编辑。\n\n' + draft);
  } else {
    notice(message);
  }
}

function save(next) {
  try {
    checkCapacity(next.tasks);
  } catch (error) {
    ask('清单已满', error.message);
    return false;
  }
  if (!store.save(next)) {
    showRemoteChange('其他窗口已更新，请重新操作');
    return false;
  }
  renderStorage();
  return true;
}

function apply(action, redraw = true) {
  const before = store.data.tasks;
  let tasks;
  try {
    tasks = change(before,action);
  } catch (error) {
    notice(error.message);
    return false;
  }
  if (!save({ ...store.data, tasks })) return false;
  if (action.type === 'add' && filter === 'done') filter = 'all';
  if (reversal?.type === 'replace') dismiss();
  if (redraw) draw();
  if (action.type === 'clearDone' || action.type === 'remove') {
    const ids = action.type === 'remove' ? [action.id] : before.filter(task=>task.done).map(task=>task.id);
    notice('已移除 ' + ids.length + ' 条任务', {type:'removed', before, ids});
  }
  return true;
}

function undo() {
  if (!reversal) return;
  const tasks = reversal.type === 'removed'
    ? restoreRemoved(store.data.tasks, reversal.before, reversal.ids)
    : reversal.before;
  dismiss();
  if (save({...store.data,tasks})) draw();
}

$('#newTask').onsubmit = event => {
  event.preventDefault();
  if (apply({type:'add',id:crypto.randomUUID(),title:input.value})) input.value = '';
  input.focus();
};

for (const tab of document.querySelectorAll('.tab')) {
  tab.onclick = () => {
    filter = tab.dataset.tab;
    draw();
  };
}

$('#theme').onclick = () => {
  const theme = store.data.theme === 'dark' ? 'light' : 'dark';
  if (save({...store.data,theme})) renderPreferences();
};
$('#density').onclick = () => {
  const density = store.data.density === 'compact' ? 'room' : 'compact';
  if (save({...store.data,density})) renderPreferences();
};

function showMenu(row, keyboard) {
  const wasOpen = selected === row;
  closeMenu();
  if (wasOpen) return;
  selected = row;
  const button = row.querySelector('.more');
  button.setAttribute('aria-expanded','true');
  pop.hidden = false;
  positionMenu();
  if (keyboard) $('#editBtn').focus({preventScroll:true});
}

function positionMenu() {
  if (!selected) return;
  const r = selected.querySelector('.more').getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= innerHeight) {
    closeMenu();
    return;
  }
  pop.style.left = Math.max(8, r.right - pop.offsetWidth) + 'px';
  const y = r.bottom + pop.offsetHeight + 10 < innerHeight ? r.bottom + 3 : r.top - pop.offsetHeight - 3;
  pop.style.top = Math.max(5,y) + 'px';
}

function finishEdit(cancel = false, restoreFocus = false) {
  if (!editor) return true;
  const { row, field, form } = editor;
  const value = field.value.trim();
  const label = row.querySelector('.task-name');
  const check = row.querySelector('.check');
  const more = row.querySelector('.more');
  if (!cancel && value !== label.textContent) {
    if (!value) {
      notice('请输入任务内容，或取消编辑');
      field.focus();
      return false;
    }
    if (!apply({type:'edit',id:row.dataset.id,title:value},false)) return false;
    label.textContent = value;
    check.setAttribute('aria-label',value);
    more.setAttribute('aria-label','更多操作，' + value);
  }
  editor = null;
  form.remove();
  label.hidden = more.hidden = check.hidden = false;
  if (restoreFocus) more.focus({preventScroll:true});
  return true;
}

function startEdit(row) {
  closeMenu();
  if (!row || editor) return;
  const form = $('#editor').content.firstElementChild.cloneNode(true);
  const field = form.querySelector('input');
  const label = row.querySelector('.task-name');
  field.value = label.textContent;
  editor = {row,field,form};
  label.hidden = row.querySelector('.more').hidden = row.querySelector('.check').hidden = true;
  form.onsubmit = e => { e.preventDefault(); finishEdit(false,true); };
  form.querySelector('button[type=button]').onclick = () => finishEdit(true,true);
  form.onkeydown = e => {
    if (e.key === 'Escape' && !e.isComposing) finishEdit(true,true);
  };
  row.append(form);
  field.focus();
  field.select();
}

list.onclick = event => {
  const row = event.target.closest('.line');
  if (!row) return;
  if (event.target.closest('.check')) {
    const checks = Array.from(list.querySelectorAll('.check'));
    const index = checks.indexOf(row.querySelector('.check'));
    if (apply({type:'toggle',id:row.dataset.id}) && !event.detail) {
      (list.children[index]?.querySelector('.check') || list.lastElementChild?.querySelector('.check') || input).focus();
    }
  } else if (event.target.closest('.more')) showMenu(row,!event.detail);
};
list.ondblclick = e => { if (e.target.closest('.task-name')) startEdit(e.target.closest('.line')); };
$('#editBtn').onclick = () => startEdit(selected);
$('#delBtn').onclick = () => {
  if (!selected) return;
  const id = selected.dataset.id;
  closeMenu();
  apply({type:'remove',id});
};

document.addEventListener('pointerdown',event => {
  if (!event.target.closest('.pop,.more')) closeMenu();
  if (editor && !event.target.closest('.edit')) finishEdit(!editor.field.value.trim());
});
document.addEventListener('focusin',event => {
  if (selected && !event.target.closest('.pop,.more')) closeMenu();
  if (editor && !event.target.closest('.edit')) finishEdit(!editor.field.value.trim());
});
document.addEventListener('keydown',e=>{
  if (e.key === 'Escape' && selected) {
    const button = selected.querySelector('.more');
    closeMenu();
    button.focus({preventScroll:true});
  }
});
window.addEventListener('resize',positionMenu);
window.addEventListener('scroll',positionMenu,{passive:true});

$('#close').onclick = $('#cancel').onclick = () => dialog.close();
$('#undo').onclick = undo;
$('#clear').onclick = () => {
  const count = view(store.data.tasks).done;
  if (!count) return;
  ask('清除已完成的任务？','将移除 ' + count + ' 条已完成的任务。清除后可以撤销。','清除',() => apply({type:'clearDone'}));
};

function download(text, name) {
  const url = URL.createObjectURL(new Blob([text],{type:'application/json;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '-' + dateText(new Date()) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}

$('#exportBtn').onclick = () => download(encodeBackup(store.data.tasks),'小清单');
$('#raw').onclick = () => download(store.original,'小清单-原始数据');
$('#importBtn').onclick = () => $('#file').click();

$('#file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;

  let incoming;
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error('文件超过 10 MB，请选择较小的清单。');
    const bytes = await file.arrayBuffer();
    let text;
    try {
      text = new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    } catch {
      throw new Error('文件编码有误，请选择 UTF-8 格式的 JSON 备份。');
    }
    incoming = decodeBackup(text);
  } catch (error) {
    ask('导入失败', error.message + ' 当前清单保持不变。');
    return;
  }

  const before = store.data.tasks;
  const message = '备份中有 ' + incoming.length + ' 条任务，其中 ' + view(incoming).done + ' 条已完成。'
    + (before.length ? '\n\n将替换当前的 ' + before.length + ' 条任务。若需要保留它们，请先取消并导出。' : '')
    + (store.mode === 'saved' ? '' : '\n\n当前只能临时使用，关闭前请导出。');
  ask('导入清单',message,before.length ? '替换清单' : '导入',()=>{
    if (before !== store.data.tasks) {
      notice('清单已变化，请重新导入');
      return;
    }
    if (!save({...store.data,tasks:incoming})) return;
    filter = 'all';
    draw();
    notice('已导入 ' + incoming.length + ' 条任务',{type:'replace',before});
  });
};

function storageInfo() {
  if (store.mode === 'saved') {
    ask('本地保存','任务、主题和行距会自动保存在当前浏览器中。使用同一浏览器，从原位置打开本文件即可继续。\n\n不会上传数据。移动文件、清理浏览器数据或换设备前，请先导出 JSON 备份。隐私窗口关闭后可能清除数据。');
    return;
  }
  const damaged = store.mode === 'damaged';
  ask(damaged ? '恢复本地保存' : '当前仅临时保存',
    damaged ? '建议先下载原始数据。确认后，将用当前页面的 ' + store.data.tasks.length + ' 条任务替换无法读取的本地记录。'
      : '可先导出 JSON 备份，再检查浏览器的存储权限和剩余空间。若其他窗口修改过清单，重试不会覆盖它。',
    damaged ? '替换并保存' : '重试保存',()=>{
      if (!store.recover()) {
        ask('暂时无法保存','存储空间或权限不足，或其他窗口已经更新。请先导出当前清单，再重新打开文件。');
        return;
      }
      renderStorage();
      notice('已保存到本机');
    },damaged);
}
$('#repair').onclick = $('#storage').onclick = storageInfo;
window.addEventListener('storage', e => {
  if (e.key === listKey || e.key === null) externalUpdate();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    refreshDate();
    externalUpdate();
  }
});
refreshDate();
setInterval(refreshDate,60000);
draw();
