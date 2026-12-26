import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createStore } from '../src/utils/storage';

let saved;
let isFull;
const parse = (raw) => JSON.parse(raw || '[]');
const storageEvent = () => window.dispatchEvent(Object.assign(new Event('storage'), { key: 'list' }));

beforeEach(() => {
  saved = {};
  isFull = false;
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', new EventTarget());
  vi.stubGlobal('localStorage', {
    getItem: key => saved[key] ?? null,
    setItem: (key, value) => {
      if (isFull) throw new Error('QuotaExceededError');
      saved[key] = value;
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

it('applies changes on top of what another tab saved', () => {
  const tabA = createStore('list', parse);
  const tabB = createStore('list', parse);
  tabA.getSnapshot();
  tabB.getSnapshot();
  tabA.set(list => [...list, 'a']);
  tabB.set(list => [...list, 'b']);
  expect(parse(saved.list)).toEqual(['a', 'b']);
});

it('shows changes from another tab, and stops listening after unsubscribing', () => {
  const store = createStore('list', parse);
  store.getSnapshot();
  const listener = vi.fn();
  const unsubscribe = store.subscribe(listener);
  saved.list = '["other tab"]';
  storageEvent();
  expect(store.getSnapshot().value).toEqual(['other tab']);
  expect(listener).toHaveBeenCalledTimes(1);
  storageEvent();
  expect(listener).toHaveBeenCalledTimes(1);
  unsubscribe();
  saved.list = '[]';
  storageEvent();
  expect(listener).toHaveBeenCalledTimes(1);
});

it('keeps unsaved changes when storage is full and recovers once it works', () => {
  const store = createStore('list', parse);
  store.subscribe(() => {});
  store.set(['a']);
  isFull = true;
  store.set(list => [...list, 'b']);
  expect(store.getSnapshot()).toEqual({ value: ['a', 'b'], saveFailed: true });
  storageEvent();
  expect(store.getSnapshot().value).toEqual(['a', 'b']);
  isFull = false;
  store.set(list => [...list, 'c']);
  expect(store.getSnapshot()).toEqual({ value: ['a', 'b', 'c'], saveFailed: false });
  expect(parse(saved.list)).toEqual(['a', 'b', 'c']);
});

it('works when storage is blocked entirely', () => {
  vi.stubGlobal('localStorage', undefined);
  const store = createStore('list', parse);
  expect(store.getSnapshot().value).toEqual([]);
  store.set(['a']);
  expect(store.getSnapshot()).toEqual({ value: ['a'], saveFailed: true });
});
