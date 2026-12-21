import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isAbsolute, join, resolve } from 'node:path';

/**
 * Locates the private CV overlay. It is never inside this repo by default:
 * this repo is public, so the confidential data lives in the private
 * PersonalDocuments repo checked out next to it.
 *
 * Resolution order:
 *   1. $CV_PRIVATE_PATH  (a file, or a directory containing cv.private.json)
 *   2. ../PersonalDocuments/cv/cv.private.json
 *   3. ../PersonalDocuments.git/cv/cv.private.json
 *   4. the same two under docs/cv/, the layout before 2026-12
 *   5. ./cv.private.json  (repo root, gitignored fallback)
 *
 * Some checkouts retain the `.git` suffix in the working-tree directory.
 */

const FILENAME = 'cv.private.json';
const repoRoot = fileURLToPath(new URL('../../', import.meta.url));

/** @returns {string[]} every path that would be tried, in order. */
export function privatePathCandidates() {
	const candidates = [];

	const fromEnv = process.env.CV_PRIVATE_PATH;
	if (fromEnv) {
		const target = isAbsolute(fromEnv) ? fromEnv : resolve(repoRoot, fromEnv);
		const isDirectory = existsSync(target) && statSync(target).isDirectory();
		candidates.push(isDirectory ? join(target, FILENAME) : target);
	}

	candidates.push(resolve(repoRoot, '..', 'PersonalDocuments', 'cv', FILENAME));
	candidates.push(resolve(repoRoot, '..', 'PersonalDocuments.git', 'cv', FILENAME));
	candidates.push(resolve(repoRoot, '..', 'PersonalDocuments', 'docs', 'cv', FILENAME));
	candidates.push(resolve(repoRoot, '..', 'PersonalDocuments.git', 'docs', 'cv', FILENAME));
	candidates.push(join(repoRoot, FILENAME));

	return candidates;
}

/** @returns {string | undefined} the first candidate that exists. */
export function resolvePrivatePath() {
	return privatePathCandidates().find((candidate) => existsSync(candidate));
}
