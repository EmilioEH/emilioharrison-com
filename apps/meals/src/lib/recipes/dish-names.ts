const JOINERS = /\s(?:with|and|in|on|over|from|for|w\/)\s|\s*[,:;(&+]|\s[-–—]\s/i

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean)

/** "Skillet Lemon Herb Chicken Thighs with Potatoes" becomes "Chicken Thighs". */
export function shortDishName(title: string): string {
  const all = words(title)
  if (all.length <= 3) return all.join(' ')
  const main = words(title.split(JOINERS)[0])
  // "Mac & Cheese Bake Supper" would be left with "Mac", which says too little.
  return main.length >= 2 ? main.slice(-2).join(' ') : all.slice(0, 3).join(' ')
}

/**
 * Short names for a week's dinners. Two dinners that would end up with the same short name keep
 * their full names, so it's always clear which one is meant.
 */
export function shortDishNames(titles: readonly string[]): (title: string) => string {
  const owner = new Map<string, string | null>()
  for (const title of new Set(titles)) {
    const name = shortDishName(title).toLowerCase()
    owner.set(name, owner.has(name) ? null : title)
  }
  return (title) => {
    const name = shortDishName(title)
    return owner.get(name.toLowerCase()) === title ? name : title
  }
}
