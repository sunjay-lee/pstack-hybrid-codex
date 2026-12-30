import test from 'node:test';
import assert from 'node:assert/strict';
import { openList } from '../src/storage.mjs';

function area(initial = null) {
  const db = new Map([['xiaoqingdan.v1',initial]]);
  return {
    getItem:key=>db.get(key)??null,
    setItem:(key,text)=>db.set(key,text),
    removeItem:key=>db.delete(key),
  };
}
const first={tasks:[{id:'a',title:'还书',done:false}],theme:'dark',density:'compact'};

test('首次启动清单为空，重开时读回任务和偏好',()=>{
  const disk=area();
  const list=openList(()=>disk);
  assert.deepEqual(list.data,{tasks:[],theme:'light',density:'room'});
  list.save(first);
  assert.equal(list.mode,'saved');
  assert.deepEqual(openList(()=>disk).data,first);
});

test('旧页面的过期快照不能覆盖另一窗口的新数据',()=>{
  const disk=area();
  const firstTab=openList(()=>disk);
  const secondTab=openList(()=>disk);
  firstTab.save(first);
  assert.equal(secondTab.save({...first,tasks:[]}),false);
  assert.deepEqual(openList(()=>disk).data,first);
  assert.deepEqual(secondTab.data,first);
});

test('坏数据保留原文，手动确认修复后才能写入',()=>{
  const disk=area('broken');
  const list=openList(()=>disk);
  assert.equal(list.mode,'damaged');
  list.save(first);
  assert.equal(disk.getItem('xiaoqingdan.v1'),'broken');
  assert.deepEqual(list.data,first);
  assert.equal(list.recover(),true);
  assert.equal(list.mode,'saved');
  assert.deepEqual(openList(()=>disk).data,first);
});

test('存储不可访问时仍可在内存中使用，不能假称保存',()=>{
  const list=openList(()=>{throw Error('no storage')});
  list.save(first);
  assert.equal(list.mode,'temporary');
  assert.deepEqual(list.data,first);
});

test('写入失败时临时保留最新内容，重试时保护外部更新',()=>{
  const disk=area();
  const write=disk.setItem;
  const list=openList(()=>disk);
  disk.setItem=()=>{throw Error('full')};
  list.save(first);
  assert.equal(list.mode,'temporary');
  assert.deepEqual(list.data,first);
  disk.setItem=write;
  const other={...first, tasks:[]};
  openList(()=>disk).save(other);
  assert.equal(list.recover(),false);
  assert.deepEqual(list.data,first);
  assert.deepEqual(openList(()=>disk).data,other);
});
