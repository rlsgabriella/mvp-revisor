import { PrismaClient } from '@prisma/client'

// Instanciar uma vez só — cada new PrismaClient() abre uma pool de conexões
export const prisma = new PrismaClient()
