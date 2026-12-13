/**
 * Faint dot lattice behind the hero. Dots near the cursor brighten and get
 * pushed away; clicking sends out a shockwave ring.
 */

import { mountAscii } from './ascii-core.js'

const STEP_X = 4 // columns between dots
const STEP_Y = 2 // rows between dots
const RADIUS = 110 // px of cursor influence
const PUSH = 18 // px of max displacement
const RING_SPEED = 520 // px per second
const RING_WIDTH = 34
const RING_LIFE = 1.6 // seconds
const GLYPHS = ['·', ':', '+', '*']
const HOLE = 0.55 // clear radius around the donut, as a fraction of its box's smaller side
const HOLE_EDGE = 28 // px over which dots thin out at the hole's rim

/**
 * @function initializeHeroField
 */
export function initializeHeroField() {
	const field = document.getElementById('hero-field')
	const hero = document.getElementById('hero')
	const donut = document.getElementById('hero-art')
	if (!field || !hero) return

	// donut center and clear radius, in px relative to the field
	const hole = { x: 0, y: 0, r: 0 }
	function measureHole() {
		if (!donut) return
		const f = field.getBoundingClientRect()
		const d = donut.getBoundingClientRect()
		hole.x = d.left - f.left + d.width / 2
		hole.y = d.top - f.top + d.height / 2
		hole.r = Math.min(d.width, d.height) * HOLE
	}
	measureHole()
	new ResizeObserver(measureHole).observe(hero)

	let hover = 0
	let now = 0
	const rings = []

	mountAscii(field, ['', 'mid', 'accent'], {
		frame(t, dt, g) {
			now = t
			g.chars.fill(' ')
			g.layer.fill(255)

			const p = g.pointer
			hover += ((p.inside ? 1 : 0) - hover) * Math.min(1, dt * 4)
			const px = p.x * g.cw
			const py = p.y * g.ch

			for (let i = rings.length - 1; i >= 0; i--) {
				if (t - rings[i].t0 > RING_LIFE) rings.splice(i, 1)
			}

			for (let r = 0; r < g.rows; r += STEP_Y) {
				// offset every other lattice row for a woven look
				const shift = (r / STEP_Y) % 2 ? STEP_X / 2 : 0
				for (let c = shift; c < g.cols; c += STEP_X) {
					const bx = (c + 0.5) * g.cw
					const by = (r + 0.5) * g.ch

					// leave the donut on clean ground: no dots inside the hole, a ragged fade at its rim
					if (hole.r) {
						const rim = Math.hypot(bx - hole.x, by - hole.y) - hole.r
						if (rim < 0) continue
						if (rim < HOLE_EDGE && ((c * 7 + r * 13) % HOLE_EDGE) > rim) continue
					}
					let ox = 0
					let oy = 0
					let energy = 0

					if (hover > 0.01) {
						const dx = bx - px
						const dy = by - py
						const d = Math.hypot(dx, dy) || 1
						const f = hover * Math.exp(-(d * d) / (RADIUS * RADIUS))
						ox += (dx / d) * PUSH * f
						oy += (dy / d) * PUSH * f
						energy += f
					}

					for (const ring of rings) {
						const age = t - ring.t0
						const dx = bx - ring.x
						const dy = by - ring.y
						const d = Math.hypot(dx, dy) || 1
						const band = (d - age * RING_SPEED) / RING_WIDTH
						const f = Math.exp(-band * band) * (1 - age / RING_LIFE)
						ox += (dx / d) * PUSH * 0.8 * f
						oy += (dy / d) * PUSH * 0.8 * f
						energy += f
					}

					const cc = Math.round((bx + ox) / g.cw - 0.5)
					const rr = Math.round((by + oy) / g.ch - 0.5)
					if (cc < 0 || cc >= g.cols || rr < 0 || rr >= g.rows) continue

					const level = Math.min(GLYPHS.length - 1, Math.floor(energy * GLYPHS.length * 1.1))
					const layer = level === 0 ? 0 : level < 3 ? 1 : 2
					const idx = rr * g.cols + cc
					// two dots pushed into one cell: keep the brighter
					if (g.layer[idx] !== 255 && g.layer[idx] >= layer) continue
					g.chars[idx] = GLYPHS[level]
					g.layer[idx] = layer
				}
			}
		},
	})

	hero.addEventListener('pointerdown', (e) => {
		if (e.target.closest('a, button')) return
		const rect = field.getBoundingClientRect()
		rings.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, t0: now })
	})
}
