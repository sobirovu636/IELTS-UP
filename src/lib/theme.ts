export type Theme = 'light' | 'dark' | 'system'
export function applyTheme(t: Theme) {
  localStorage.setItem('ieltsup.theme', t)
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}
