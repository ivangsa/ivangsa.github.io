// Announces new blog articles in the Discord #articles forum.
// Runs after each deploy. Reads the live RSS, skips articles that already have a forum post,
// and posts the rest as Iván with the `discord:` intro from the article frontmatter.
// Articles without a `discord:` field are never announced: the field is the opt-in.
//
// Env: DISCORD_BOT_TOKEN (to list forum threads), DISCORD_ARTICLES_WEBHOOK (to post), DRY_RUN=1 to only print.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const API = 'https://discord.com/api/v10';
const GUILD = '1290695715286421559';
const FORUM = '1577654793038598244';
const AUTHOR = 'Iván García Sainz-Aja';
const SITE = 'https://ivangsa.com';
const ARTICLES_DIR = 'src/content/articles';
const SKIP = ['/talks/'];
const MIN_YEAR = 2025;
const { DISCORD_BOT_TOKEN: TOKEN, DISCORD_ARTICLES_WEBHOOK: WEBHOOK, DRY_RUN } = process.env;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function discord(method, url, body, auth = true) {
	for (;;) {
		const res = await fetch(url.startsWith('http') ? url : API + url, {
			method,
			headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bot ${TOKEN}` } : {}) },
			body: body ? JSON.stringify(body) : undefined,
		});
		if (res.status === 429) { await sleep(((await res.json()).retry_after ?? 2) * 1000 + 500); continue; }
		if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${await res.text()}`);
		return res.status === 204 ? null : res.json();
	}
}

const owner = await discord('GET', `/users/${(await discord('GET', `/guilds/${GUILD}`)).owner_id}`);
const AVATAR = owner.avatar ? `https://cdn.discordapp.com/avatars/${owner.id}/${owner.avatar}.png` : undefined;

// --- articles from the live RSS (only what is deployed) ---
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
const rss = await (await fetch(`${SITE}/rss.xml`)).text();
const items = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => {
	const get = (t) => decode(x.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] ?? '');
	return { title: get('title'), url: get('link'), summary: get('description'), date: new Date(get('pubDate')) };
}).filter((i) => i.url.includes('/articles/') && !SKIP.some((k) => i.url.includes(k)) && i.date.getUTCFullYear() >= MIN_YEAR)
	.sort((a, b) => a.date - b.date);

// --- frontmatter: discord intro, series, lang ---
function walk(dir) {
	return readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : f.endsWith('.md') ? [join(dir, f)] : []));
}
const unquote = (v) => { v = v?.trim(); if (!v) return undefined; try { return v.startsWith('"') ? JSON.parse(v) : v.replace(/^'|'$/g, ''); } catch { return v.replace(/^"|"$/g, ''); } };
const byTitle = new Map();
for (const file of walk(ARTICLES_DIR)) {
	const fm = readFileSync(file, 'utf8').split(/\r?\n---/)[0];
	const field = (k) => unquote(fm.match(new RegExp(`^${k}:(.*)$`, 'm'))?.[1]);
	byTitle.set(field('title'), { file: file.replace(/\\/g, '/'), discord: field('discord'), series: field('series'), lang: field('lang') });
}

// --- existing forum posts ---
const threads = [
	...(await discord('GET', `/guilds/${GUILD}/threads/active`)).threads.filter((t) => t.parent_id === FORUM),
	...(await discord('GET', `/channels/${FORUM}/threads/archived/public?limit=100`)).threads,
];
const bare = (name) => name.replace(/^[A-Za-z]+ \d{2} · /, '');
const posted = new Set(threads.map((t) => bare(t.name)));
const forum = await discord('GET', `/channels/${FORUM}`);
const tagIds = Object.fromEntries(forum.available_tags.map((t) => [t.name, t.id]));

function tagsFor(url, title) {
	const s = (url + ' ' + title).toLowerCase(), tags = new Set();
	const has = (...k) => k.some((x) => s.includes(x));
	if (url.includes('/arcadia/')) tags.add('Arcadia Editions');
	if (has('sdd-', 'ddd-as-code', 'spec-driven', 'whats-wrong', 'hypothesis', 'three-pillars')) tags.add('DDD as Code');
	if (has('three-pillars', 'hypothesis', 'agentic')) tags.add('Agentic Engineering');
	if (has('asyncapi', 'api-first', 'apicurio', 'api-drift', 'terraform')) tags.add('AsyncAPI');
	if (has('zdl', 'zfl', 'state-machine', 'zenwave_dsl')) tags.add('ZDL');
	if (has('zenwave-sdk', 'zenwavesdk', 'outbox', 'kotlin')) tags.add('ZenWave SDK');
	if (has('spring', 'modulith')) tags.add('Spring');
	return [...tags].map((t) => tagIds[t]).filter(Boolean).slice(0, 5);
}

const SERIES_NAMES = { Arcadia: 'Arcadia Editions', SDD: 'Spec-Driven Development with DDD as Code', Pillars: 'Three Pillars of Agentic Engineering' };
const link = (id) => `https://discord.com/channels/${GUILD}/${id}`;

for (const item of items) {
	if ([...posted].some((p) => p === item.title || (p.endsWith('...') && item.title.startsWith(p.slice(0, -3))))) continue;
	const meta = byTitle.get(item.title) ?? {};
	if (meta.lang === 'es') continue;
	if (!meta.discord) { console.log(`skip (no discord: field): ${item.title}`); continue; }
	const series = meta.series ?? (item.url.includes('/arcadia/') ? 'Arcadia' : undefined);
	let prefix = '', nav = '', previous;
	if (series) {
		const inSeries = threads.filter((t) => t.name.startsWith(series + ' ')).sort((a, b) => a.name.localeCompare(b.name));
		const n = item.url.includes('/arcadia/') ? Number(item.url.match(/\/arcadia\/(\d+)/)[1]) : inSeries.length + 1;
		previous = inSeries.find((t) => t.name.startsWith(`${series} ${String(n - 1).padStart(2, '0')} `));
		prefix = `${series} ${String(n).padStart(2, '0')} · `;
		nav = `\n\n📚 **${SERIES_NAMES[series] ?? series}**, part ${n}` + (previous ? `\n← previous: ${link(previous.id)}` : '');
	}
	const name = (prefix + item.title).length > 100 ? (prefix + item.title).slice(0, 97) + '...' : prefix + item.title;
	const content = `${meta.discord}\n\n${item.url}${nav}`;
	console.log(`announce: ${name}`);
	if (DRY_RUN) continue;
	const msg = await discord('POST', `${WEBHOOK}?wait=true`, {
		content, username: AUTHOR, avatar_url: AVATAR, thread_name: name, applied_tags: tagsFor(item.url, item.title), allowed_mentions: { parse: [] },
	}, false);
	threads.push({ id: msg.channel_id, name });
	if (previous) {
		// add a "next" link to the previous post of the series (only works for posts made by this webhook)
		const prev = await discord('GET', `${WEBHOOK}/messages/${previous.id}?thread_id=${previous.id}`, undefined, false);
		if (!prev.content.includes('→ next:')) {
			await discord('PATCH', `${WEBHOOK}/messages/${previous.id}?thread_id=${previous.id}`, { content: `${prev.content}\n→ next: ${link(msg.channel_id)}` }, false).catch((e) => console.warn(e.message));
		}
	}
	await sleep(1500);
}
