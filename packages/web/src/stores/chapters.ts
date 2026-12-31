import { getChapter } from '@/api';

interface Chapters {
  name: string;
  chapterPath: string;
}

export const useChaptersStore = defineStore('chapters', () => {
  const chapters = ref<Chapters[]>([]);
  let current: { filePath: string; ruleId?: string } | undefined;

  /**
   * 获取 Chapters
   * @param filePath
   */
  async function getChapters(filePath: string, ruleId?: string) {
    if (current && current.filePath === filePath && current.ruleId === ruleId) return;
    const request = { filePath, ruleId };
    current = request;
    chapters.value = [];
    const res = await getChapter(filePath, ruleId).catch(() => {});
    if (current !== request) return;
    if (res?.code === 0) {
      const rows = res?.data || [];
      chapters.value = rows;
    } else {
      current = undefined;
    }
  }

  return {
    getChapters,
    chapters
  };
});
