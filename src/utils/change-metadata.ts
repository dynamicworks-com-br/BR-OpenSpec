import * as fs from 'node:fs';
import * as path from 'node:path';
import * as yaml from 'yaml';
import {
  CHANGE_METADATA_KNOWN_KEYS,
  ChangeMetadataSchema,
  type ChangeMetadata,
} from '../core/change-metadata/schema.js';
import {
  listSchemas,
  resolveSchema,
  resolveSchemaDir,
} from '../core/artifact-graph/resolver.js';
import { PresetError } from '../core/presets/errors.js';
import type { Preset } from '../core/presets/preset.js';
import { loadLinkedPreset } from '../core/presets/project.js';
import { readProjectConfig, type ProjectConfig } from '../core/project-config.js';
import { CHANGE_METADATA_MESSAGES } from '../messages/index.js';

export type { ChangeMetadata };

/** Strip terminal controls from untrusted metadata before it is printed inline. */
export function sanitizeInline(value: string, maxLength = 300): string {
  const flattened = value
    .replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u206f]+/g, ' ')
    .trim();
  return flattened.length > maxLength ? `${flattened.slice(0, maxLength)}…` : flattened;
}

export const METADATA_FILENAME = '.openspec.yaml';

export { CHANGE_METADATA_KNOWN_KEYS };

/**
 * Extension keys: a top-level key starting with a lowercase `x-` belongs to a
 * tool or team that reads `.openspec.yaml` alongside OpenSpec (a tracker id, an
 * owner). OpenSpec ignores it and does not report it as unknown. As with
 * OpenAPI's `x-` extensions, the name after the prefix may use any case or
 * spelling, but must be non-empty and free of whitespace, so `x-`, `x- foo`
 * and `X-Foo` are still reported. Extensions are top-level only: a key inside
 * `initiative:` is rejected by that object's strict schema.
 */
export const EXTENSION_KEY_PATTERN = /^x-\S+$/;

export function isExtensionMetadataKey(key: string): boolean {
  return EXTENSION_KEY_PATTERN.test(key);
}

/**
 * Unknown top-level keys on a parsed .openspec.yaml object. Extra keys are
 * stripped by ChangeMetadataSchema rather than rejected, so callers that want
 * to tell the author a key did nothing have to look at the raw object.
 * Extension keys (`x-*`) are not unknown: they are deliberately someone else's.
 */
export function listUnknownChangeMetadataKeys(parsed: unknown): string[] {
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return [];
  }
  const known = new Set<string>(CHANGE_METADATA_KNOWN_KEYS);
  return Object.keys(parsed as Record<string, unknown>)
    .filter((key) => !known.has(key) && !isExtensionMetadataKey(key))
    .sort();
}

/**
 * Human-readable warning for keys ChangeMetadataSchema strips. Names the
 * unknown keys, the keys that do exist, and (when present) why `skip_design`
 * is not `skip_specs`.
 */
export function formatUnknownChangeMetadataKeysMessage(keys: string[]): string {
  // The keys come from the file as written, so a quoted key can carry a
  // terminal escape; it is printed as inline text.
  const listed = keys.map((key) => sanitizeInline(key, 100)).join(', ');
  const known = [...CHANGE_METADATA_KNOWN_KEYS].join(', ');
  let message = CHANGE_METADATA_MESSAGES.unknownKeys(METADATA_FILENAME, listed, known);
  if (keys.some((key) => /^x-/i.test(key))) {
    message += CHANGE_METADATA_MESSAGES.extensionKeyHint;
  }
  if (keys.includes('skip_design')) {
    message += CHANGE_METADATA_MESSAGES.skipDesignNotSupported;
  }
  return message;
}

/**
 * Non-throwing read of unknown top-level keys. Missing, unreadable, or
 * unparseable files yield no keys: those failures already have their own
 * diagnostics on the read path.
 */
export function readUnknownChangeMetadataKeys(changeDir: string): string[] {
  let raw: string;
  try {
    raw = fs.readFileSync(path.join(changeDir, METADATA_FILENAME), 'utf-8');
  } catch {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = yaml.parse(raw);
  } catch {
    return [];
  }

  return listUnknownChangeMetadataKeys(parsed);
}

/**
 * Error thrown when change metadata validation fails.
 */
export class ChangeMetadataError extends Error {
  constructor(
    message: string,
    public readonly metadataPath: string,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'ChangeMetadataError';
  }
}

/**
 * Validates that a schema name is valid (exists in available schemas).
 *
 * @param schemaName - The schema name to validate
 * @param projectRoot - Optional project root for project-local schema resolution
 * @returns The validated schema name
 * @throws Error if schema is not found
 */
export function validateSchemaName(
  schemaName: string,
  projectRoot?: string
): string {
  const availableSchemas = listSchemas(projectRoot);
  if (!availableSchemas.includes(schemaName)) {
    throw new Error(
      CHANGE_METADATA_MESSAGES.unknownSchema(schemaName, availableSchemas.join(', '))
    );
  }
  return schemaName;
}

/**
 * Writes change metadata to .openspec.yaml in the change directory.
 *
 * Meant for a new file only (`createChange` refuses an existing change
 * directory). `ChangeMetadataSchema` strips unknown keys, including `x-`
 * extension keys, so a caller that rewrites an existing file must merge those
 * keys back from the raw YAML first or it silently deletes them.
 *
 * @param changeDir - The path to the change directory
 * @param metadata - The metadata to write
 * @param projectRoot - Optional project root for project-local schema resolution
 * @throws ChangeMetadataError if validation fails or write fails
 */
export function writeChangeMetadata(
  changeDir: string,
  metadata: ChangeMetadata,
  projectRoot?: string
): void {
  const metaPath = path.join(changeDir, METADATA_FILENAME);

  // Validate schema exists. A preset's schema is checked when it's linked.
  if (metadata.schema !== undefined) {
    validateSchemaName(metadata.schema, projectRoot);
  }

  // Validate with Zod
  const parseResult = ChangeMetadataSchema.safeParse(metadata);
  if (!parseResult.success) {
    throw new ChangeMetadataError(
      CHANGE_METADATA_MESSAGES.invalidMetadata(parseResult.error.message),
      metaPath
    );
  }

  // Write YAML file
  const content = yaml.stringify(parseResult.data);
  try {
    fs.writeFileSync(metaPath, content, 'utf-8');
  } catch (err) {
    const ioError = err instanceof Error ? err : new Error(String(err));
    throw new ChangeMetadataError(
      CHANGE_METADATA_MESSAGES.failedToWriteMetadata(ioError.message),
      metaPath,
      ioError
    );
  }
}

/**
 * Reads change metadata from .openspec.yaml in the change directory.
 *
 * @param changeDir - The path to the change directory
 * @param projectRoot - Optional project root for project-local schema resolution
 * @returns The validated metadata, or null if no metadata file exists
 * @throws ChangeMetadataError if the file exists but is invalid
 */
export function readChangeMetadata(
  changeDir: string,
  projectRoot?: string
): ChangeMetadata | null {
  const metaPath = path.join(changeDir, METADATA_FILENAME);

  if (!fs.existsSync(metaPath)) {
    return null;
  }

  let content: string;
  try {
    content = fs.readFileSync(metaPath, 'utf-8');
  } catch (err) {
    const ioError = err instanceof Error ? err : new Error(String(err));
    throw new ChangeMetadataError(
      CHANGE_METADATA_MESSAGES.failedToReadMetadata(ioError.message),
      metaPath,
      ioError
    );
  }

  let parsed: unknown;
  try {
    parsed = yaml.parse(content);
  } catch (err) {
    const parseError = err instanceof Error ? err : new Error(String(err));
    throw new ChangeMetadataError(
      CHANGE_METADATA_MESSAGES.invalidYaml(parseError.message),
      metaPath,
      parseError
    );
  }

  // Validate with Zod
  const parseResult = ChangeMetadataSchema.safeParse(parsed);
  if (!parseResult.success) {
    throw new ChangeMetadataError(
      CHANGE_METADATA_MESSAGES.invalidMetadata(parseResult.error.message),
      metaPath
    );
  }

  // Validate that the schema exists. With a preset, the schema comes from it.
  const { schema, preset } = parseResult.data;
  if (schema !== undefined && preset === undefined) {
    const availableSchemas = listSchemas(projectRoot);
    if (!availableSchemas.includes(schema)) {
      throw new ChangeMetadataError(
        CHANGE_METADATA_MESSAGES.unknownSchema(schema, availableSchemas.join(', ')),
        metaPath
      );
    }
  }

  return parseResult.data;
}

/**
 * Loads the preset a change uses, or undefined if it doesn't use one. Reads
 * only the metadata's `preset` field, so problems with other fields are left
 * for `readChangeMetadata` to report.
 *
 * @throws PresetError if the change's preset isn't linked or can't be used
 */
export function loadChangePreset(changeDir: string, projectRoot: string): Preset | undefined {
  const changeName = path.basename(changeDir);
  const unreadable = (): never => {
    const filePath = path.join(changeDir, METADATA_FILENAME);
    throw new PresetError(
      CHANGE_METADATA_MESSAGES.cantTellPreset(sanitizeInline(changeName, 100)),
      'preset_unreadable',
      { target: 'preset', fix: CHANGE_METADATA_MESSAGES.fixPresetInMetadata(filePath) }
    );
  };

  let content: string;
  try {
    content = fs.readFileSync(path.join(changeDir, METADATA_FILENAME), 'utf-8');
  } catch {
    return undefined;
  }

  let parsed: unknown;
  try {
    parsed = yaml.parse(content);
  } catch {
    return /^\s*(['"]?)preset\1\s*:/m.test(content) ? unreadable() : undefined;
  }
  const preset = (parsed as { preset?: unknown } | null)?.preset;
  if (preset === undefined) {
    return undefined;
  }
  if (typeof preset !== 'string' || preset.length === 0) {
    return unreadable();
  }
  return loadLinkedPreset(preset, projectRoot, changeName);
}

export interface ResolveSchemaForChangeOptions {
  metadata?: ChangeMetadata | null;
  /** Pre-read project config; suppresses the fallback config read when provided. */
  projectConfig?: ProjectConfig | null;
}

/**
 * Resolves the schema name for a change, with explicit override taking precedence.
 *
 * Resolution order:
 * 1. Explicit schema (if provided)
 * 2. Schema of the preset in .openspec.yaml metadata (if it names one)
 * 3. Schema from .openspec.yaml metadata (if exists)
 * 4. Schema from openspec/config.yaml (if exists)
 * 5. Default 'spec-driven'
 *
 * @param changeDir - The path to the change directory
 * @param explicitSchema - Optional explicit schema override
 * @param projectRootOverride - Optional project root
 * @param options - Optional pre-read metadata / project config
 * @returns The resolved schema name
 */
export function resolveSchemaForChange(
  changeDir: string,
  explicitSchema?: string,
  projectRootOverride?: string,
  options: ResolveSchemaForChangeOptions = {}
): string {
  const choice = chooseSchema(changeDir, explicitSchema, projectRootOverride, options);
  return typeof choice === 'string' ? choice : choice.schema.name;
}

/** A change's schema: its name, and the folder that its schema.yaml and templates are in. */
export interface ChangeSchema {
  name: string;
  dir: string;
}

/**
 * Resolves a change's schema name and folder. Presets can use schemas from their
 * own preset collection, which may share a name with another collection's schema.
 */
export function resolveChangeSchema(
  changeDir: string,
  explicitSchema?: string,
  projectRootOverride?: string,
  options: ResolveSchemaForChangeOptions = {}
): ChangeSchema {
  const choice = chooseSchema(changeDir, explicitSchema, projectRootOverride, options);
  if (typeof choice !== 'string') {
    return choice.schema;
  }
  const projectRoot = projectRootOverride ?? path.resolve(changeDir, '../../..');
  return { name: choice, dir: resolveSchemaDir(choice, projectRoot) };
}

/** Chooses a change's schema, as a schema's name or the preset that has it. */
function chooseSchema(
  changeDir: string,
  explicitSchema: string | undefined,
  projectRootOverride: string | undefined,
  options: ResolveSchemaForChangeOptions
): string | Preset {
  // Derive project root from changeDir (changeDir is typically projectRoot/openspec/changes/change-name)
  const projectRoot = projectRootOverride ?? path.resolve(changeDir, '../../..');

  // 1. Explicit override wins
  if (explicitSchema) {
    return explicitSchema;
  }

  // 2. Then the change's preset, and 3. its own schema
  let metadata: ChangeMetadata | null = null;
  if (options.metadata !== undefined) {
    metadata = options.metadata;
  } else {
    try {
      metadata = readChangeMetadata(changeDir, projectRoot);
    } catch {
      metadata = null;
    }
  }
  if (metadata?.preset) {
    return loadLinkedPreset(metadata.preset, projectRoot, path.basename(changeDir));
  }
  if (metadata?.schema) {
    return metadata.schema;
  }

  // 4. Try reading from project config when metadata is absent.
  // A provided snapshot (even null) suppresses the fallback read so the caller
  // parses config.yaml - and emits any warnings - exactly once per command.
  if (options.projectConfig !== undefined) {
    if (options.projectConfig?.schema) {
      return options.projectConfig.schema;
    }
  } else {
    try {
      const config = readProjectConfig(projectRoot);
      if (config?.schema) {
        return config.schema;
      }
    } catch {
      // If config read fails, fall back to default
    }
  }

  // 5. Default
  return 'spec-driven';
}

export interface MetadataMarker {
  /**
   * True when the metadata parses under ChangeMetadataSchema, sets
   * the requested boolean marker to true, and names a schema that loads.
   */
  declared: boolean;
  /**
   * Set when the marker cannot be honored: it appears in a file that
   * fails the metadata contract, or the metadata file exists but cannot be
   * read at all (so whether the marker is set cannot even be determined).
   */
  invalidReason?: string;
}

/** @deprecated Use MetadataMarker. */
export type SkipSpecsMarker = MetadataMarker;

/**
 * Non-throwing read of the skip_specs marker. The marker only counts when the
 * metadata would load for status/instructions: the file parses under
 * ChangeMetadataSchema, its schema name passes readChangeMetadata's
 * listSchemas membership check, AND the schema itself loads via resolveSchema
 * (a schema.yaml that exists but does not parse fails status just the same).
 * Validate and archive must never honor metadata the rest of the CLI rejects,
 * in either direction. The project root for schema resolution is derived from
 * changeDir exactly like resolveSchemaForChange (changeDir is
 * <root>/openspec/changes/<name>). Missing metadata means "not declared"; a
 * marker that cannot be honored yields invalidReason so callers can say why.
 */
export function readSkipSpecsMarker(changeDir: string): MetadataMarker {
  return readBooleanMarker(changeDir, 'skip_specs');
}

/**
 * Leitura sem lançar erro do marcador retire_capabilities, com exatamente a
 * semântica que `readSkipSpecsMarker` documenta acima.
 *
 * Controla a única ação do archive que remove um arquivo de `openspec/specs/`:
 * quando as entradas REMOVED de uma alteração levam o último requisito de uma
 * capability, o archive exclui o spec principal esvaziado em vez de abortar em
 * um spec que não consegue escrever (#1302). Declarado em vez de inferido
 * porque a exclusão só é recuperável a partir do git, então é decisão do autor.
 */
export function readRetireCapabilitiesMarker(changeDir: string): MetadataMarker {
  return readBooleanMarker(changeDir, 'retire_capabilities');
}

/**
 * Um marcador que não pode ser honrado, com a razão tornada segura para
 * impressão.
 *
 * Toda razão cita algo que o autor escreveu - um nome de schema, uma mensagem
 * do parser que o carrega, um erro de sistema de arquivos com um caminho - e os
 * chamadores a imprimem direto no terminal (`openspec archive`,
 * `openspec validate`). Um CR cru poderia forjar uma linha própria e um ESC
 * poderia redesenhar a tela, então caracteres de controle nunca saem daqui.
 */
function unhonorable(reason: string): MetadataMarker {
  return { declared: false, invalidReason: reason.replace(/[\u0000-\u001f\u007f]/g, '?') };
}

/**
 * Implementação compartilhada dos marcadores booleanos dos metadados da
 * alteração, indexada pelo nome do campo. Um corpo só, em vez de dois, para que
 * um marcador nunca passe a honrar metadados que o outro rejeita - que é todo o
 * sentido do contrato descrito acima.
 */
function readBooleanMarker(
  changeDir: string,
  key: 'skip_specs' | 'retire_capabilities'
): MetadataMarker {
  let raw: string;
  try {
    raw = fs.readFileSync(path.join(changeDir, METADATA_FILENAME), 'utf-8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return { declared: false };
    }
    // The file exists but cannot be read (EACCES, EISDIR, ...). Status and
    // instructions reject the change outright here, and whether a marker is
    // set cannot be determined - fail closed rather than let archive treat
    // the change as unmarked while every metadata-reading surface errors.
    const message =
      err instanceof Error ? err.message : String(err);
    return unhonorable(CHANGE_METADATA_MESSAGES.markerMetadataUnreadable(message));
  }

  let parsed: unknown;
  try {
    parsed = yaml.parse(raw);
  } catch {
    // Anchored so a comment like "# maybe add skip_specs later" does not
    // claim the marker was set.
    const mentioned = new RegExp(`^\\s*(['"]?)${key}\\1\\s*:`, 'm').test(raw);
    return mentioned
      ? unhonorable(CHANGE_METADATA_MESSAGES.markerNotValidYaml)
      : { declared: false };
  }

  const result = ChangeMetadataSchema.safeParse(parsed);
  if (result.success) {
    if (result.data[key] !== true) {
      return { declared: false };
    }
    // Schema loading is checked only when the marker is set: a broken schema
    // on an ordinary change is status's problem to report, but honoring a
    // marker that status rejects would let validate/archive pass what the
    // rest of the CLI refuses to load. The membership check mirrors
    // readChangeMetadata (which rejects names like 'spec-driven.yaml' that
    // resolveSchema alone would normalize and accept); resolveSchema then
    // proves the schema actually parses. Any failure fails closed.
    try {
      const projectRoot = path.resolve(changeDir, '../../..');
      const { schema, preset } = result.data;
      if (preset !== undefined) {
        loadLinkedPreset(preset, projectRoot, path.basename(changeDir));
      } else if (schema !== undefined) {
        if (!listSchemas(projectRoot).includes(schema)) {
          return unhonorable(CHANGE_METADATA_MESSAGES.markerUnknownSchema(schema));
        }
        resolveSchema(schema, projectRoot);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return unhonorable(message);
    }
    return { declared: true };
  }

  // Key presence, not value: skip_specs: "yes" must surface as unhonorable,
  // not vanish while the zero-delta guidance tells the user to set the very
  // marker they set. An explicit skip_specs: false is the opposite of setting
  // the marker, so it must not drag unrelated metadata problems into
  // validate - the change simply is not marked.
  const markerMentioned =
    typeof parsed === 'object' &&
    parsed !== null &&
    key in parsed &&
    (parsed as Record<string, unknown>)[key] !== false;
  if (markerMentioned) {
    const first = result.error.issues[0];
    const where = first.path.length > 0 ? `${first.path.join('.')}: ` : '';
    return unhonorable(`${where}${first.message}`);
  }
  return { declared: false };
}
