/**
 * Full-screen ASCII "digital rain" overlay, triggered by the `matrix` command.
 */

import { mountAscii } from './ascii-core.js'

const DURATION = 5000
const FADE_OUT = 400
const GLYPHS = '01<>/\\{}[]=+*#$%&@ABCDEFXYZ'
const randGlyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0]

let active = null

function matrixScene() {
	let drops = []
	let glyphs = []
	const newSpeed = () => 8 + Math.random() * 22

	return {
		resize(g) {
			drops = Array.from({ length: g.cols }, () => ({
				y: -Math.random() * g.rows,
				v: newSpeed(),
				len: 6 + Math.random() * 20,
			}))
			glyphs = Array.from({ length: g.cols * g.rows }, randGlyph)
		},
		frame(t, dt, g) {
			if (dt > 0) {
				for (let k = 0; k < glyphs.length * 0.02; k++) {
					glyphs[(Math.random() * glyphs.length) | 0] = randGlyph()
				}
			}
			g.layer.fill(255)
			for (let c = 0; c < g.cols; c++) {
				const d = drops[c]
				d.y += d.v * dt
				if (d.y - d.len > g.rows) {
					d.y = -Math.random() * 10
					d.v = newSpeed()
				}
				const head = Math.floor(d.y)
				const top = Math.max(0, head - Math.ceil(d.len))
				for (let r = top; r <= Math.min(g.rows - 1, head); r++) {
					const dist = d.y - r
					const i = r * g.cols + c
					g.chars[i] = glyphs[i]
					g.layer[i] = dist < 1 ? 0 : dist < d.len * 0.4 ? 1 : 2
				}
			}
		},
	}
}

function closeMatrix() {
	if (!active || active.closing) return
	active.closing = true
	const { overlay, surface, timer } = active
	clearTimeout(timer)
	document.removeEventListener('keydown', onKeydown)
	overlay.classList.add('is-leaving')
	setTimeout(() => {
		surface.destroy()
		overlay.remove()
		active = null
	}, FADE_OUT)
}

function onKeydown(e) {
	if (e.key === 'Escape') closeMatrix()
}

/**
 * Plays the matrix overlay for a few seconds. Click or Esc closes it early.
 * @function playMatrix
 */
export function playMatrix() {
	if (active) return

	const overlay = document.createElement('div')
	overlay.className = 'ascii-overlay'
	overlay.setAttribute('role', 'presentation')

	const art = document.createElement('div')
	art.className = 'ascii-overlay-art'

	const label = document.createElement('div')
	label.className = 'ascii-overlay-label'
	label.textContent = '$ matrix   (click or esc to close)'

	overlay.append(art, label)
	document.body.appendChild(overlay)

	const surface = mountAscii(art, ['m-head', 'm-bright', 'm-dim'], matrixScene())
	const timer = setTimeout(closeMatrix, DURATION)
	active = { overlay, surface, timer }

	overlay.addEventListener('click', closeMatrix)
	document.addEventListener('keydown', onKeydown)
}
