const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const getContentVersion = require('./content-version');

test('content version stays stable and changes when rendered content changes', () => {
  const original = { upcoming: { events: [{ name: 'Live event', flyer: 'old.jpg' }] } };
  const originalVersion = getContentVersion(original);

  assert.equal(getContentVersion(original), originalVersion);
  assert.equal(getContentVersion(JSON.parse(JSON.stringify(original))), originalVersion);
  assert.notEqual(
    getContentVersion({ upcoming: { events: [{ name: 'Live event', flyer: '' }] } }),
    originalVersion,
  );
});

test('browser refreshes when the checked content version changes', async () => {
  const scriptPath = path.join(__dirname, '..', '..', 'public', 'js', 'content-refresh.js');
  const script = fs.readFileSync(scriptPath, 'utf8');
  let reloadCount = 0;
  let intervalCallback;
  let intervalDuration;
  const fetchCalls = [];
  const document = {
    visibilityState: 'visible',
    querySelector: () => ({ content: 'version-before-upload' }),
    addEventListener: () => {},
  };

  vm.runInNewContext(script, {
    document,
    fetch: async (...args) => {
      fetchCalls.push(args);
      return { ok: true, json: async () => ({ version: 'version-after-upload' }) };
    },
    setInterval: (callback, duration) => {
      intervalCallback = callback;
      intervalDuration = duration;
    },
    window: { location: { reload: () => { reloadCount += 1; } } },
  });

  assert.equal(intervalDuration, 30_000);
  await intervalCallback();

  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0][0], '/api/content-version');
  assert.equal(reloadCount, 1);
});