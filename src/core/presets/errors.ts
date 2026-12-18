/**
 * Every problem with a preset or preset collection. The code starts with
 * `preset_` so that skills can tell these from other errors in JSON output.
 */

import { PRESET_MESSAGES } from '../../messages/index.js';

export type PresetErrorCode = `preset_${string}`;

export interface PresetDiagnostic {
  severity: 'error';
  code: PresetErrorCode;
  message: string;
  target?: string;
  fix?: string;
}

export class PresetError extends Error {
  readonly diagnostic: PresetDiagnostic;

  constructor(
    message: string,
    code: PresetErrorCode,
    options: { target?: string; fix?: string } = {}
  ) {
    super(message);
    this.name = 'PresetError';
    this.diagnostic = { severity: 'error', code, message, ...options };
  }
}

export function isPresetError(error: unknown): error is PresetError {
  return error instanceof PresetError;
}

/** Reports a PresetError in JSON or human text mode and marks the process failed. */
export function emitPresetFailure(
  json: boolean | undefined,
  payload: Record<string, unknown>,
  error: PresetError
): void {
  if (json) {
    const prior = Array.isArray(payload.status) ? payload.status : [];
    console.log(JSON.stringify({ ...payload, status: [...prior, error.diagnostic] }, null, 2));
    process.exitCode = 1;
    return;
  }
  console.error(PRESET_MESSAGES.errorPrefix(error.diagnostic.message));
  if (error.diagnostic.fix) {
    console.error(PRESET_MESSAGES.fixPrefix(error.diagnostic.fix));
  }
  process.exitCode = 1;
}
