/**
 * Mini terminal, opened from the header >_ button or the / and ` keys.
 */

import { playMatrix } from './ascii/matrix-rain.js'
import { spinDonut } from './ascii/hero-donut.js'
import { getThemePreference, getActiveTheme, setThemePreference } from './theme.js'
import { getContentfulEntries } from '../utils/contentful-utils.js'
import { formatPostDate } from '../panels/blog-panel.js'

const SIX_SEVEN_CSS = `
.six-seven-overlay {
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    pointer-events: none; z-index: 9999; display: flex;
    justify-content: space-between; overflow: hidden;
    background-color: white; opacity: 0;
    animation: fadeInOut 5s ease-in-out forwards;
}
@keyframes fadeInOut {
    0% { opacity: 0; } 5% { opacity: 1; } 95% { opacity: 1; } 100% { opacity: 0; }
}
.hand-img { position: absolute; width: 200px; top: -300px; }
.hand-left { left: 10%; animation: dropAndBobLeft 5s ease-in-out forwards; }
.hand-right { right: 10%; animation: dropAndBobRight 5s ease-in-out forwards; }
@keyframes dropAndBobLeft {
    0% { top: -300px; } 10% { top: 0; }
    20% { top: -30px; } 30% { top: 0; } 40% { top: -30px; }
    50% { top: 0; } 60% { top: -30px; } 70% { top: 0; }
    80% { top: -30px; } 90% { top: 0; } 100% { top: -300px; }
}
@keyframes dropAndBobRight {
    0% { top: -300px; } 10% { top: 0; }
    20% { top: 30px; } 30% { top: 0; } 40% { top: 30px; }
    50% { top: 0; } 60% { top: 30px; } 70% { top: 0; }
    80% { top: 30px; } 90% { top: 0; } 100% { top: -300px; }
}
`

let sixSevenStyleInjected = false

function ensureSixSevenStyles() {
	if (sixSevenStyleInjected) return
	const style = document.createElement('style')
	style.textContent = SIX_SEVEN_CSS
	document.head.appendChild(style)
	sixSevenStyleInjected = true
}

function triggerHandAnimation() {
	if (document.querySelector('.six-seven-overlay')) return

	ensureSixSevenStyles()

	const overlay = document.createElement('div')
	overlay.className = 'six-seven-overlay'

	const leftHand = document.createElement('img')
	leftHand.src = `${BASE}assets/left_hand.png`
	leftHand.className = 'hand-img hand-right'
	leftHand.alt = ''

	const rightHand = document.createElement('img')
	rightHand.src = `${BASE}assets/right_hand.png`
	rightHand.className = 'hand-img hand-left'
	rightHand.alt = ''

	overlay.appendChild(rightHand)
	overlay.appendChild(leftHand)
	document.body.appendChild(overlay)

	setTimeout(() => {
		if (document.body.contains(overlay)) {
			document.body.removeChild(overlay)
		}
	}, 5000)
}

/* --- Site data --- */

const BASE = window.location.pathname.includes('/pages/') ? '../' : ''
const SECTIONS = ['projects', 'work', 'writing', 'reading', 'contact']
const LINKS = {
	github: 'https://github.com/apenaloza7',
	linkedin: 'https://www.linkedin.com/in/penalozaalejandro/',
	youtube: 'https://www.youtube.com/@penapoppin',
}
const HISTORY_KEY = 'term-history'

let postsPromise = null
const getPosts = () => {
	postsPromise ||= getContentfulEntries({ content_type: 'blog', order: '-fields.publishDate' })
	return postsPromise
}

let projectsPromise = null
const getProjects = () => {
	projectsPromise ||= getContentfulEntries({ content_type: 'project', order: 'fields.name' })
	return projectsPromise
}

function goToSection(id) {
	const el = document.getElementById(id)
	if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
	else window.location.href = `${BASE}${id === 'hero' ? '' : `#${id}`}`
}

/* --- Commands --- */

/**
 * Each command gets its arguments and a terminal handle:
 * print(text, kind), close().
 */
const COMMANDS = {
	help: {
		desc: 'list commands',
		run(_, t) {
			Object.entries(COMMANDS)
				.filter(([, cmd]) => cmd.desc)
				.forEach(([name, cmd]) => t.print(`  ${name.padEnd(8)} ${cmd.desc}`))
		},
	},
	ls: {
		desc: 'list sections, or ls writing / ls projects',
		async run([dir], t) {
			if (!dir || dir === '~' || dir === '/') {
				t.print(SECTIONS.map((s) => `${s}/`).join('  '), 'accent')
				return
			}
			const name = dir.replace(/\/$/, '')
			if (name === 'writing') {
				t.print('loading…', 'dim')
				const posts = await getPosts()
				t.dropLast()
				if (!posts.length) return t.print('no posts yet.', 'dim')
				posts.forEach((p, i) => t.print(`  [${i + 1}] ${formatPostDate(p.fields.publishDate)}  ${p.fields.title}`))
				t.print("open one with: cat <number>", 'dim')
			} else if (name === 'projects') {
				t.print('loading…', 'dim')
				const projects = await getProjects()
				t.dropLast()
				if (!projects.length) return t.print('no projects yet.', 'dim')
				projects.forEach((p) => t.print(`  ${p.fields.name}${p.fields.tag ? `  (${p.fields.tag})` : ''}`))
			} else if (SECTIONS.includes(name)) {
				t.print(`try: cd ${name}`, 'dim')
			} else {
				t.print(`ls: ${dir}: no such directory`, 'err')
			}
		},
	},
	cd: {
		desc: 'jump to a section (cd ~ for top)',
		run([dir = '~'], t) {
			const name = dir.replace(/\/$/, '')
			if (['~', '/', '..', 'home'].includes(name)) {
				if (document.getElementById('hero')) window.scrollTo({ top: 0, behavior: 'smooth' })
				else window.location.href = BASE || './'
				t.close()
			} else if (SECTIONS.includes(name)) {
				goToSection(name)
				t.close()
			} else {
				t.print(`cd: ${dir}: no such directory`, 'err')
			}
		},
	},
	cat: {
		desc: 'read a post: cat <number> or part of a title',
		async run(args, t) {
			const query = args.join(' ').toLowerCase()
			if (!query) return t.print('usage: cat <number>   (see: ls writing)', 'dim')
			const posts = await getPosts()
			const n = Number(query)
			const post = Number.isInteger(n) && n > 0
				? posts[n - 1]
				: posts.find((p) => (p.fields.title || '').toLowerCase().includes(query))
			if (!post) return t.print(`cat: ${query}: no such post`, 'err')
			window.location.href = `${BASE}pages/blog.html?id=${post.sys.id}`
		},
	},
	open: {
		desc: 'open github | linkedin | youtube',
		run([site], t) {
			const url = LINKS[(site || '').toLowerCase()]
			if (!url) return t.print(`usage: open ${Object.keys(LINKS).join(' | ')}`, 'dim')
			window.open(url, '_blank', 'noopener')
		},
	},
	whoami: {
		desc: 'about me',
		async run(_, t) {
			const [profile] = await getContentfulEntries({ content_type: 'profile', limit: 1 })
			const f = profile?.fields || {}
			t.print((f.name || 'alejandro penaloza').toLowerCase(), 'accent')
			t.print(`  ${(f.location || 'charlotte, nc').toLowerCase()}`)
			t.print('  github · linkedin · youtube  (try: open github)', 'dim')
		},
	},
	theme: {
		desc: 'theme light | dark | auto',
		run([mode], t) {
			if (!mode) {
				t.print(`theme: ${getThemePreference()} (showing ${getActiveTheme()})`)
				return
			}
			if (!['light', 'dark', 'auto'].includes(mode)) return t.print('usage: theme light | dark | auto', 'dim')
			setThemePreference(mode)
			t.print(`theme set to ${mode}`, 'dim')
		},
	},
	date: {
		desc: 'what time is it here',
		run(_, t) {
			t.print(new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' }))
		},
	},
	donut: {
		desc: 'spin the donut',
		run(_, t) {
			if (spinDonut()) t.print('wheee', 'dim')
			else t.print('no donut on this page. cd ~', 'dim')
		},
	},
	matrix: {
		desc: 'follow the white rabbit',
		run(_, t) {
			t.close()
			playMatrix()
		},
	},
	history: {
		desc: 'previous commands',
		run(_, t) {
			t.history.forEach((cmd, i) => t.print(`  ${String(i + 1).padStart(3)}  ${cmd}`))
		},
	},
	clear: {
		desc: 'clear the screen',
		run(_, t) { t.clear() },
	},
	exit: {
		desc: 'close the terminal',
		run(_, t) { t.close() },
	},
	67: {
		run(_, t) {
			t.close()
			triggerHandAnimation()
		},
	},
	sudo: { run(_, t) { t.print('nice try.', 'err') } },
	echo: { run(args, t) { t.print(args.join(' ')) } },
	pwd: { run(_, t) { t.print(document.getElementById('hero') ? '/home/pena' : '/home/pena/writing') } },
	rm: { run(_, t) { t.print("rm: let's not.", 'err') } },
	vim: { run(_, t) { t.print('you can check out any time you like, but you can never leave.', 'dim') } },
}

/* --- Completion --- */

const ARG_OPTIONS = {
	cd: ['~', ...SECTIONS],
	ls: ['writing', 'projects'],
	open: Object.keys(LINKS),
	theme: ['light', 'dark', 'auto'],
}

function commonPrefix(words) {
	let prefix = words[0] || ''
	for (const w of words) {
		while (!w.startsWith(prefix)) prefix = prefix.slice(0, -1)
	}
	return prefix
}

/**
 * @param {string} line
 * @returns {{ line: string, options: string[] }}
 */
function complete(line) {
	const parts = line.split(' ')
	const word = parts[parts.length - 1]
	const pool = parts.length === 1
		? Object.keys(COMMANDS).filter((name) => COMMANDS[name].desc)
		: ARG_OPTIONS[parts[0]] || []
	const options = pool.filter((o) => o.startsWith(word))
	if (!options.length) return { line, options }

	const done = options.length === 1
	parts[parts.length - 1] = done ? options[0] : commonPrefix(options)
	return { line: parts.join(' ') + (done ? ' ' : ''), options: done ? [] : options }
}

/* --- Terminal UI --- */

function buildPanel() {
	const panel = document.createElement('div')
	panel.className = 'term'
	panel.id = 'term'
	panel.hidden = true
	panel.innerHTML = `
		<div class="term-output" role="log" aria-live="polite"></div>
		<label class="term-prompt-row">
			<span class="term-prompt" aria-hidden="true">pena@site:~$</span>
			<input type="text" class="term-input" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal command">
		</label>
	`
	return panel
}

function loadHistory() {
	try { return JSON.parse(sessionStorage.getItem(HISTORY_KEY)) || [] } catch (_) { return [] }
}

function saveHistory(history) {
	try { sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-50))) } catch (_) { /* ignore */ }
}

/**
 * Initializes the terminal
 * @function initializeCodeInput
 */
export function initializeCodeInput() {
	const toggleBtn = document.getElementById('code-toggle-btn')
	const header = document.querySelector('.site-header')
	if (!toggleBtn || !header) return

	const panel = buildPanel()
	header.appendChild(panel)
	const output = panel.querySelector('.term-output')
	const input = panel.querySelector('.term-input')

	const history = loadHistory()
	let historyIndex = history.length
	let greeted = false

	const term = {
		history,
		print(text, kind) {
			const line = document.createElement('div')
			line.className = kind ? `term-line term-line--${kind}` : 'term-line'
			line.textContent = text
			output.appendChild(line)
			output.scrollTop = output.scrollHeight
		},
		dropLast() {
			output.lastElementChild?.remove()
		},
		clear() {
			output.innerHTML = ''
		},
		open() {
			panel.hidden = false
			toggleBtn.setAttribute('aria-expanded', 'true')
			if (!greeted) {
				greeted = true
				term.print("type 'help' to get started. tab completes, ↑ recalls.", 'dim')
			}
			setTimeout(() => input.focus(), 30)
		},
		close() {
			panel.hidden = true
			toggleBtn.setAttribute('aria-expanded', 'false')
			input.blur()
		},
	}

	async function run(line) {
		term.print(`$ ${line}`, 'cmd')
		if (!line) return

		if (history[history.length - 1] !== line) history.push(line)
		saveHistory(history)
		historyIndex = history.length

		const [name, ...args] = line.split(/\s+/)
		const cmd = COMMANDS[name.toLowerCase()]
		if (!cmd) {
			term.print(`command not found: ${name}. try help`, 'err')
			return
		}
		try {
			await cmd.run(args, term)
		} catch (error) {
			console.error(error)
			term.print(`${name}: something broke`, 'err')
		}
	}

	toggleBtn.setAttribute('aria-expanded', 'false')
	toggleBtn.setAttribute('aria-controls', 'term')
	toggleBtn.addEventListener('click', (e) => {
		e.stopPropagation()
		if (panel.hidden) term.open()
		else term.close()
	})

	input.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			term.close()
		} else if (e.key === 'Enter') {
			const line = input.value.trim()
			input.value = ''
			run(line)
		} else if (e.key === 'ArrowUp') {
			e.preventDefault()
			if (historyIndex > 0) input.value = history[--historyIndex]
		} else if (e.key === 'ArrowDown') {
			e.preventDefault()
			historyIndex = Math.min(history.length, historyIndex + 1)
			input.value = history[historyIndex] || ''
		} else if (e.key === 'Tab') {
			e.preventDefault()
			const result = complete(input.value.trimStart())
			input.value = result.line
			if (result.options.length) term.print(result.options.join('  '), 'dim')
		} else if (e.key === 'l' && e.ctrlKey) {
			e.preventDefault()
			term.clear()
		}
	})

	document.addEventListener('keydown', (e) => {
		if (e.key !== '/' && e.key !== '`') return
		if (e.ctrlKey || e.metaKey || e.altKey || !panel.hidden) return
		const target = e.target
		if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
		e.preventDefault()
		term.open()
	})

	document.addEventListener('click', (e) => {
		if (!panel.hidden && !panel.contains(e.target) && !toggleBtn.contains(e.target)) term.close()
	})
}
