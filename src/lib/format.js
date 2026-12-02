export function relativeDay(iso) {
  if (!iso) return 'Never'
  const d = Math.floor((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86400000)
  if (d <= 0) return 'Today'
  if (d === 1) return 'Yesterday'
  if (d < 7) return `${d} days ago`
  if (d < 14) return '1 week ago'
  if (d < 31) return `${Math.floor(d / 7)} weeks ago`
  if (d < 60) return '1 month ago'
  return `${Math.floor(d / 30)} months ago`
}
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

export const daysSince = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : Infinity)

export const label = (s = '') => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

export const money = (n) => (n == null || n === '' || isNaN(n) ? '—' : `$${Number(n).toLocaleString(undefined, { maximumFractionDigits: n < 10 ? 2 : 0 })}`)

export function costPerWear(item) {
  if (!item.price) return null
  return item.price / Math.max(1, item.timesWorn || 0)
}

export const longDate = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

export function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Good evening'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}
