import { Hono, type MiddlewareHandler } from 'hono'
import { bearerAuth } from 'hono/bearer-auth'
import { HTTPException } from 'hono/http-exception'
import { orders, products } from './fixtures.ts'

type ApiEnv = {
  Bindings: { API_TOKEN?: string }
}

type ErrorCode =
  | 'INVALID_IDENTIFIER'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR'

const app = new Hono<ApiEnv>()

function errorBody(code: ErrorCode, message: string) {
  return { error: { code, message } }
}

const authenticate: MiddlewareHandler<ApiEnv> = async (c, next) => {
  const token = c.env?.API_TOKEN
  if (!token?.trim()) {
    return c.json(errorBody('SERVICE_UNAVAILABLE', 'The API is unavailable.'), 503)
  }

  try {
    await bearerAuth<ApiEnv>({ token })(c, next)
  } catch (error) {
    // Hono uses 400 for malformed authorization headers.
    if (error instanceof HTTPException && (error.status === 400 || error.status === 401)) {
      return c.json(errorBody('UNAUTHORIZED', 'A valid bearer token is required.'), 401, {
        'WWW-Authenticate': 'Bearer',
      })
    }
    throw error
  }
}

app.use('*', async (c, next) => {
  c.header('Cache-Control', 'no-store')
  await next()
})

app.get('/health', (c) => c.json({ status: 'ok' }))

app.get('/v1/stock/:sku', authenticate, (c) => {
  const sku = c.req.param('sku')
  if (!/^COF-[0-9]{3}$/.test(sku)) {
    return c.json(errorBody('INVALID_IDENTIFIER', 'Use a SKU in the format COF-001.'), 400)
  }

  const product = products.find((product) => product.sku === sku)
  if (!product) {
    return c.json(errorBody('NOT_FOUND', 'Product not found.'), 404)
  }
  return c.json(product)
})

app.get('/v1/orders/:id', authenticate, (c) => {
  const id = c.req.param('id')
  if (!/^DEMO-[0-9]{4}$/.test(id)) {
    return c.json(errorBody('INVALID_IDENTIFIER', 'Use an order ID in the format DEMO-1001.'), 400)
  }

  const order = orders.find((order) => order.id === id)
  if (!order) {
    return c.json(errorBody('NOT_FOUND', 'Order not found.'), 404)
  }
  if (order.access === 'restricted') {
    return c.json(errorBody('FORBIDDEN', 'The demo key cannot access this order.'), 403)
  }
  return c.json({ id: order.id, status: order.status })
})

app.notFound((c) => c.json(errorBody('NOT_FOUND', 'Route not found.'), 404))
app.onError((_error, c) => c.json(errorBody('INTERNAL_ERROR', 'Internal server error.'), 500))

export default app
