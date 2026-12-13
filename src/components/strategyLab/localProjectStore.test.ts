import test from 'node:test';
import assert from 'node:assert/strict';
import { createStarterProjectData } from '../../strategyLab/defaults';
import { generateMql5FromSpec } from '../../strategyLab/mql5Generator';
import {
  readLocalProjects,
  saveLocalProject,
  writeLocalProjects,
  StrategyLabStorage,
} from './localProjectStore';

class MemoryStorage implements StrategyLabStorage {
  private values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

function makeProject(ownerId: string, id = 'proj-local-test') {
  return createStarterProjectData({
    id,
    ownerId,
    name: 'Local Strategy Test',
    projectType: 'strategy',
    mql5Generator: generateMql5FromSpec,
  });
}

test('local Strategy Lab projects persist and reload for the same owner', () => {
  const storage = new MemoryStorage();
  const project = makeProject('user-a');
  assert.equal(saveLocalProject(project, storage), true);
  const restored = readLocalProjects('user-a', storage);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].id, project.id);
  assert.equal(restored[0].name, project.name);
  assert.deepEqual(restored[0].spec, project.spec);
});

test('local Strategy Lab storage isolates projects by owner', () => {
  const storage = new MemoryStorage();
  const project = makeProject('user-a');
  assert.equal(writeLocalProjects('user-a', [project], storage), true);
  assert.equal(readLocalProjects('user-b', storage).length, 0);
  assert.equal(readLocalProjects('user-a', storage).length, 1);
});

test('local Strategy Lab storage ignores malformed records without throwing', () => {
  const storage = new MemoryStorage();
  storage.setItem('mevo.strategy-lab.projects.v1:user-a', JSON.stringify([
    null,
    { id: 'broken', ownerId: 'user-a' },
    makeProject('user-b'),
  ]));
  assert.deepEqual(readLocalProjects('user-a', storage), []);
});

test('malformed local storage JSON is not overwritten during read', () => {
  const storage = new MemoryStorage();
  const key = 'mevo.strategy-lab.projects.v1:user-a';
  storage.setItem(key, '{not-json');
  assert.deepEqual(readLocalProjects('user-a', storage), []);
  assert.equal(storage.getItem(key), '{not-json');
});
