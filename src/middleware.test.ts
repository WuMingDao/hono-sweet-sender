import { describe, it, expect } from 'vitest'
import { Hono } from 'hono'
import { sweetSender } from './middleware.js'

describe('sweetSender middleware', () => {
  const app = new Hono()
  
  app.use(sweetSender)

  app.get('/plain', (c) => {
    return c.contentType('text/plain').send('hello')
  })

  app.get('/json', (c) => {
    return c.contentType('application/json').send('{"key":"value"}')
  })

  app.get('/custom-status', (c) => {
    return c.contentType('text/plain').send('created', 201)
  })

  app.get('/custom-headers', (c) => {
    return c.contentType('text/plain').send('ok', 200, { 'x-custom': 'header' })
  })

  app.get('/js', (c) => {
    return c.js('console.log("hello")')
  })

  app.get('/js-body-init', (c) => {
    return c.js(new TextEncoder().encode('const x = 1'))
  })

  describe('c.contentType().send()', () => {
    it('should send plain text with correct Content-Type', async () => {
      const res = await app.request('/plain')
      expect(res.status).toBe(200)
      expect(res.headers.get('Content-Type')).toBe('text/plain')
      const body = await res.text()
      expect(body).toBe('hello')
    })

    it('should send json with correct Content-Type', async () => {
      const res = await app.request('/json')
      expect(res.status).toBe(200)
      expect(res.headers.get('Content-Type')).toBe('application/json')
      const body = await res.text()
      expect(body).toBe('{"key":"value"}')
    })

    it('should return custom status code', async () => {
      const res = await app.request('/custom-status')
      expect(res.status).toBe(201)
      expect(await res.text()).toBe('created')
    })

    it('should include custom headers', async () => {
      const res = await app.request('/custom-headers')
      expect(res.status).toBe(200)
      expect(res.headers.get('x-custom')).toBe('header')
      expect(res.headers.get('Content-Type')).toBe('text/plain')
    })

    it('should default status to 200', async () => {
      const res = await app.request('/plain')
      expect(res.status).toBe(200)
    })

    it('should handle empty headers default', async () => {
      const res = await app.request('/plain')
      expect(res.headers.get('x-nonexistent')).toBeNull()
    })
  })

  describe('c.js()', () => {
    it('should send JavaScript with application/javascript Content-Type', async () => {
      const res = await app.request('/js')
      expect(res.status).toBe(200)
      expect(res.headers.get('Content-Type')).toBe('application/javascript')
      const body = await res.text()
      expect(body).toBe('console.log("hello")')
    })

    it('should send JavaScript with default status 200', async () => {
      const res = await app.request('/js')
      expect(res.status).toBe(200)
    })

    it('should handle BodyInit (Uint8Array) as input', async () => {
      const res = await app.request('/js-body-init')
      expect(res.status).toBe(200)
      expect(res.headers.get('Content-Type')).toBe('application/javascript')
      const body = await res.text()
      expect(body).toBe('const x = 1')
    })
  })

  describe('chaining next() callback', () => {
    it('should allow next middleware to execute', async () => {
      const chainedApp = new Hono()
      let called = false

      chainedApp.use(sweetSender)
      chainedApp.use(async (_c, next) => {
        called = true
        await next()
      })

      chainedApp.get('/test', (c) => {
        return c.js('ok')
      })

      const res = await chainedApp.request('/test')
      expect(res.status).toBe(200)
      expect(called).toBe(true)
    })
  })
})
