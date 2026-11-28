// test/emailPolicy.test.js
// Which email addresses are refused at registration. The DNS check is tested
// with a fake resolver, so no network is needed.

const test = require('node:test');
const assert = require('node:assert/strict');

const { checkEmailRules, domainCanReceiveEmail, checkEmail, isDisposableDomain } = require('../utils/emailPolicy');

// --- Offline rules ---------------------------------------------------------
test('email: ordinary addresses pass the offline rules', () => {
  ['ikram.ullah@gmail.com', 'student123@uop.edu.pk', 'a.b+tag@outlook.com'].forEach((email) => {
    assert.equal(checkEmailRules(email).ok, true, `${email} should pass`);
  });
});

test('email: badly formed addresses are rejected', () => {
  ['', 'plainaddress', '@gmail.com', 'user@', 'user@gmail', 'user name@gmail.com', 'a@b.c', '.user@gmail.com', 'us..er@gmail.com'].forEach(
    (email) => {
      const result = checkEmailRules(email);
      assert.equal(result.ok, false, `${email} should be rejected`);
      assert.match(result.message, /valid email/);
    }
  );
});

test('email: reserved example and test domains are rejected', () => {
  ['someone@example.com', 'someone@test.com', 'someone@demo.sbds.invalid', 'someone@site.test', 'x@y.local'].forEach((email) => {
    const result = checkEmailRules(email);
    assert.equal(result.ok, false, `${email} should be rejected`);
    assert.match(result.message, /real email address/);
  });
});

test('email: disposable inbox services are rejected, including subdomains', () => {
  ['x@mailinator.com', 'x@YOPMAIL.com', 'x@guerrillamail.com', 'x@sub.mailinator.com'].forEach((email) => {
    const result = checkEmailRules(email);
    assert.equal(result.ok, false, `${email} should be rejected`);
    assert.match(result.message, /Disposable/);
  });
  assert.equal(isDisposableDomain('gmail.com'), false);
  assert.equal(isDisposableDomain('notmailinator.com'), false);
});

test('email: a very long address is rejected', () => {
  assert.equal(checkEmailRules(`${'a'.repeat(70)}@gmail.com`).ok, false);
});

// --- DNS check (with a fake resolver) -------------------------------------
const notFound = () => Object.assign(new Error('not found'), { code: 'ENOTFOUND' });
const noData = () => Object.assign(new Error('no data'), { code: 'ENODATA' });

test('dns: a domain with mail servers can receive email', async () => {
  const resolver = { resolveMx: async () => [{ exchange: 'mx.example.net', priority: 10 }], resolve4: async () => [] };
  assert.equal(await domainCanReceiveEmail('gmail.com', { resolver }), true);
});

test('dns: with no MX record, an A record is enough', async () => {
  const resolver = {
    resolveMx: async () => {
      throw noData();
    },
    resolve4: async () => ['93.184.216.34']
  };
  assert.equal(await domainCanReceiveEmail('small-site.org', { resolver }), true);
});

test('dns: a domain that does not exist cannot receive email', async () => {
  const resolver = {
    resolveMx: async () => {
      throw notFound();
    },
    resolve4: async () => {
      throw notFound();
    }
  };
  assert.equal(await domainCanReceiveEmail('qwertyuiop-not-real.com', { resolver }), false);
});

test('dns: a DNS outage does not block registration (fails open)', async () => {
  const outage = () => Object.assign(new Error('server failure'), { code: 'ESERVFAIL' });
  const resolver = {
    resolveMx: async () => {
      throw outage();
    },
    resolve4: async () => {
      throw outage();
    }
  };
  assert.equal(await domainCanReceiveEmail('gmail.com', { resolver }), true);
});

test('dns: a slow lookup times out and fails open', async () => {
  const never = () => new Promise(() => {});
  const resolver = { resolveMx: never, resolve4: never };
  assert.equal(await domainCanReceiveEmail('slow.example', { resolver, timeoutMs: 30 }), true);
});

// --- Full check --------------------------------------------------------------
test('checkEmail: offline failures never reach DNS', async () => {
  let called = false;
  const resolver = {
    resolveMx: async () => {
      called = true;
      return [];
    },
    resolve4: async () => []
  };
  const result = await checkEmail('x@mailinator.com', { resolver });
  assert.equal(result.ok, false);
  assert.equal(called, false);
});

test('checkEmail: an unknown domain is refused with a spelling hint', async () => {
  const resolver = {
    resolveMx: async () => {
      throw notFound();
    },
    resolve4: async () => {
      throw notFound();
    }
  };
  const result = await checkEmail('student@gmial-typo-xyz.com', { resolver });
  assert.equal(result.ok, false);
  assert.match(result.message, /spelling/);
});

test('checkEmail: a good address on a working domain is accepted', async () => {
  const resolver = { resolveMx: async () => [{ exchange: 'mx.gmail.com', priority: 5 }], resolve4: async () => [] };
  assert.deepEqual(await checkEmail('student@gmail.com', { resolver }), { ok: true });
});
