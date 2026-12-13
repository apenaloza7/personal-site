/**
 * Floating ASCII "glyph" that follows the cursor over project rows.
 * Each project gets its own pattern, seeded by its name.
 */

import { reducedMotion } from './ascii-core.js'

const COLS = 26
const ROWS = 9
const RAMP = ' .:-=+*#%@'
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)')

function hashString(str) {
	let h = 2166136261
	for (let i = 0; i < str.length; i++) {
		h ^= str.charCodeAt(i)
		h = Math.imul(h, 16777619)
	}
	return h >>> 0
}

function mulberry32(seed) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

/**
 * A few seeded waves, mirrored left/right so every project reads as an emblem.
 * @param {string} name
 */
function makePattern(name) {
	const rand = mulberry32(hashString(name))
	const waves = Array.from({ length: 3 }, () => ({
		fx: 0.15 + rand() * 0.5,
		fy: 0.2 + rand() * 0.7,
		phase: rand() * Math.PI * 2,
		speed: 0.6 + rand() * 1.4,
		radial: rand() < 0.4,
	}))

	return (t) => {
		let html = ''
		const half = COLS / 2
		for (let r = 0; r < ROWS; r++) {
			for (let c = 0; c < COLS; c++) {
				const x = Math.abs(c - half + 0.5)
				const y = (r - ROWS / 2 + 0.5) * 2
				let v = 0
				for (const w of waves) {
					v += w.radial
						? Math.sin(Math.hypot(x * w.fx, y * w.fy) * 2 - t * w.speed + w.phase)
						: Math.sin(x * w.fx + y * w.fy - t * w.speed + w.phase)
				}
				v = (v / waves.length + 1) / 2
				const idx = Math.max(0, Math.min(RAMP.length - 1, Math.floor(v * RAMP.length)))
				const ch = RAMP[idx]
				html += idx >= RAMP.length - 2 ? `<b>${ch}</b>` : ch
			}
			html += '\n'
		}
		return html
	}
}

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/**
 * Shows the preview while hovering a .list-row inside list.
 * @param {HTMLElement} list
 * @param {(row: HTMLElement) => string} getName
 */
export function attachAsciiPreview(list, getName) {
	if (!list) return

	const box = document.createElement('div')
	box.className = 'ascii-preview'
	box.setAttribute('aria-hidden', 'true')
	box.innerHTML = '<pre class="ascii-preview-art"></pre><div class="ascii-preview-label"></div>'
	document.body.appendChild(box)
	const art = box.querySelector('.ascii-preview-art')
	const label = box.querySelector('.ascii-preview-label')

	let pattern = null
	let raf = 0
	let t = 0
	let last = 0

	function loop(now) {
		t += Math.min(0.05, (now - last) / 1000)
		last = now
		art.innerHTML = pattern(t)
		raf = requestAnimationFrame(loop)
	}

	function show(row) {
		const name = getName(row)
		pattern = makePattern(name)
		label.textContent = `~/projects/${slug(name)}`
		art.innerHTML = pattern(0)
		box.classList.add('is-visible')
		if (!reducedMotion && !raf) {
			last = performance.now()
			raf = requestAnimationFrame(loop)
		}
	}

	function hide() {
		box.classList.remove('is-visible')
		cancelAnimationFrame(raf)
		raf = 0
	}

	function place(e) {
		const pad = 18
		const w = box.offsetWidth
		const h = box.offsetHeight
		let x = e.clientX + pad
		let y = e.clientY + pad
		if (x + w > window.innerWidth - 8) x = e.clientX - w - pad
		if (y + h > window.innerHeight - 8) y = e.clientY - h - pad
		box.style.transform = `translate(${x}px, ${y}px)`
	}

	list.addEventListener('pointerover', (e) => {
		if (!canHover.matches || e.pointerType !== 'mouse') return
		const row = e.target.closest('.list-row')
		const from = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.list-row') : null
		if (!row || row === from) return
		show(row)
		place(e)
	})

	list.addEventListener('pointermove', (e) => {
		if (box.classList.contains('is-visible')) place(e)
	})

	list.addEventListener('pointerout', (e) => {
		const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.list-row') : null
		if (!to || !list.contains(to)) hide()
	})

	window.addEventListener('scroll', hide, { passive: true })
}
