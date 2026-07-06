import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

// PRIMEIRO import em index.js — popula process.env antes de qualquer módulo de serviço.
// Aponta explicitamente para backend/.env via __dirname, independente de onde o processo
// foi iniciado (raiz ou backend/).
const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(__dirname, '.env') })
