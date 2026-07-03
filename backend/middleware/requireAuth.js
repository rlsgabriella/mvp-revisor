import { ClerkExpressRequireAuth } from '@clerk/clerk-sdk-node'

// Uso: app.get('/rota', requireAuth, handler)
// req.auth.userId estará disponível no handler após o middleware
export const requireAuth = ClerkExpressRequireAuth()
