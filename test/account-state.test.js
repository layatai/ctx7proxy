import assert from 'node:assert/strict';
import test from 'node:test';
import { enabledApiKeys, setAccountEnabled } from '../src/desktop/account-state.js';

test('excludes disabled API keys while keeping older accounts enabled by default', () => {
  const accounts = [
    { id: 'old', apiKey: 'ctx7sk-old' },
    { id: 'paused', apiKey: 'ctx7sk-paused', enabled: false },
    { id: 'active', apiKey: 'ctx7sk-active', enabled: true }
  ];

  assert.deepEqual(enabledApiKeys(accounts), ['ctx7sk-old', 'ctx7sk-active']);
});

test('updates one account without mutating the saved account list', () => {
  const accounts = [
    { id: 'primary', apiKey: 'ctx7sk-primary', enabled: true },
    { id: 'backup', apiKey: 'ctx7sk-backup', enabled: true }
  ];

  const updated = setAccountEnabled(accounts, 'primary', false);

  assert.equal(accounts[0].enabled, true);
  assert.equal(updated[0].enabled, false);
  assert.equal(updated[1], accounts[1]);
  assert.deepEqual(enabledApiKeys(updated), ['ctx7sk-backup']);
});

test('rejects invalid account enable requests', () => {
  assert.throws(() => setAccountEnabled([], 'missing', true), /Account not found/);
  assert.throws(() => setAccountEnabled([], 'missing', 'yes'), /must be a boolean/);
});
