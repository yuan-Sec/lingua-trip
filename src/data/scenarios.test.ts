import { describe, expect, it } from 'vitest';
import { SCENARIOS } from './scenarios';
import { SPIRITS } from './spirits';
import { LANGUAGES } from './cities';

describe('课程内容完整性', () => {
  it('场景、节点和词汇 ID 唯一', () => {
    const sceneIds = SCENARIOS.map((scene) => scene.id);
    expect(new Set(sceneIds).size).toBe(sceneIds.length);
    const wordIds = SCENARIOS.flatMap((scene) => scene.words.map((word) => word.id));
    expect(new Set(wordIds).size).toBe(wordIds.length);
    SCENARIOS.forEach((scene) => {
      const nodeIds = scene.dialogue.map((node) => node.id);
      expect(new Set(nodeIds).size).toBe(nodeIds.length);
    });
  });

  it('每个分支都指向有效节点，且从开头可达终点', () => {
    SCENARIOS.forEach((scene) => {
      const nodes = new Map(scene.dialogue.map((node) => [node.id, node]));
      const seen = new Set<number>();
      const queue = [scene.dialogue[0].id];
      while (queue.length) {
        const id = queue.shift()!;
        if (seen.has(id)) continue;
        seen.add(id);
        const node = nodes.get(id);
        expect(node, `${scene.id} 缺少节点 ${id}`).toBeDefined();
        node?.choices?.forEach((choice) => {
          expect(nodes.has(choice.next), `${scene.id} 的选项 ${choice.label} 指向无效节点`).toBe(true);
          queue.push(choice.next);
        });
        if (node?.next !== undefined) {
          expect(nodes.has(node.next)).toBe(true);
          queue.push(node.next);
        }
      }
      expect(scene.dialogue.some((node) => node.final && seen.has(node.id))).toBe(true);
      scene.dialogue.filter((node) => node.speaker === 'user').forEach((node) => {
        expect(node.target).toBeTruthy();
        expect(node.next).toBeDefined();
      });
    });
  });

  it('精灵引用和语言数量与真实内容一致', () => {
    const spiritIds = new Set(SPIRITS.map((spirit) => spirit.id));
    SCENARIOS.forEach((scene) => scene.spiritIds.forEach((id) => expect(spiritIds.has(id)).toBe(true)));
    LANGUAGES.forEach((language) => {
      expect(SCENARIOS.filter((scene) => scene.langId === language.id).length).toBe(language.sceneTotal);
      expect(SPIRITS.filter((spirit) => spirit.langId === language.id).length).toBe(language.spiritTotal);
    });
  });
});
