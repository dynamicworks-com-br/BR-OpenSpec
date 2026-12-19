/**
 * IDE restart hint
 *
 * Shared restart guidance for tools successfully configured by init or update.
 * The wording covers additions, updates, and removals, including an empty
 * workflow selection that removes every generated file.
 */

import { AI_TOOLS } from '../config.js';
import { UPDATE_MESSAGES } from '../../messages/index.js';
import type { Delivery } from '../global-config.js';

/** The surface a restart hint names. Absent when no hint is due. */
export type IdeRestartSurface = 'commands' | 'skills';

function isIdeResident(toolId: string): boolean {
  return Boolean(
    AI_TOOLS.find((tool) => tool.value === toolId)?.requiresIdeRestart
  );
}

/**
 * A restart is due only for a tool whose skills are loaded by a long-running
 * editor process (a CLI picks them up immediately, so a restart line would be
 * wrong for it — see #1067). `delivery` no longer changes the answer:
 * BR-OpenSpec 3.0 installs skills only.
 */
export function resolveIdeRestartSurface(
  toolIds: readonly string[],
  _delivery: Delivery
): IdeRestartSurface | null {
  const ideTools = [...new Set(toolIds)].filter(isIdeResident);
  return ideTools.length > 0 ? 'skills' : null;
}

/**
 * The restart line to print, or null when no restart is needed.
 */
export function formatIdeRestart(
  toolIds: readonly string[],
  delivery: Delivery
): string | null {
  const surface = resolveIdeRestartSurface(toolIds, delivery);
  return surface ? UPDATE_MESSAGES.restartIdeToRefresh(surface) : null;
}
