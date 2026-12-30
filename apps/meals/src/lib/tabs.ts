import { base } from '$app/paths'

const TABS = [
  { icon: 'recipes', label: 'Recipes', href: `${base}/` },
  { icon: 'plan', label: 'Plan', href: `${base}/plan` },
  { icon: 'shop', label: 'Shop', href: `${base}/shop` },
] as const

function isOpen(href: string, pathname: string): boolean {
  if (href === `${base}/`) return pathname === base || pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export const tabsFor = (pathname: string) =>
  TABS.map((tab) => ({ ...tab, open: isOpen(tab.href, pathname) }))
