import * as nodeFs from 'fs';
import path from 'path';
import { FILE_SYSTEM_MESSAGES } from '../messages/index.js';
import { detectLineEnding, matchLineEnding } from './line-endings.js';

const fs = nodeFs.promises;
const { constants: fsConstants } = nodeFs;

function hasOwnerGroupOrOtherWriteBit(stats: nodeFs.Stats): boolean {
  return (stats.mode & 0o222) !== 0;
}

function hasOwnerGroupOrOtherExecuteBit(stats: nodeFs.Stats): boolean {
  return (stats.mode & 0o111) !== 0;
}

async function hasWritableModeAndAccess(targetPath: string): Promise<boolean> {
  try {
    const stats = await fs.stat(targetPath);

    // POSIX root can often write despite mode bits, but OpenSpec should respect
    // explicit read-only file/directory modes when deciding whether an install
    // path is user-writable. This also keeps permission checks deterministic in
    // root-run CI containers. On Windows, chmod mode bits are not authoritative,
    // so rely on fs.access below.
    if (process.platform !== 'win32' && !hasOwnerGroupOrOtherWriteBit(stats)) {
      return false;
    }
    if (process.platform !== 'win32' && stats.isDirectory() && !hasOwnerGroupOrOtherExecuteBit(stats)) {
      return false;
    }

    const accessMode = stats.isDirectory()
      ? fsConstants.W_OK | fsConstants.X_OK
      : fsConstants.W_OK;
    await fs.access(targetPath, accessMode);
    return true;
  } catch {
    return false;
  }
}

function isMarkerOnOwnLine(content: string, markerIndex: number, markerLength: number): boolean {
  let leftIndex = markerIndex - 1;
  while (leftIndex >= 0 && content[leftIndex] !== '\n') {
    const char = content[leftIndex];
    if (char !== ' ' && char !== '\t' && char !== '\r') {
      return false;
    }
    leftIndex--;
  }

  let rightIndex = markerIndex + markerLength;
  while (rightIndex < content.length && content[rightIndex] !== '\n') {
    const char = content[rightIndex];
    if (char !== ' ' && char !== '\t' && char !== '\r') {
      return false;
    }
    rightIndex++;
  }

  return true;
}

function findMarkerIndex(
  content: string,
  marker: string,
  fromIndex = 0
): number {
  let currentIndex = content.indexOf(marker, fromIndex);

  while (currentIndex !== -1) {
    if (isMarkerOnOwnLine(content, currentIndex, marker.length)) {
      return currentIndex;
    }

    currentIndex = content.indexOf(marker, currentIndex + marker.length);
  }

  return -1;
}

export class FileSystemUtils {
  /**
   * Converts a path to use forward slashes (POSIX style).
   * Essential for cross-platform compatibility with glob libraries like tinyglobby.
   */
  static toPosixPath(p: string): string {
    return p.replace(/\\/g, '/');
  }

  /**
   * Returns a canonical absolute path when the target exists.
   * Falls back to path.resolve() so callers can still produce a stable absolute path.
   */
  /**
   * Raiz do projeto na forma canônica do sistema de arquivos.
   *
   * Use isto — e não `process.cwd()` direto — sempre que a raiz for usada para
   * derivar caminhos que depois entram numa comparação (`path.relative`,
   * `assertPathWithin`, fingerprints). A descoberta de artefatos devolve
   * caminhos já canonicalizados, então uma raiz na grafia que o `cwd` tiver
   * faz `path.relative` comparar duas grafias do mesmo caminho e produzir um
   * relativo que escapa da raiz.
   *
   * No Linux e no macOS o `cwd` já vem resolvido, então isto é um no-op. No
   * Windows os caminhos curtos 8.3 (`RUNNER~1` × `runneradmin`) fazem as
   * grafias divergirem de verdade.
   */
  static canonicalProjectRoot(): string {
    return this.canonicalizeExistingPath(process.cwd());
  }

  static canonicalizeExistingPath(targetPath: string): string {
    try {
      // Prefer the native resolver so Windows short-path aliases are expanded.
      return nodeFs.realpathSync.native(targetPath);
    } catch {
      try {
        return nodeFs.realpathSync(targetPath);
      } catch {
        return path.resolve(targetPath);
      }
    }
  }

  /**
   * Recusa um alvo que sai do diretório permitido, inclusive através de um
   * link simbólico existente no próprio alvo ou em um de seus diretórios pais.
   * Sufixos ainda inexistentes são resolvidos a partir do ancestral existente
   * mais próximo.
   */
  static assertPathWithin(allowedDirectory: string, targetPath: string): void {
    const resolvedDirectory = path.resolve(allowedDirectory);
    const resolvedTarget = path.resolve(targetPath);

    if (!this.isPathWithin(resolvedDirectory, resolvedTarget)) {
      throw new Error(FILE_SYSTEM_MESSAGES.pathOutsideAllowedDirectory(targetPath));
    }

    const canonicalDirectory = this.canonicalizePotentialPath(resolvedDirectory);
    const canonicalTarget = this.canonicalizePotentialPath(resolvedTarget);
    if (!this.isPathWithin(canonicalDirectory, canonicalTarget)) {
      throw new Error(FILE_SYSTEM_MESSAGES.pathOutsideAllowedDirectory(targetPath));
    }
  }

  /**
   * Like assertPathWithin, but a targetPath that is itself a symlink may
   * resolve outside allowedDirectory, so a project can keep a managed
   * directory (for example openspec/changes) in another repository. Its parent
   * must still be confined and the link must resolve to an existing path.
   */
  static assertPathWithinAllowingLinkedLeaf(allowedDirectory: string, targetPath: string): void {
    const resolvedTarget = path.resolve(targetPath);
    let isLink = false;
    try {
      isLink = nodeFs.lstatSync(resolvedTarget).isSymbolicLink();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }

    if (!isLink) {
      this.assertPathWithin(allowedDirectory, resolvedTarget);
      return;
    }

    this.assertPathWithin(allowedDirectory, path.dirname(resolvedTarget));
    // Throws for a dangling link, which cannot be proven to be a directory.
    nodeFs.realpathSync.native(resolvedTarget);
  }

  static resolveProjectArtifactPath(projectPath: string, artifactPath: string): string {
    if (path.isAbsolute(artifactPath)) {
      throw new Error(FILE_SYSTEM_MESSAGES.refusingArtifactOutsideProject(artifactPath));
    }

    const targetPath = path.join(projectPath, artifactPath);
    this.assertPathWithin(projectPath, targetPath);
    return targetPath;
  }

  static assertProjectArtifactPath(projectPath: string, targetPath: string): void {
    this.assertPathWithin(projectPath, targetPath);
  }

  private static isPathWithin(allowedDirectory: string, targetPath: string): boolean {
    const relative = path.relative(allowedDirectory, targetPath);
    return (
      relative === '' ||
      (relative !== '..' &&
        !relative.startsWith(`..${path.sep}`) &&
        !path.isAbsolute(relative))
    );
  }

  private static canonicalizePotentialPath(targetPath: string): string {
    let existingPath = targetPath;
    const missingSegments: string[] = [];

    while (true) {
      try {
        // lstat distingue um caminho inexistente de um link simbólico pendente.
        // Um link pendente não pode ser provado confinado, então o realpath
        // precisa falhar nele.
        nodeFs.lstatSync(existingPath);
        const canonicalExisting = nodeFs.realpathSync.native(existingPath);
        return path.resolve(canonicalExisting, ...missingSegments);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code !== 'ENOENT') {
          throw error;
        }

        try {
          if (nodeFs.lstatSync(existingPath).isSymbolicLink()) {
            throw new Error(FILE_SYSTEM_MESSAGES.danglingSymbolicLink(existingPath));
          }
        } catch (lstatError) {
          if ((lstatError as NodeJS.ErrnoException).code !== 'ENOENT') {
            throw lstatError;
          }
        }

        const parent = path.dirname(existingPath);
        if (parent === existingPath) {
          throw new Error(FILE_SYSTEM_MESSAGES.noExistingParent(targetPath));
        }
        missingSegments.unshift(path.basename(existingPath));
        existingPath = parent;
      }
    }
  }

  private static isWindowsBasePath(basePath: string): boolean {
    return /^[A-Za-z]:[\\/]/.test(basePath) || basePath.startsWith('\\');
  }

  private static normalizeSegments(segments: string[]): string[] {
    return segments
      .flatMap((segment) => segment.split(/[\\/]+/u))
      .filter((part) => part.length > 0);
  }

  static joinPath(basePath: string, ...segments: string[]): string {
    const normalizedSegments = this.normalizeSegments(segments);

    if (this.isWindowsBasePath(basePath)) {
      const normalizedBasePath = path.win32.normalize(basePath);
      return normalizedSegments.length
        ? path.win32.join(normalizedBasePath, ...normalizedSegments)
        : normalizedBasePath;
    }

    const posixBasePath = basePath.replace(/\\/g, '/');

    return normalizedSegments.length
      ? path.posix.join(posixBasePath, ...normalizedSegments)
      : path.posix.normalize(posixBasePath);
  }

  static async createDirectory(dirPath: string): Promise<void> {
    await fs.mkdir(dirPath, { recursive: true });
  }

  static async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        console.debug(FILE_SYSTEM_MESSAGES.unableToCheckFileExists(filePath, error.message));
      }
      return false;
    }
  }

  /**
   * Finds the first existing parent directory by walking up the directory tree.
   * @param dirPath Starting directory path
   * @returns The first existing directory path, or null if root is reached without finding one
   */
  private static async findFirstExistingDirectory(dirPath: string): Promise<string | null> {
    let currentDir = dirPath;

    while (true) {
      try {
        const stats = await fs.stat(currentDir);
        if (stats.isDirectory()) {
          return currentDir;
        }
        // Path component exists but is not a directory (edge case)
        console.debug(FILE_SYSTEM_MESSAGES.pathComponentNotDir(currentDir));
        return null;
      } catch (error: any) {
        if (error.code === 'ENOENT') {
          // Directory doesn't exist, move up one level
          const parentDir = path.dirname(currentDir);
          if (parentDir === currentDir) {
            // Reached filesystem root without finding existing directory
            return null;
          }
          currentDir = parentDir;
        } else {
          // Unexpected error (permissions, I/O error, etc.)
          console.debug(FILE_SYSTEM_MESSAGES.errorCheckingDir(currentDir, error.message));
          return null;
        }
      }
    }
  }

  static async canWriteFile(filePath: string): Promise<boolean> {
    try {
      const stats = await fs.stat(filePath);

      if (stats.isDirectory()) {
        return hasWritableModeAndAccess(filePath);
      }

      if (!stats.isFile()) {
        return true;
      }

      return hasWritableModeAndAccess(filePath);
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        // File doesn't exist - find first existing parent directory and check its permissions
        const parentDir = path.dirname(filePath);
        const existingDir = await this.findFirstExistingDirectory(parentDir);

        if (existingDir === null) {
          // No existing parent directory found (edge case)
          return false;
        }

        // Check if the existing parent directory is writable.
        return hasWritableModeAndAccess(existingDir);
      }

      console.debug(FILE_SYSTEM_MESSAGES.unableToDetermineWritePermissions(filePath, error.message));
      return false;
    }
  }

  static async directoryExists(dirPath: string): Promise<boolean> {
    try {
      const stats = await fs.stat(dirPath);
      return stats.isDirectory();
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        console.debug(FILE_SYSTEM_MESSAGES.unableToCheckDirExists(dirPath, error.message));
      }
      return false;
    }
  }

  static async writeFile(filePath: string, content: string): Promise<void> {
    const dir = path.dirname(filePath);
    await this.createDirectory(dir);
    await fs.writeFile(filePath, content, 'utf-8');
  }

  static async readFile(filePath: string): Promise<string> {
    return await fs.readFile(filePath, 'utf-8');
  }

  static async updateFileWithMarkers(
    filePath: string,
    content: string,
    startMarker: string,
    endMarker: string
  ): Promise<void> {
    let existingContent = '';
    // The managed block is composed with '\n', so splicing it into a CRLF file
    // would leave mixed endings behind. bash reports a stray '\r' in .bashrc as
    // "$'\r': command not found", so settle the whole file on the convention it
    // already used. A file that does not exist yet stays LF.
    let originalContent: string | undefined;

    if (await this.fileExists(filePath)) {
      existingContent = await this.readFile(filePath);
      originalContent = existingContent;

      const startIndex = findMarkerIndex(existingContent, startMarker);
      const endIndex = startIndex !== -1
        ? findMarkerIndex(existingContent, endMarker, startIndex + startMarker.length)
        : findMarkerIndex(existingContent, endMarker);

      if (startIndex !== -1 && endIndex !== -1) {
        if (endIndex < startIndex) {
          throw new Error(
            FILE_SYSTEM_MESSAGES.endMarkerBeforeStart(filePath)
          );
        }

        const before = existingContent.substring(0, startIndex);
        const after = existingContent.substring(endIndex + endMarker.length);
        existingContent = before + startMarker + '\n' + content + '\n' + endMarker + after;
      } else if (startIndex === -1 && endIndex === -1) {
        existingContent = startMarker + '\n' + content + '\n' + endMarker + '\n\n' + existingContent;
      } else {
        throw new Error(FILE_SYSTEM_MESSAGES.invalidMarkerState(filePath, startIndex !== -1, endIndex !== -1));
      }
    } else {
      existingContent = startMarker + '\n' + content + '\n' + endMarker;
    }

    await this.writeFile(
      filePath,
      originalContent === undefined
        ? existingContent
        : matchLineEnding(existingContent, originalContent)
    );
  }

  static async ensureWritePermissions(dirPath: string): Promise<boolean> {
    try {
      // If directory doesn't exist, check parent directory permissions
      if (!await this.directoryExists(dirPath)) {
        const parentDir = path.dirname(dirPath);
        if (!await this.directoryExists(parentDir)) {
          await this.createDirectory(parentDir);
        }
        return await this.ensureWritePermissions(parentDir);
      }

      const testFile = path.join(dirPath, '.openspec-test-' + Date.now() + '-' + Math.random().toString(36).slice(2));
      await fs.writeFile(testFile, '');

      // On Windows, file may be temporarily locked by antivirus or indexing services.
      // Retry unlink with a small delay if it fails.
      const maxRetries = 3;
      for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
          await fs.unlink(testFile);
          break;
        } catch (unlinkError: any) {
          if (attempt === maxRetries - 1) {
            // Last attempt failed, but we successfully wrote the file, so permissions are OK
            // Just log and continue - the temp file will be cleaned up eventually
            console.debug(FILE_SYSTEM_MESSAGES.couldNotCleanUpTestFile(testFile, unlinkError.message));
          } else {
            // Wait briefly before retrying (Windows file lock release)
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
        }
      }
      return true;
    } catch (error: any) {
      console.debug(FILE_SYSTEM_MESSAGES.insufficientPermissions(dirPath, error.message));
      return false;
    }
  }
}

/**
 * The marker block `removeMarkerBlock` would remove, markers included, found
 * by exactly the same rules (markers on their own lines), or undefined when
 * there is none. Checking this span is checking what removal deletes.
 */
export function findMarkerBlock(
  content: string,
  startMarker: string,
  endMarker: string
): string | undefined {
  const startIndex = findMarkerIndex(content, startMarker);
  if (startIndex === -1) return undefined;
  const endIndex = findMarkerIndex(content, endMarker, startIndex + startMarker.length);
  if (endIndex === -1) return undefined;
  return content.slice(startIndex, endIndex + endMarker.length);
}

/**
 * Removes a marker block from file content.
 * Only removes markers that are on their own lines (ignores inline mentions).
 * Cleans up double blank lines that may result from removal.
 *
 * @param content - File content with markers
 * @param startMarker - The start marker string
 * @param endMarker - The end marker string
 * @returns Content with marker block removed, or original content if markers not found/invalid
 */
export function removeMarkerBlock(
  content: string,
  startMarker: string,
  endMarker: string
): string {
  const startIndex = findMarkerIndex(content, startMarker);
  const endIndex = startIndex !== -1
    ? findMarkerIndex(content, endMarker, startIndex + startMarker.length)
    : findMarkerIndex(content, endMarker);

  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    return content;
  }

  // Find the start of the line containing the start marker
  let lineStart = startIndex;
  while (lineStart > 0 && content[lineStart - 1] !== '\n') {
    lineStart--;
  }

  // Find the end of the line containing the end marker
  let lineEnd = endIndex + endMarker.length;
  while (lineEnd < content.length && content[lineEnd] !== '\n') {
    lineEnd++;
  }
  // Include the trailing newline if present
  if (lineEnd < content.length && content[lineEnd] === '\n') {
    lineEnd++;
  }

  const before = content.substring(0, lineStart);
  const after = content.substring(lineEnd);

  // The file's own newline, used for every ending this function writes. The
  // blank-line collapse below rebuilds the separator it matched, so spelling it
  // '\n' would leave a CRLF file with a mixed pair wherever a run was collapsed
  // - the stray '\r' that bash reports as "$'\r': command not found".
  //
  // Dominant rather than "contains a CRLF anywhere", so that one stray CRLF in
  // an otherwise-LF file does not pull the whole rewrite to CRLF. This is the
  // same reading matchLineEnding uses, so both write paths agree.
  const newline = detectLineEnding(content) ?? '\n';

  // Clean up double blank lines (handle both Unix \n and Windows \r\n)
  let result = before + after;
  result = result.replace(/(\r?\n){3,}/g, newline + newline);

  // Trim trailing whitespace but preserve leading whitespace and original newline style
  if (result.trimEnd() === '') {
    return '';
  }
  return result.trimEnd() + newline;
}

const PRIVATE_FILE_MODE = 0o600;

export async function writeFileAtomically(
  filePath: string,
  content: string,
  permissions?: { mode: number; gid?: number }
): Promise<void> {
  const dirPath = path.dirname(filePath);
  await FileSystemUtils.createDirectory(dirPath);
  const tempPath = path.join(
    dirPath,
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
  );

  try {
    await fs.writeFile(tempPath, content, {
      encoding: 'utf-8',
      mode: PRIVATE_FILE_MODE,
    });
    // Keep the temporary file private until complete. An explicit chmod
    // preserves shared project permissions even under a stricter umask.
    if (permissions) {
      const { mode, gid } = permissions;
      if (process.platform !== 'win32' && gid !== undefined && (await fs.stat(tempPath)).gid !== gid) {
        await fs.chown(tempPath, -1, gid);
      }
      await fs.chmod(tempPath, mode);
    }
    await fs.rename(tempPath, filePath);
  } catch (error) {
    await fs.rm(tempPath, { force: true }).catch(() => undefined);
    throw error;
  }
}
