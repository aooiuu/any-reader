import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { createPinia, defineStore, setActivePinia } from 'pinia';
import { ref } from 'vue';

const getChapter = vi.fn();
vi.mock('@/api', () => ({ getChapter }));

// In the app these are auto-imported by the web build.
vi.stubGlobal('defineStore', defineStore);
vi.stubGlobal('ref', ref);
const { useChaptersStore } = await import('../../src/stores/chapters');

beforeEach(() => {
  setActivePinia(createPinia());
  getChapter.mockReset();
});
afterAll(() => vi.unstubAllGlobals());

const chapters = (name: string) => ({ code: 0, data: [{ name, chapterPath: '0' }] });

it.each(['success', 'failure'])('ignores a late %s after switching from A to B and back to A', async (result) => {
  const store = useChaptersStore();
  let finish!: () => void;
  getChapter.mockImplementationOnce(
    () =>
      new Promise((resolve, reject) => {
        finish = () => (result === 'failure' ? reject(new Error('stale')) : resolve(chapters('stale')));
      })
  );
  getChapter.mockResolvedValueOnce(chapters('B')).mockResolvedValueOnce(chapters('new A'));

  const first = store.getChapters('A');
  await store.getChapters('B');
  await store.getChapters('A');
  finish();
  await first;

  expect(store.chapters).toEqual(chapters('new A').data);
  await store.getChapters('A');
  expect(getChapter).toHaveBeenCalledTimes(3);
});

it('retries a failed request and caches the successful result', async () => {
  const store = useChaptersStore();
  getChapter.mockRejectedValueOnce(new Error('temporary')).mockResolvedValueOnce(chapters('A'));
  await store.getChapters('A');
  await store.getChapters('A');
  await store.getChapters('A');
  expect(store.chapters).toEqual(chapters('A').data);
  expect(getChapter).toHaveBeenCalledTimes(2);
});
