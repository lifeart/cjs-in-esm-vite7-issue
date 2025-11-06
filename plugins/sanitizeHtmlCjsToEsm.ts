// plugins/sanitizeHtmlCjsToEsm.ts
import type { Plugin } from 'vite';
import { build as esbuild } from 'esbuild';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

export function sanitizeHtmlCjsToEsm(): Plugin {
  const VIRTUAL_ID = '\0sanitize-html-esm';
  let cachedCode: string | null = null; // in-memory cache per dev/build run

  // Resolve the actual CJS entry of sanitize-html once up front
  // (throws immediately if the dependency is missing).
  const sanitizeHtmlEntry = (() => {
    // Prefer the package main resolution (CJS), esbuild will follow its graph.
    const resolved = require.resolve('sanitize-html');
    return resolved;
  })();

  return {
    name: 'sanitize-html-cjs-to-esm',
    enforce: 'pre',

    // 1) Redirect bare import to our virtual module.
    resolveId(source) {
      if (source === 'sanitize-html') return VIRTUAL_ID;
      return null;
    },

    // 2) On load, build CJS → ESM once using esbuild and return the code.
    async load(id) {
      if (id !== VIRTUAL_ID) return null;

      if (cachedCode) return cachedCode;

      const result = await esbuild({
        entryPoints: [sanitizeHtmlEntry],
        bundle: true,
        format: 'esm',
        platform: 'browser',
        // Keep names for better DX; toggle if you want smaller output.
        minify: false,
        sourcemap: 'inline',
        write: false,
        // If sanitize-html (or its deps) reference process.env, define it.
        define: {
          'process.env.NODE_ENV': JSON.stringify(
            process.env.NODE_ENV ?? 'development',
          ),
        },
        // Make sure any accidental Node built-ins become stubs (rare here).
        // Alternatively, you can mark them as external to fail fast:
        // external: ['fs', 'path', 'url', 'module'],
        inject: [],
        // Give esbuild a stable working directory for nicer source paths.
        absWorkingDir: process.cwd(),
        // Name the output file to keep devtools tidy.
        outfile: path.join(process.cwd(), 'virtual-sanitize-html.esm.js'),
      });

      const out = result.outputFiles?.[0]?.text;
      if (!out) {
        throw new Error(
          '[sanitize-html-cjs-to-esm] esbuild produced no output',
        );
      }
      cachedCode = out;
      return cachedCode;
    },
  };
}
