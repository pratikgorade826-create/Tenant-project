const assert = require('assert');
const resolveSubdomain = require('../utils/resolveSubdomain');

// Valid tenant subdomains
assert.strictEqual(resolveSubdomain('company-a.localhost:5000'), 'company-a');
assert.strictEqual(resolveSubdomain('company-b.localhost'), 'company-b');
assert.strictEqual(resolveSubdomain('COMPANY-A.lvh.me:5000'), 'company-a');

// Invalid / root / www hosts should return null
assert.strictEqual(resolveSubdomain('localhost:5000'), null);
assert.strictEqual(resolveSubdomain('www.localhost:5000'), null);
assert.strictEqual(resolveSubdomain(''), null);

console.log('All resolveSubdomain unit tests passed!');