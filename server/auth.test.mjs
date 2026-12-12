import { once } from 'node:events';
import { after, before, it } from 'node:test';
import assert from 'node:assert/strict';
import { createAuth } from './auth.mjs';

let service, listener, origin;
before(async () => {
  service = createAuth({ filename: ':memory:' });
  listener = service.app.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  origin = 'http://127.0.0.1:' + listener.address().port;
});
after(async () => {
  if (listener?.listening) await new Promise(resolve => listener.close(resolve));
  service?.close();
});

function post(route, body, cookie = '') {
  return fetch(origin + '/api/' + route, {
    method: 'POST', headers: { origin, cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

it('仅向有效会话返回示例，退出后撤销会话', async () => {
  const anonymous = await fetch(origin + '/api/session');
  assert.equal(anonymous.status, 401);
  assert.ok(!('demo' in await anonymous.json()));

  const credentials = { username: '示例测试', password: 'testing-a-new-account' };
  const registered = await post('register', credentials);
  assert.equal(registered.status, 200);
  const cookie = registered.headers.get('set-cookie').split(';')[0];
  const session = await registered.json();
  assert.equal(session.user.username, credentials.username);
  assert.ok(session.demo.name);
  assert.equal((await post('register', credentials)).status, 409);
  assert.equal((await post('login', { ...credentials, password: 'incorrect' })).status, 401);
  const restored = await fetch(origin + '/api/session', { headers: { cookie } });
  assert.deepEqual(await restored.json(), session);
  assert.equal(restored.headers.get('cache-control'), 'no-store');
  assert.equal((await post('logout', {}, cookie)).status, 204);
  assert.equal((await fetch(origin + '/api/session', { headers: { cookie } })).status, 401);
  const login = await post('login', credentials);
  assert.equal((await login.json()).user.id, session.user.id);
  assert.notEqual(login.headers.get('set-cookie').split(';')[0], cookie);
});

it('校验注册信息与请求来源', async () => {
  assert.equal((await post('register', { username: '短密码', password: 'short' })).status, 400);
  const response = await fetch(origin + '/api/logout', {
    method: 'POST', headers: { origin: 'https://other.invalid', 'Content-Type': 'application/json' }, body: '{}',
  });
  assert.equal(response.status, 403);
});
