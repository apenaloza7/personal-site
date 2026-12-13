/**
 * Spinning ASCII torus in the hero. Drag to fling it; it eases back to an idle spin.
 */

import { mountAscii, torusPoints, renderShape } from './ascii-core.js'

const AUTO_X = 0.45
const AUTO_Y = 0.8
const MAX_SPIN = 8

let spinImpulse = null

/**
 * Flings the hero donut. Returns false when there is no donut on the page.
 * @returns {boolean}
 */
export function spinDonut() {
	if (!spinImpulse) return false
	spinImpulse()
	return true
}

/**
 * @function initializeHeroDonut
 */
export function initializeHeroDonut() {
	const art = document.getElementById('hero-art')
	if (!art) return

	const pts = torusPoints()
	let ax = 0.6
	let ay = 0
	let vx = AUTO_X
	let vy = AUTO_Y
	let dragging = false

	spinImpulse = () => {
		vx = (Math.random() - 0.5) * 12
		vy = 30
	}

	const surface = mountAscii(art, ['', 'mid', 'accent'], {
		frame(t, dt, g) {
			if (!dragging) {
				const k = Math.min(1, dt * 1.2)
				vx += (AUTO_X - vx) * k
				vy += (AUTO_Y - vy) * k
				ax += vx * dt
				ay += vy * dt
			}
			renderShape(pts, ax, ay, g)
		},
	})

	let lastX = 0
	let lastY = 0
	let lastT = 0

	art.addEventListener('pointerdown', (e) => {
		dragging = true
		art.classList.add('is-dragging')
		art.setPointerCapture(e.pointerId)
		lastX = e.clientX
		lastY = e.clientY
		lastT = performance.now()
	})

	art.addEventListener('pointermove', (e) => {
		if (!dragging) return
		const now = performance.now()
		const dx = e.clientX - lastX
		const dy = e.clientY - lastY
		const secs = Math.max(0.008, (now - lastT) / 1000)
		ay += dx * 0.01
		ax += dy * 0.01
		vy = (dx * 0.01) / secs
		vx = (dy * 0.01) / secs
		lastX = e.clientX
		lastY = e.clientY
		lastT = now
		surface.redraw()
	})

	const endDrag = () => {
		if (!dragging) return
		dragging = false
		art.classList.remove('is-dragging')
		// a pause before release means no fling
		if (performance.now() - lastT > 80) {
			vx = 0
			vy = 0
		}
		vx = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, vx))
		vy = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, vy))
	}

	art.addEventListener('pointerup', endDrag)
	art.addEventListener('pointercancel', endDrag)
}
