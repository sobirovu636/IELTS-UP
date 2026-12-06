// Backup AI providers. Each is enabled only if its key env var is set.
// Most are OpenAI-compatible, so one streaming adapter covers them.

const env = process.env

export const providers = [
  { name: 'groq', key: 'GROQ_API_KEY', url: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile' },
  { name: 'nvidia', key: 'NVIDIA_API_KEY', url: 'https://integrate.api.nvidia.com/v1/chat/completions', model: 'meta/llama-3.3-70b-instruct' },
  { name: 'mistral', key: 'MISTRAL_API_KEY', url: 'https://api.mistral.ai/v1/chat/completions', model: 'mistral-small-latest' },
  { name: 'openrouter', key: 'OPENROUTER_API_KEY', url: 'https://openrouter.ai/api/v1/chat/completions', model: 'meta-llama/llama-3.3-70b-instruct:free' },
  { name: 'sambanova', key: 'SAMBANOVA_API_KEY', url: 'https://api.sambanova.ai/v1/chat/completions', model: 'Meta-Llama-3.3-70B-Instruct' },
  {
    name: 'cloudflare',
    key: 'CLOUDFLARE_API_TOKEN',
    get url() {
      return `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`
    },
    model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    extra: 'CLOUDFLARE_ACCOUNT_ID',
  },
].map((p) => ({ ...p, model: env[`${p.name.toUpperCase()}_MODEL`] || p.model }))

export const enabledBackups = () => providers.filter((p) => env[p.key] && (!p.extra || env[p.extra]))

// messages: [{role:'system'|'user'|'assistant', content}]
// Yields text chunks.
export async function* streamOpenAI(p, messages, signal) {
  const res = await fetch(p.url, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${env[p.key]}` },
    body: JSON.stringify({ model: p.model, messages, stream: true, temperature: 0.4 }),
  })
  if (!res.ok || !res.body) throw Object.assign(new Error(`${p.name} HTTP ${res.status}`), { status: res.status })
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let i
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim()
      buf = buf.slice(i + 1)
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (data === '[DONE]') return
      try {
        const t = JSON.parse(data).choices?.[0]?.delta?.content
        if (t) yield t
      } catch {
        /* partial line */
      }
    }
  }
}
