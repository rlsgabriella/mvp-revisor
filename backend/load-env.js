import dotenv from 'dotenv'
import { fileURLToPath } from 'url'

// Carrega o .env da raiz do monorepo (mvp-revisor/.env).
// Este módulo deve ser o PRIMEIRO import em index.js para que
// process.env esteja populado quando os demais módulos forem avaliados.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) })
