/** The presets a project links. */

import * as fs from 'node:fs';
import * as path from 'node:path';

import { PRESET_MESSAGES } from '../../messages/index.js';
import { sanitizeInline } from '../../utils/change-metadata.js';
import { isKebabId } from '../id.js';
import { getPresetCollection, presetCollectionDir } from './download.js';
import { PresetError } from './errors.js';
import { isRepoLink, readPresetLinks, type PresetLink } from './links.js';
import { readPreset, type Preset, type PresetCollection } from './preset.js';

/**
 * Gets a project's linked presets ready, and stops if one can't be used.
 * Commands call this once, before they start, and it's the only time they go
 * online. After that, reading a linked preset is synchronous and offline.
 *
 * @param onDownload - Called before each download
 */
export async function prepareLinkedPresets(
  projectRoot: string,
  onDownload?: (repo: string) => void
): Promise<void> {
  for (const link of readPresetLinks(projectRoot)) {
    if (isRepoLink(link)) {
      await getPresetCollection(link.repo, link.sha, {
        onDownload: () => onDownload?.(link.repo),
      });
    }
    const collection = findPresetCollection(link);
    for (const name of link.use) {
      readPreset(name, collection);
    }
  }
}

/** Command adapter around `prepareLinkedPresets` with consistent progress output. */
export async function prepareProjectPresets(
  projectRoot: string,
  options: { json?: boolean } = {}
): Promise<void> {
  await prepareLinkedPresets(projectRoot, (repo) => {
    if (!options.json) {
      console.error(PRESET_MESSAGES.downloadingCollection(repo));
    }
  });
}

/** The names of the presets a project links. The first is the default for new changes. */
export function linkedPresetNames(projectRoot: string): string[] {
  return readPresetLinks(projectRoot).flatMap((link) => link.use);
}

/**
 * Loads a preset that a project links.
 *
 * @param changeName - The change that uses the preset, for messages
 * @throws PresetError if the preset isn't linked or can't be used
 */
export function loadLinkedPreset(
  name: string,
  projectRoot: string,
  changeName?: string
): Preset {
  const links = readPresetLinks(projectRoot);
  const link = links.find(({ use }) => use.includes(name));
  if (!link) {
    const linked = links.flatMap(({ use }) => use);
    const shownName = sanitizeInline(name, 100);
    throw new PresetError(
      (changeName === undefined
        ? PRESET_MESSAGES.noLinkedPresetNamed(shownName)
        : PRESET_MESSAGES.changeUsesUnlinkedPreset(sanitizeInline(changeName, 100), shownName)) +
        (linked.length > 0
          ? PRESET_MESSAGES.linkedPresetsList(linked.join(', '))
          : PRESET_MESSAGES.noPresetsLinked),
      'preset_not_linked',
      {
        target: 'preset',
        fix: PRESET_MESSAGES.linkItFix(
          changeName !== undefined,
          isKebabId(name) ? name : '<preset>'
        ),
      }
    );
  }
  return readPreset(name, findPresetCollection(link));
}

/** Loads every preset that a project links, in order. */
export function loadLinkedPresets(projectRoot: string): Preset[] {
  return readPresetLinks(projectRoot).flatMap((link) => {
    const collection = findPresetCollection(link);
    return link.use.map((name) => readPreset(name, collection));
  });
}

/** Finds a link's preset collection on this machine. */
export function findPresetCollection(link: PresetLink): PresetCollection {
  if (isRepoLink(link)) {
    const dir = presetCollectionDir(link.repo, link.sha);
    if (!isDirectory(dir)) {
      throw new PresetError(
        PRESET_MESSAGES.collectionNotDownloaded(link.repo),
        'preset_collection_missing',
        { target: 'config.presets', fix: PRESET_MESSAGES.downloadWithListFix }
      );
    }
    return { name: link.repo, dir, downloaded: true };
  }
  if (!path.isAbsolute(link.path) || !isDirectory(link.path)) {
    throw new PresetError(
      PRESET_MESSAGES.collectionFolderMissing(link.path),
      'preset_collection_missing',
      {
        target: 'config.presets',
        fix: PRESET_MESSAGES.linkFromRepoInsteadFix(link.use.join(' ')),
      }
    );
  }
  return { name: link.path, dir: link.path, downloaded: false };
}

/** Whether there's a folder there that this user can see. */
export function isDirectory(dir: string): boolean {
  try {
    return fs.statSync(dir).isDirectory();
  } catch {
    return false;
  }
}
