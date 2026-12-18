import assert from 'node:assert/strict';
import test from 'node:test';
import type { AgentState } from 'codeflower-ui/client/workerConnection.ts';
import { installState } from '../src/agentInstall.ts';

const pi = (extra: Partial<AgentState>): AgentState =>
  ({ id: 'pi', name: 'Pi', signedIn: false, credentials: 'agent', running: false, restartPending: false, capabilities: {}, ...extra }) as AgentState;
const missing = 'Pi is not installed in this sandbox: press Install, or run `codeflower agents install pi` on this computer.';

test('an agent that can run has no install state', () => {
  assert.equal(installState(pi({})), undefined);
});

test('a missing agent the sandbox can install is "not installed", with Install', () => {
  const state = installState(pi({ unavailable: missing, install: { available: true, version: '1.10.0', state: 'none' } }));
  assert.deepEqual(state, { tag: 'not installed', detail: 'Pi 1.10.0 is not installed in this sandbox yet.', canInstall: true });
});

test('a missing agent the sandbox cannot install says how, without Install', () => {
  const state = installState(pi({ unavailable: missing, install: { available: false, version: '1.10.0', state: 'none' } }));
  assert.deepEqual(state, { tag: 'not installed', detail: missing, canInstall: false });
});

test('an install shows its progress, and a failed one offers to try again', () => {
  const installing = installState(pi({ unavailable: missing, install: { available: true, version: '1.10.0', state: 'installing', received: 50 * 1024 ** 2, total: 200 * 1024 ** 2 } }));
  assert.equal(installing?.tag, 'installing 25%');
  assert.equal(installing?.detail, 'Installing Pi 1.10.0… 50 MB of 200 MB');
  assert.equal(installing?.canInstall, false);
  const failed = installState(pi({ unavailable: missing, install: { available: true, version: '1.10.0', state: 'error', message: 'no network' } }));
  assert.deepEqual(failed, { tag: 'not installed', detail: 'Could not install Pi: no network', canInstall: true });
});

test("only an agent that cannot run at all is \"can't run here\"", () => {
  assert.deepEqual(installState(pi({ unavailable: 'Needs AVX2' })), { tag: "can't run here", detail: 'Needs AVX2', canInstall: false });
});
