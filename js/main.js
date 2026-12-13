/**
 * Main application coordination and initialization
 */

import { renderProfile } from './panels/profile-panel.js'
import { renderPortfolio } from './panels/portfolio-panel.js'
import { renderProjects } from './panels/projects-panel.js'
import { renderBooks } from './panels/books-panel.js'
import { renderBlogPosts } from './panels/blog-panel.js'
import { initializeMarquee } from './features/marquee.js'
import { initializeCodeInput } from './features/code-input.js'
import { initializeHeroDonut } from './features/ascii/hero-donut.js'
import { initializeContactPlasma } from './features/ascii/contact-plasma.js'
import { initializeHeroField } from './features/ascii/hero-field.js'
import { initializeTheme } from './features/theme.js'
import { initializeScramble } from './features/scramble.js'

/**
 * Loads all content sections in parallel
 * @function loadAllContent
 */
function loadAllContent() {
	renderProfile()
	renderPortfolio()
	renderProjects()
	renderBooks()
	renderBlogPosts()
}

/**
 * Initialize the application
 * @function initializeApp
 */
function initializeApp() {
	try {
		initializeContentfulClient()
	} catch (error) {
		console.error('Error initializing Contentful client:', error)
	}

	try {
		initializeTheme()
		initializeMarquee()
		initializeCodeInput()
		initializeScramble()
		initializeHeroField()
		initializeHeroDonut()
		initializeContactPlasma()
	} catch (error) {
		console.error('Error initializing interactive features:', error)
	}

	try {
		loadAllContent()
	} catch (error) {
		console.error('Error loading content:', error)
	}
}

document.addEventListener('DOMContentLoaded', initializeApp)
