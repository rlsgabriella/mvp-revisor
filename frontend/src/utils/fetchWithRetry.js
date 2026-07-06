// Tenta a requisição até `tentativas` vezes em caso de erro de rede.
// Erros HTTP (4xx/5xx) são propagados imediatamente — só erros de rede fazem retry.
export async function fetchWithRetry(url, options = {}, tentativas = 3) {
  const DELAY_MS = 1500
  let ultimoErro

  for (let i = 0; i < tentativas; i++) {
    try {
      const res = await fetch(url, options)
      return res // retorna mesmo se !res.ok — caller decide o que fazer
    } catch (err) {
      ultimoErro = err
      const ehErroDeRede = err instanceof TypeError // fetch falhou (ECONNREFUSED, offline, etc.)
      if (!ehErroDeRede || i === tentativas - 1) throw err
      await new Promise(r => setTimeout(r, DELAY_MS))
    }
  }

  throw ultimoErro
}
