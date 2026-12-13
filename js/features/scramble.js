/**
 * Text "decode" effect: characters resolve left to right out of ASCII shade glyphs.
 */

import { reducedMotion } from './ascii/ascii-core.js'

const GLYPHS = '.,-~:;=!*#$@'
const SWAP_MS = 45
const running = new WeakMap()

/**
 * Scrambles el's text and resolves it back. Only use on text-only elements.
 * @param {HTMLElement} el
 * @param {{ duration?: number, glyphs?: string }} [opts]
 */
export function scramble(el, { duration = 700, glyphs = GLYPHS } = {}) {
	if (!el || reducedMotion) return
	if (el.children.length) return

	const final = el.dataset.scrambleText || el.textContent
	if (!final.trim()) return
	el.dataset.scrambleText = final
	if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', final)

	const prev = running.get(el)
	if (prev) cancelAnimationFrame(prev)

	const letters = Array.from(final)
	const n = letters.length
	// each character resolves at its own moment, roughly left to right
	const resolveAt = letters.map((_, i) => (i / n) * 0.6 + Math.random() * 0.4)
	const noise = letters.map(() => glyphs[(Math.random() * glyphs.length) | 0])

	// glyphs are narrower than letters in proportional fonts: hold the height so lines don't jump
	el.style.minHeight = `${el.getBoundingClientRect().height}px`

	const start = performance.now()
	let lastSwap = start

	function tick(now) {
		const p = Math.min(1, (now - start) / duration)
		if (now - lastSwap > SWAP_MS) {
			lastSwap = now
			for (let i = 0; i < n; i++) noise[i] = glyphs[(Math.random() * glyphs.length) | 0]
		}

		let out = ''
		for (let i = 0; i < n; i++) {
			const ch = letters[i]
			out += ch === ' ' || p >= resolveAt[i] ? ch : noise[i]
		}
		el.textContent = out

		if (p < 1) {
			running.set(el, requestAnimationFrame(tick))
		} else {
			el.textContent = final
			el.style.minHeight = ''
			running.delete(el)
		}
	}

	running.set(el, requestAnimationFrame(tick))
}

/**
 * Section labels decode when scrolled into view; logo and nav links on hover.
 * @function initializeScramble
 */
export function initializeScramble() {
	if (reducedMotion) return

	const io = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			if (!entry.isIntersecting) return
			io.unobserve(entry.target)
			scramble(entry.target, { duration: 650 })
		})
	}, { threshold: 0.6 })
	document.querySelectorAll('.section-label').forEach((el) => io.observe(el))

	document.querySelectorAll('.site-logo, .nav-link').forEach((el) => {
		el.addEventListener('pointerenter', () => scramble(el, { duration: 380 }))
	})
}
