/**
 * ASCII plasma band under the contact section. Swells around the cursor.
 */

import { mountAscii } from './ascii-core.js'

const RAMP = ' .:-=+*#%'

/**
 * @function initializeContactPlasma
 */
export function initializeContactPlasma() {
	const art = document.getElementById('contact-art')
	if (!art) return

	let hover = 0

	mountAscii(art, ['', 'mid', 'accent'], {
		frame(t, dt, g) {
			const p = g.pointer
			hover += ((p.inside ? 1 : 0) - hover) * Math.min(1, dt * 3)

			const aspect = g.ch / g.cw
			const centerX = g.cols / 2
			const centerY = (g.rows * aspect) / 2

			for (let r = 0; r < g.rows; r++) {
				const y = r * aspect
				for (let c = 0; c < g.cols; c++) {
					const dx = c - p.x
					const dy = (r - p.y) * aspect
					let v = Math.sin(c * 0.06 + t)
						+ Math.sin(y * 0.09 - t * 1.3)
						+ Math.sin((c + y) * 0.04 + t * 0.7)
						+ Math.sin(Math.hypot(c - centerX, y - centerY) * 0.08 - t * 1.6)
					v += hover * 2 * Math.exp(-(dx * dx + dy * dy) / 200)
					v = (v + 4) / 8

					const idx = Math.max(0, Math.min(RAMP.length - 1, Math.floor(v * RAMP.length)))
					const i = r * g.cols + c
					g.chars[i] = RAMP[idx]
					g.layer[i] = idx === 0 ? 255 : idx >= RAMP.length - 2 ? 2 : idx >= 4 ? 1 : 0
				}
			}
		},
	})
}
