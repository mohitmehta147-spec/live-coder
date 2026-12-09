import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const pluginPath = resolve(
  "node_modules/@tanstack/start-plugin-core/dist/esm/prerender.js",
);

let source;
try {
  source = await readFile(pluginPath, "utf8");
} catch {
  console.error(
    `[build diagnostics] Could not find the pinned prerender plugin at ${pluginPath}`,
  );
  process.exit(1);
}

if (!source.includes("Prerender page failure:")) {
  const catchPattern =
    /(\t*)\} catch \(error\) \{\n(\t*)if \(retries < \(prerenderOptions\.retryCount \?\? 0\)\) \{/;
  const updated = source.replace(
    catchPattern,
    (_match, catchIndent, bodyIndent) =>
      [
        `${catchIndent}} catch (error) {`,
        `${bodyIndent}const rawDetails = error instanceof Error ? error.stack || error.message : String(error);`,
        `${bodyIndent}const details = rawDetails.replace(/Bearer\\s+\\S+/gi, "Bearer [redacted]").replace(/((?:password|secret|api[_-]?key|token)\\s*[:=]\\s*)[^\\s,;]+/gi, "$1[redacted]");`,
        `${bodyIndent}logger.error("Prerender page failure: " + page.path + ": " + details);`,
        `${bodyIndent}if (retries < (prerenderOptions.retryCount ?? 0)) {`,
      ].join("\n"),
  );

  if (updated === source) {
    console.error(
      "[build diagnostics] The pinned prerender plugin changed shape; no patch was applied.",
    );
    process.exit(1);
  }

  await writeFile(pluginPath, updated, "utf8");
}

console.log("[build diagnostics] Prerender errors will include their stack trace.");