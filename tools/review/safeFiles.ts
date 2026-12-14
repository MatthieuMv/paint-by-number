import { realpathSync, statSync } from "node:fs";
import { join, sep } from "node:path";

/**
 * The file that a web address names inside a folder, or undefined when there is none.
 * Nothing outside the folder is ever found, neither with "..", nor through a link.
 */
export function fileInside(folder: string, address: string): string | undefined {
  try {
    const root = realpathSync(folder);
    const file = realpathSync(join(root, decodeURIComponent(address)));
    return file.startsWith(root + sep) && statSync(file).isFile() ? file : undefined;
  } catch {
    // A broken address, or no such file.
    return undefined;
  }
}
