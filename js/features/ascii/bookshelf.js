/**
 * ASCII bookshelf beside the reading list: one spine per book. The book in
 * progress sits pulled out in accent; hovering a spine lifts it and shows its title.
 */

import { mountAscii } from './ascii-core.js'

const SPINE_W = 3
const SHELF_H = 9 // rows of book space above each shelf line
const PATTERNS = [':', '=', '≡', '|', '.', '#', '~']

function hashString(str) {
	let h = 2166136261
	for (let i = 0; i < str.length; i++) {
		h ^= str.charCodeAt(i)
		h = Math.imul(h, 16777619)
	}
	return h >>> 0
}

function statusOf(book) {
	const s = (book.status || '').toLowerCase()
	if (s.includes('reading')) return 'reading'
	if (s.includes('unread') || s.includes('tbr')) return 'tbr'
	if (s.includes('read')) return 'read'
	return 'tbr'
}

/**
 * @param {Array<{title?: string, shortTitle?: string, status?: string}>} books
 */
export function initializeBookshelf(books) {
	const art = document.getElementById('reading-art')
	if (!art || !books.length) return

	const spines = books.map((book) => {
		const title = book.shortTitle || book.title || 'untitled'
		const h = hashString(title)
		return {
			title,
			status: statusOf(book),
			height: 5 + (h % 4),
			pattern: PATTERNS[(h >>> 3) % PATTERNS.length],
			gapBefore: (h >>> 7) % 5 === 0 ? 1 : 0,
			x: 0,
			bottom: 0,
		}
	})
	const current = spines.find((s) => s.status === 'reading')

	let placed = []

	function layout(g) {
		placed = []
		let x = 1
		let shelfLine = 2 + SHELF_H
		for (const s of spines) {
			x += s.gapBefore
			if (x + SPINE_W > g.cols - 1) {
				x = 1
				shelfLine += SHELF_H + 1
			}
			if (shelfLine >= g.rows) break
			s.x = x
			s.bottom = shelfLine - 1
			placed.push(s)
			x += SPINE_W
		}
	}

	function put(g, c, r, ch, layer) {
		if (c < 0 || c >= g.cols || r < 0 || r >= g.rows) return
		const i = r * g.cols + c
		g.chars[i] = ch
		g.layer[i] = layer
	}

	function text(g, c, r, str, layer) {
		Array.from(str.slice(0, Math.max(0, g.cols - c))).forEach((ch, k) => put(g, c + k, r, ch, layer))
	}

	mountAscii(art, ['', 'mid', 'accent'], {
		resize: layout,
		frame(t, dt, g) {
			g.chars.fill(' ')
			g.layer.fill(255)

			const p = g.pointer
			const over = p.x >= 0 && p.x < g.cols && p.y >= 0 && p.y < g.rows
			const hovered = over
				? placed.find((s) => p.x >= s.x && p.x < s.x + SPINE_W && p.y <= s.bottom + 1 && p.y >= s.bottom - SHELF_H)
				: null

			// shelf lines
			const shelves = new Set(placed.map((s) => s.bottom + 1))
			shelves.forEach((r) => {
				for (let c = 0; c < g.cols; c++) put(g, c, r, '═', 0)
			})

			for (const s of placed) {
				const lifted = s === hovered || (s === current && !hovered)
				const layer = s === hovered || s === current ? 2 : s.status === 'read' ? 1 : 0
				const bottom = s.bottom - (lifted ? 1 : 0)
				const top = bottom - s.height + 1
				for (let r = top; r <= bottom; r++) {
					const band = r === top + 1 || r === bottom - 1
					put(g, s.x, r, r === top ? '┌' : '│', layer)
					put(g, s.x + 1, r, r === top ? '─' : band ? '─' : s.pattern, layer)
					put(g, s.x + 2, r, r === top ? '┐' : '│', layer)
				}
			}

			const labelBook = hovered || current
			if (labelBook) {
				text(g, 1, 0, labelBook === current && !hovered ? 'now reading:' : 'on the shelf:', 0)
				text(g, 1, 1, labelBook.title.toLowerCase(), 2)
			}
		},
	})
}
