// Read-only regression tests against the generated frontend. No network, no user data.
// Run: node --test tests/regression.test.cjs
// Known failures on the baseline are intentional; fix canonical source and regenerate.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => readFileSync(path.join(__dirname, '..', name), 'utf8');
function nextDueFrom(name) {
  const match = read(name).match(/^function nextDue\(d,ev\)\{[^\r\n]+\}/m);
  assert.ok(match, name + ': nextDue changed; update the extraction to match canonical implementation');
  const dkey = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  return vm.runInNewContext(match[0] + '\nnextDue', {dkey});
}
for (const name of ['qirsh.html', 'index.html']) {
  test(name + ': weekly obligation advances seven days', () => {
    assert.equal(nextDueFrom(name)('2027-01-31','w'), '2027-02-07');
  });
  test(name + ': monthly obligation does not skip February', () => {
    assert.equal(nextDueFrom(name)('2027-01-31','m'), '2027-02-28');
  });
  test(name + ': monthly obligation handles leap year', () => {
    assert.equal(nextDueFrom(name)('2028-01-31','m'), '2028-02-29');
  });
}
function pendingAfterAck({PEND,ks,LOG,rows,SET}) {
  const match = read('luqma.html').match(/PEND=PEND\.filter\(x=>!ks\.includes\(x\)[^;]+\);/);
  assert.ok(match, 'Luqma sync acknowledgement changed; update the extraction to match canonical implementation');
  return Array.from(vm.runInNewContext(match[0] + '\nPEND', {PEND,ks,LOG,rows,SET}));
}
function fixture(settingsVersion, dayVersion) {
  return {PEND:['settings','2026-11-28'],ks:['settings','2026-11-28'],
    LOG:{'2026-11-28':{u:dayVersion}}, SET:{u:settingsVersion},
    rows:[{d:'settings',u:10},{d:'d2026-11-28',u:10}]};
}
test('Luqma: acknowledged unchanged settings and day leave outbox', () => {
  assert.deepEqual(pendingAfterAck(fixture(10,10)), []);
});
test('Luqma: newer day edit stays pending', () => {
  assert.deepEqual(pendingAfterAck(fixture(10,11)), ['2026-11-28']);
});
test('Luqma: newer settings edit stays pending', () => {
  assert.deepEqual(pendingAfterAck(fixture(11,10)), ['settings']);
});
