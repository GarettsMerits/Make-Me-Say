import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reportedVisitorAddress } from './VisitorAddress.js';

describe('reportedVisitorAddress', () => {
  it('uses the address Cloudflare reports', () => {
    assert.equal(reportedVisitorAddress('203.0.113.8', '10.0.0.2'), '203.0.113.8');
  });

  it('uses the first address when Cloudflare sends a list', () => {
    assert.equal(reportedVisitorAddress('2001:db8::1, 10.0.0.2', '10.0.0.2'), '2001:db8::1');
  });

  it('keeps the socket address when the header is missing or not an address', () => {
    assert.equal(reportedVisitorAddress(undefined, '10.0.0.2'), '10.0.0.2');
    assert.equal(reportedVisitorAddress('not an address', '10.0.0.2'), '10.0.0.2');
    assert.equal(reportedVisitorAddress('', ''), 'unknown');
  });
});
