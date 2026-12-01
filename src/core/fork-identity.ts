/**
 * Fork Identity Constants
 *
 * Centralizes BR-OpenSpec's repository, release tag prefix, installer base URL,
 * and documentation URLs so skill-lock records, standalone installers, version
 * checks, and tool setup notes stay consistent across the codebase.
 */

export const FORK_REPO = 'dynamicworks-com-br/BR-OpenSpec';
export const FORK_REPO_URL = `https://github.com/${FORK_REPO}`;
export const RELEASE_TAG_PREFIX = '@dynamicworks/br-openspec@';
export const INSTALLER_BASE = `https://raw.githubusercontent.com/${FORK_REPO}/main/scripts/binary`;
export const DOCS_BASE = `${FORK_REPO_URL}/blob/main/docs/pt-BR`;
