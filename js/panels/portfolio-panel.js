/**
 * Work / portfolio section rendering
 */

import { getContentfulEntries } from '../utils/contentful-utils.js'
import { setLoadingState, setErrorState } from '../utils/ui-utils.js'

/**
 * Roles as a git-log style timeline, oldest first, current role last.
 * @param {Array} roles - newest first
 * @returns {string}
 */
function buildRoleTimeline(roles = []) {
	return roles
		.filter((role) => role?.fields)
		.map((role, index) => {
			const isCurrent = index === 0
			return `
				<li class="role-node${isCurrent ? ' role-node--current' : ''}">
					<span class="role-node-mark" aria-hidden="true">${isCurrent ? '◉' : '●'}</span>
					<span class="role-node-title">${role.fields.jobTitle || ''}</span>
					<span class="role-node-range">${role.fields.dateRange || ''}</span>
				</li>
			`
		})
		.reverse()
		.join('')
}

/**
 * Renders the work section from Contentful job data
 * @async
 * @function renderPortfolio
 */
export async function renderPortfolio() {
	const container = document.getElementById('work-content')
	if (!container) return

	setLoadingState(container)
	const entries = await getContentfulEntries({
		content_type: 'job',
		include: 2,
	})

	if (entries.length === 0) {
		setErrorState(container, 'No work data available.')
		return
	}

	const job = entries[0].fields
	const roles = (job.roles || []).slice().reverse()

	container.innerHTML = `
		<div class="work-company-row">
			<span class="work-company">${job.companyName || ''}</span>
			<span class="work-tenure">${job.employmentDateRange || ''}</span>
		</div>
		<ol class="role-timeline" aria-label="Roles, oldest to current">${buildRoleTimeline(roles)}</ol>
	`
}
