/**
 * Shared ASCII rendering: animation loop, layered <pre> surfaces, 3D torus
 */

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Runs frame(t, dt) on requestAnimationFrame. Pauses when the target is
 * offscreen, the tab is hidden, or the user prefers reduced motion.
 * @param {Element} target
 * @param {(t: number, dt: number) => void} frame
 */
function animate(target, frame) {
	let running = true
	let visible = true
	let raf = 0
	let last = 0
	let t = 0

	const canRun = () => running && visible && !document.hidden && !reducedMotion

	function tick(now) {
		const dt = Math.min(0.05, (now - last) / 1000)
		last = now
		t += dt
		frame(t, dt)
		raf = canRun() ? requestAnimationFrame(tick) : 0
	}

	function kick() {
		if (!raf && canRun()) {
			last = performance.now()
			raf = requestAnimationFrame(tick)
		}
	}

	const io = new IntersectionObserver((entries) => {
		visible = entries[entries.length - 1].isIntersecting
		kick()
	})
	io.observe(target)
	document.addEventListener('visibilitychange', kick)

	return {
		start() { frame(t, 0); kick() },
		redraw() { frame(t, 0) },
		destroy() {
			running = false
			if (raf) cancelAnimationFrame(raf)
			io.disconnect()
			document.removeEventListener('visibilitychange', kick)
		},
	}
}

/**
 * Mounts an ASCII surface inside container: one <pre> per color layer.
 * scene.frame(t, dt, g) fills g.chars and g.layer (layer index, 255 = empty).
 * @param {HTMLElement} container
 * @param {string[]} layerClasses - extra class per layer
 * @param {{ frame: Function, resize?: Function }} scene
 */
export function mountAscii(container, layerClasses, scene) {
	const pres = layerClasses.map((cls) => {
		const pre = document.createElement('pre')
		pre.className = cls ? `ascii-layer ${cls}` : 'ascii-layer'
		pre.setAttribute('aria-hidden', 'true')
		container.appendChild(pre)
		return pre
	})

	const g = {
		cols: 0,
		rows: 0,
		cw: 7,
		ch: 14,
		chars: [],
		layer: new Uint8Array(0),
		pointer: { x: -9999, y: -9999, inside: false },
	}

	function measure() {
		const span = document.createElement('span')
		span.textContent = 'M'.repeat(50)
		pres[0].appendChild(span)
		const w = span.getBoundingClientRect().width / 50
		pres[0].removeChild(span)
		const lh = parseFloat(getComputedStyle(pres[0]).lineHeight) || 14
		return { w, lh }
	}

	function draw() {
		for (let L = 0; L < pres.length; L++) {
			let out = ''
			for (let r = 0; r < g.rows; r++) {
				let line = ''
				const o = r * g.cols
				for (let c = 0; c < g.cols; c++) {
					line += g.layer[o + c] === L ? g.chars[o + c] : ' '
				}
				out += line + '\n'
			}
			pres[L].textContent = out
		}
	}

	const loop = animate(container, (t, dt) => {
		scene.frame(t, dt, g)
		draw()
	})

	function resize() {
		const { w, lh } = measure()
		if (!w) return
		const rect = container.getBoundingClientRect()
		const cols = Math.max(1, Math.floor(rect.width / w))
		const rows = Math.max(1, Math.floor(rect.height / lh))
		if (cols === g.cols && rows === g.rows && w === g.cw) return
		Object.assign(g, { cols, rows, cw: w, ch: lh })
		g.chars = new Array(cols * rows).fill(' ')
		g.layer = new Uint8Array(cols * rows).fill(255)
		if (scene.resize) scene.resize(g)
		loop.redraw()
	}

	function onPointerMove(e) {
		const rect = container.getBoundingClientRect()
		const px = e.clientX - rect.left
		const py = e.clientY - rect.top
		const margin = 60
		g.pointer.x = px / g.cw
		g.pointer.y = py / g.ch
		g.pointer.inside = px > -margin && py > -margin && px < rect.width + margin && py < rect.height + margin
	}

	function onPointerLeave() {
		g.pointer.inside = false
	}

	window.addEventListener('pointermove', onPointerMove)
	// a touch tap fires no pointermove, so taps must place the pointer too
	window.addEventListener('pointerdown', onPointerMove)
	document.documentElement.addEventListener('pointerleave', onPointerLeave)

	resize()
	const ro = new ResizeObserver(resize)
	ro.observe(container)
	if (document.fonts) document.fonts.ready.then(resize)
	loop.start()

	return {
		g,
		redraw: () => loop.redraw(),
		destroy() {
			loop.destroy()
			ro.disconnect()
			window.removeEventListener('pointermove', onPointerMove)
			window.removeEventListener('pointerdown', onPointerMove)
			document.documentElement.removeEventListener('pointerleave', onPointerLeave)
			pres.forEach((p) => p.remove())
		},
	}
}

/**
 * Samples a torus (extent ~1) as a flat Float32Array of [x, y, z, nx, ny, nz].
 */
export function torusPoints() {
	const out = []
	const TAU = Math.PI * 2
	const r1 = 0.32
	const r2 = 0.68
	for (let th = 0; th < TAU; th += 0.05) {
		const ct = Math.cos(th)
		const st = Math.sin(th)
		for (let ph = 0; ph < TAU; ph += 0.015) {
			const cp = Math.cos(ph)
			const sp = Math.sin(ph)
			const ring = r2 + r1 * ct
			out.push(ring * cp, r1 * st, ring * sp, ct * cp, st, ct * sp)
		}
	}
	return new Float32Array(out)
}

const SHADE = '.,-~:;=!*#$@'
const defaultShadeLayer = (li) => (li < 5 ? 0 : li < 9 ? 1 : 2)

/**
 * donut.c-style render: rotates points by ax (around X) then ay (around Y),
 * projects them with a z-buffer and shades by surface normal.
 */
export function renderShape(pts, ax, ay, g, layerOf = defaultShadeLayer, scale = 1) {
	const n = g.cols * g.rows
	if (!g.zbuf || g.zbuf.length !== n) g.zbuf = new Float32Array(n)
	const zbuf = g.zbuf
	zbuf.fill(0)
	g.chars.fill(' ')
	g.layer.fill(255)

	const ca = Math.cos(ax), sa = Math.sin(ax)
	const cb = Math.cos(ay), sb = Math.sin(ay)
	const K2 = 4
	const minDim = Math.min(g.cols * g.cw, g.rows * g.ch)
	const K1 = minDim * 0.45 * (K2 - 1) * scale
	const cx = g.cols / 2
	const cy = g.rows / 2

	for (let i = 0; i < pts.length; i += 6) {
		const x = pts[i], y = pts[i + 1], z = pts[i + 2]
		const y1 = y * ca - z * sa
		const z1 = y * sa + z * ca
		const x2 = x * cb + z1 * sb
		const z2 = -x * sb + z1 * cb
		const ooz = 1 / (z2 + K2)
		const xp = Math.floor(cx + (K1 * ooz * x2) / g.cw)
		const yp = Math.floor(cy - (K1 * ooz * y1) / g.ch)
		if (xp < 0 || xp >= g.cols || yp < 0 || yp >= g.rows) continue
		const idx = yp * g.cols + xp
		if (ooz <= zbuf[idx]) continue
		zbuf[idx] = ooz

		const nx = pts[i + 3], ny = pts[i + 4], nz = pts[i + 5]
		const ny1 = ny * ca - nz * sa
		const nz1 = ny * sa + nz * ca
		const nz2 = -nx * sb + nz1 * cb
		// light from above and toward the viewer
		const L = ny1 * 0.6 - nz2 * 0.8
		const li = Math.max(0, Math.min(SHADE.length - 1, Math.round(L * (SHADE.length - 1))))
		g.chars[idx] = SHADE[li]
		g.layer[idx] = layerOf(li)
	}
}
