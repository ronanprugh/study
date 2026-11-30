/** File types the importer reads. */
const SUPPORTED = /\.(csv|tsv|txt|html?)$/i;

/** Importable, non-hidden files (skips .DS_Store, ._foo, etc.). */
export function isSupportedFile(name: string): boolean {
  const base = name.split("/").pop() ?? name;
  return !base.startsWith(".") && SUPPORTED.test(base);
}

/** Path inside a picked/dropped folder, else the plain file name. */
export function displayPath(file: File): string {
  return file.webkitRelativePath || file.name;
}

/** Splits files into importable ones (sorted by path) and a skipped count. */
export function selectImportable(files: File[]): {
  files: File[];
  skipped: number;
} {
  const ok = files.filter((f) => isSupportedFile(displayPath(f)));
  ok.sort((a, b) =>
    displayPath(a).localeCompare(displayPath(b), undefined, {
      numeric: true,
    }),
  );
  return { files: ok, skipped: files.length - ok.length };
}

function readAllEntries(dir: FileSystemDirectoryEntry) {
  const reader = dir.createReader();
  const all: FileSystemEntry[] = [];
  // readEntries returns results in batches; keep reading until empty.
  return new Promise<FileSystemEntry[]>((resolve, reject) => {
    const next = () =>
      reader.readEntries((batch) => {
        if (batch.length === 0) resolve(all);
        else {
          all.push(...batch);
          next();
        }
      }, reject);
    next();
  });
}

async function walk(entry: FileSystemEntry, prefix: string): Promise<File[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) =>
      (entry as FileSystemFileEntry).file(resolve, reject),
    );
    // Keep the folder path for display/sorting, like webkitRelativePath.
    Object.defineProperty(file, "webkitRelativePath", {
      value: prefix + file.name,
    });
    return [file];
  }
  if (entry.isDirectory) {
    const children = await readAllEntries(entry as FileSystemDirectoryEntry);
    const nested = await Promise.all(
      children.map((c) => walk(c, `${prefix}${entry.name}/`)),
    );
    return nested.flat();
  }
  return [];
}

/**
 * Every file in a drop, descending into dropped folders. Falls back to the
 * flat file list where the entries API isn't available.
 */
export async function filesFromDrop(dt: DataTransfer): Promise<File[]> {
  const entries = Array.from(dt.items ?? [])
    .map((item) => item.webkitGetAsEntry?.())
    .filter((e): e is FileSystemEntry => !!e);
  if (entries.length === 0) return Array.from(dt.files);
  const nested = await Promise.all(entries.map((e) => walk(e, "")));
  return nested.flat();
}
