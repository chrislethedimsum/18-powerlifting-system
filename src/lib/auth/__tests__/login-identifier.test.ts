import assert from 'node:assert/strict';
import test from 'node:test';
import { getLoginEmail } from '../login-identifier.ts';

test('Username login uses the provisioned Auth address without changing email accounts', () => {
  assert.equal(getLoginEmail('  Example_Coach  '), 'example_coach@accounts.18powerlifting.invalid');
  assert.equal(getLoginEmail('  Hunter@Example.com  '), 'hunter@example.com');
});

test('Invalid or empty usernames cannot become provisioned account addresses', () => {
  for (const identifier of ['', '  ', 'two words', 'a/b', '.coach', 'x'.repeat(65)]) {
    assert.equal(getLoginEmail(identifier), null, identifier);
  }
});
