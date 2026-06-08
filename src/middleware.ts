import { createMiddleware } from 'hono/factory'
import type { MiddlewareHandler } from 'hono'

type SendBody = BodyInit | string
type SendHeaders = Record<string, string>

interface ContentTypeSender {
  send(body: SendBody, status?: number, headers?: SendHeaders): Response
}

// Extend Hono's Context type for users who want type safety
declare module 'hono' {
  interface Context {
    contentType: (type: string) => ContentTypeSender
    js: (body: SendBody) => Response
  }
}

export const sweetSender: MiddlewareHandler = createMiddleware(async (c, next) => {
  c.contentType = (type: string): ContentTypeSender => {
    return {
      send: (body: SendBody, status = 200, headers: SendHeaders = {}) => {
        return new Response(body, {
          status,
          headers: {
            'Content-Type': type,
            ...headers,
          },
        })
      },
    }
  }

  c.js = (body: SendBody): Response => {
    return c.contentType('application/javascript').send(body)
  }

  await next()
})
