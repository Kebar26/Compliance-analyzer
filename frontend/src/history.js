// Recent analyses are kept in the browser only (localStorage). Nothing is stored on the server.
const KEY = 'uae-compliance-history-v1'
const MAX = 8

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}

export function saveToHistory(result) {
  try {
    const entry = { id: String(Date.now()), result }
    const next = [entry, ...loadHistory()].slice(0, MAX)
    localStorage.setItem(KEY, JSON.stringify(next))
    return next
  } catch {
    return loadHistory()
  }
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}
