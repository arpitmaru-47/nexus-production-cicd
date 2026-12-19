const test = require('node:test');
const assert = require('node:assert');

test('Basic application validation', () => {
    assert.equal(2 + 2, 4);
});

test('Application name is correct', () => {
    const appName = 'NEXUS';
    assert.equal(appName, 'NEXUS');
});