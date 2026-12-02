import assert from 'node:assert/strict'
import { test } from 'node:test'
import app from '../src/index.ts'

const env = { API_TOKEN: crypto.randomUUID() }
const bearer = `Bearer ${env.API_TOKEN}`

async function get(path: string, authorization: string | null = bearer) {
  const headers = new Headers()
  if (authorization !== null) {
    headers.set('Authorization', authorization)
  }
  return app.fetch(new Request(`https://example.test${path}`, { headers }), env)
}

async function readJson(response: Response, status: number): Promise<unknown> {
  assert.equal(response.status, status)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.match(response.headers.get('content-type') ?? '', /^application\/json\b/)
  return response.json()
}

async function assertError(response: Response, status: number, code: string) {
  const body = await readJson(response, status)
  assert.ok(body && typeof body === 'object' && 'error' in body)
  const { error } = body
  assert.ok(error && typeof error === 'object' && 'message' in error)
  assert.ok(typeof error.message === 'string')
  assert.match(error.message, /\S/)
  assert.deepEqual(body, { error: { code, message: error.message } })
}

test('returns the quantity for an in-stock product', async () => {
  const response = await get('/v1/stock/COF-001')
  assert.deepEqual(await readJson(response, 200), {
    sku: 'COF-001',
    name: 'Red Brick',
    quantity: 12,
  })
})

test('returns zero for an out-of-stock product', async () => {
  const response = await get('/v1/stock/COF-002')
  assert.deepEqual(await readJson(response, 200), {
    sku: 'COF-002',
    name: 'Decaf Espresso',
    quantity: 0,
  })
})

test('returns the status of an accessible order', async () => {
  const response = await get('/v1/orders/DEMO-1001')
  assert.deepEqual(await readJson(response, 200), { id: 'DEMO-1001', status: 'shipped' })
})

test('rejects a malformed SKU', async () => {
  await assertError(await get('/v1/stock/COF-01'), 400, 'INVALID_IDENTIFIER')
})

test('rejects a malformed order ID', async () => {
  await assertError(await get('/v1/orders/ORD-1001'), 400, 'INVALID_IDENTIFIER')
})

test('returns not found for a valid unknown SKU', async () => {
  await assertError(await get('/v1/stock/COF-999'), 404, 'NOT_FOUND')
})

test('returns not found for a valid unknown order ID', async () => {
  await assertError(await get('/v1/orders/DEMO-9999'), 404, 'NOT_FOUND')
})

test('denies access to the restricted order', async () => {
  await assertError(await get('/v1/orders/DEMO-1010'), 403, 'FORBIDDEN')
})

const protectedPaths = ['/v1/stock/COF-01', '/v1/orders/DEMO-1010']

for (const path of protectedPaths) {
  test(`authenticates before handling ${path}`, async () => {
    const invalidCredentials = [null, `Bearer ${crypto.randomUUID()}`, 'Bearer invalid token']
    for (const authorization of invalidCredentials) {
      const response = await get(path, authorization)
      await assertError(response, 401, 'UNAUTHORIZED')
      assert.equal(response.headers.get('www-authenticate'), 'Bearer')
    }
  })
}

for (const path of ['/v1/stock/COF-001', '/v1/orders/DEMO-1001']) {
  test(`fails closed without API_TOKEN for ${path}`, async () => {
    const request = new Request(`https://example.test${path}`, {
      headers: { Authorization: bearer },
    })
    await assertError(await app.fetch(request, {}), 503, 'SERVICE_UNAVAILABLE')
  })
}

test('returns JSON for an unmatched route', async () => {
  await assertError(await get('/v1/customers/DEMO-1001', null), 404, 'NOT_FOUND')
})
