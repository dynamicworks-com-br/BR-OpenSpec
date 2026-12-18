/** Checks that a project can use a preset before linking it. */

import { PRESET_MESSAGES } from '../../messages/index.js';
import {
  combineLifecycleConfigs,
  readLifecycleConfig,
  readPresetLifecycle,
} from '../lifecycle.js';
import { PresetError } from './errors.js';
import { readPreset, type Preset, type PresetCollection } from './preset.js';

/**
 * Reads a preset, along with its lifecycle actions, which must not have the
 * same names as the project's.
 *
 * @throws PresetError if the preset can't be used
 */
export function checkPreset(
  name: string,
  collection: PresetCollection,
  projectRoot: string
): Preset {
  const preset = readPreset(name, collection);

  const lifecycle = readPresetLifecycle(preset);
  if (lifecycle.status === 'invalid') {
    throw new PresetError(
      PRESET_MESSAGES.invalidLifecycle(name, collection.name, lifecycle.issues.join(' ')),
      'preset_invalid',
      { target: 'preset', fix: lifecycle.fix ?? PRESET_MESSAGES.fixLifecycleIn(lifecycle.filePath) }
    );
  }
  const project = readLifecycleConfig(projectRoot);
  if (project.status === 'ok') {
    const combined = combineLifecycleConfigs(preset, lifecycle, project);
    if (combined.status === 'invalid') {
      throw new PresetError(combined.issues.join(' '), 'preset_lifecycle_conflict', {
        target: 'preset',
        ...(combined.fix ? { fix: combined.fix } : {}),
      });
    }
  }
  return preset;
}
