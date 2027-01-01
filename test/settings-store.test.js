import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { SettingsStore } from '../src/desktop/settings-store.js';
import { DEFAULT_PORT } from '../src/config.js';

test('uses the shared default port for new desktop settings', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'ctx7proxy-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = new SettingsStore({
    path: join(directory, 'settings.json'),
    encrypt: String,
    decrypt: String
  });

  assert.equal((await store.load()).port, DEFAULT_PORT);
});

test('encrypts API keys at rest and exposes only masked keys publicly', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'ctx7proxy-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, 'settings.json');
  const store = new SettingsStore({
    path,
    encrypt: (value) => Buffer.from(value).toString('base64'),
    decrypt: (value) => Buffer.from(value, 'base64').toString()
  });

  const saved = await store.save({
    accounts: [{ label: 'Primary', apiKey: 'ctx7sk-secret-value' }],
    port: 3333,
    proxyApiKey: 'local-secret'
  });
  const raw = await readFile(path, 'utf8');
  assert.equal(raw.includes('ctx7sk-secret-value'), false);
  assert.equal(saved.accounts[0].apiKey, 'ctx7sk-secret-value');
  assert.equal(saved.accounts[0].enabled, true);
  const view = SettingsStore.publicView(saved, { state: 'running' });
  assert.equal('apiKey' in view.accounts[0], false);
  assert.equal(view.accounts[0].enabled, true);
  assert.match(view.accounts[0].maskedKey, /^ctx7sk-s/);
});

test('persists a disabled account without exposing its API key', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'ctx7proxy-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, 'settings.json');
  const store = new SettingsStore({ path, encrypt: String, decrypt: String });

  const saved = await store.save({
    accounts: [{ label: 'Paused', apiKey: 'ctx7sk-paused', enabled: false }],
    port: DEFAULT_PORT
  });
  const raw = JSON.parse(await readFile(path, 'utf8'));

  assert.equal(raw.accounts[0].enabled, false);
  assert.equal(saved.accounts[0].enabled, false);
  assert.equal(SettingsStore.publicView(saved, {}).accounts[0].enabled, false);
});

test('keeps accounts from older settings enabled', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'ctx7proxy-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, 'settings.json');
  await writeFile(path, JSON.stringify({
    accounts: [{ id: 'legacy', label: 'Legacy', secret: 'ctx7sk-legacy' }],
    port: DEFAULT_PORT
  }));
  const store = new SettingsStore({ path, encrypt: String, decrypt: String });

  assert.equal((await store.load()).accounts[0].enabled, true);
});

test('rejects invalid ports and keys without replacing settings', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'ctx7proxy-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = new SettingsStore({ path: join(directory, 'settings.json'), encrypt: String, decrypt: String });
  await assert.rejects(store.save({ accounts: [], port: 0 }), /Port/);
  await assert.rejects(store.save({ accounts: [{ apiKey: 'bad' }], port: DEFAULT_PORT }), /ctx7sk/);
});
