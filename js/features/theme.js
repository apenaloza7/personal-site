/**
 * Light / dark theme. The initial theme is set by an inline script in <head>
 * (so there is no flash); this module handles switching and persistence.
 * Dark is the default; "auto" follows the OS setting.
 */

import { reducedMotion } from './ascii/ascii-core.js'

const STORAGE_KEY = 'theme'
const DEFAULT_PREF = 'dark'
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')

/**
 * @returns {'light'|'dark'|'auto'} the stored preference
 */
export function getThemePreference() {
	try {
		const stored = localStorage.getItem(STORAGE_KEY)
		if (stored === 'light' || stored === 'dark' || stored === 'auto') return stored
	} catch (_) { /* storage blocked */ }
	return DEFAULT_PREF
}

/**
 * @returns {'light'|'dark'} the theme currently shown
 */
export function getActiveTheme() {
	return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

function resolve(pref) {
	if (pref === 'light' || pref === 'dark') return pref
	return darkQuery.matches ? 'dark' : 'light'
}

/**
 * Switches the page theme, with a circular reveal from (x, y) where supported.
 * @param {'light'|'dark'} theme
 * @param {{x: number, y: number}} [origin]
 */
function applyTheme(theme, origin) {
	if (theme === getActiveTheme()) return
	const swap = () => { document.documentElement.dataset.theme = theme }

	if (!document.startViewTransition || reducedMotion) {
		swap()
		return
	}

	const x = origin ? origin.x : window.innerWidth - 40
	const y = origin ? origin.y : 30
	const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
	const transition = document.startViewTransition(swap)
	transition.ready.then(() => {
		document.documentElement.animate(
			{ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
			{ duration: 550, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' },
		)
	}).catch(() => {})
}

/**
 * Stores a preference and applies it.
 * @param {'light'|'dark'|'auto'} pref
 * @param {{x: number, y: number}} [origin]
 */
export function setThemePreference(pref, origin) {
	try {
		localStorage.setItem(STORAGE_KEY, pref)
	} catch (_) { /* storage blocked */ }
	applyTheme(resolve(pref), origin)
}

/**
 * Wires the nav toggle button and follows the OS setting while on "auto".
 * @function initializeTheme
 */
export function initializeTheme() {
	const btn = document.getElementById('theme-toggle-btn')
	if (btn) {
		const sync = () => btn.setAttribute('aria-pressed', String(getActiveTheme() === 'dark'))
		sync()
		new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

		btn.addEventListener('click', () => {
			const rect = btn.getBoundingClientRect()
			const next = getActiveTheme() === 'dark' ? 'light' : 'dark'
			setThemePreference(next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
		})
	}

	darkQuery.addEventListener('change', () => {
		if (getThemePreference() === 'auto') applyTheme(resolve('auto'))
	})
}
