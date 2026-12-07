/**
 * Open to work: one switch for every "looking to join a team" message on the site.
 * Set `openToWork` to false once I join a team: the landing keeps its content,
 * only the ask disappears (landing CTAs, home strip, ContactCTA text).
 */
export const openToWork = true;

export const openToWorkAsk = {
	title: 'Looking to join a team as architect and builder.',
	sub: 'Building business software with agents, and helping the team adopt DDD as Code.',
	landing: '/when-code-is-cheap/',
	email: 'mailto:ivangsa+approach@gmail.com?subject=' + encodeURIComponent('When Code Is Cheap'),
};
