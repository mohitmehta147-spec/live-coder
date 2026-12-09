import { access, copyFile } from "node:fs/promises";
import { resolve } from "node:path";

const shellPath = resolve("dist/client/_shell.html");
const indexPath = resolve("dist/client/index.html");

try {
  await access(shellPath);
  await copyFile(shellPath, indexPath);
  console.log("Copied the generated SPA shell to dist/client/index.html.");
} catch {
  try {
    await access(indexPath);
    console.warn(
      "[Hostinger build] The SPA shell was not generated; keeping the existing client index.html.",
    );
  } catch {
    console.error(
      "[Hostinger build] No SPA shell was generated. See the prerender page failure above for the underlying error.",
    );
    process.exitCode = 1;
  }
}