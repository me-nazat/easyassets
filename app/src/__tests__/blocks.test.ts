import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import {
  ALL_BLOCK_METAS,
  BLOCK_CATEGORIES,
  BLOCK_MANIFEST,
  buildBlockCopySnippet,
  getBlockPageUsage,
  MANIFEST_BY_ID,
  REFERENCE_BLOCK_MAPPING,
  ROUTE_COMPOSITIONS,
} from "@/blocks";
import { BLOCKS, BLOCK_BY_ID } from "@/blocks/registry";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";

const PLACEHOLDER_RE = /\b(?:lorem|ipsum|item\s*1|foo|foo[\s_-]*bar|bar[\s_-]*baz|placeholder\s+text|xxx)\b/i;

describe("Block Catalogue Registry & Contract Verification", () => {
  it("registers >= 40 self-contained blocks and aligns manifest + registry + reference mapping", () => {
    expect(BLOCKS.length).toBeGreaterThanOrEqual(40);
    expect(BLOCK_MANIFEST.length).toBe(BLOCKS.length);
    expect(ALL_BLOCK_METAS.length).toBe(BLOCKS.length);

    for (const block of BLOCKS) {
      expect(BLOCK_CATEGORIES).toContain(block.meta.category);
      expect(MANIFEST_BY_ID.has(block.meta.id)).toBe(true);
      expect(BLOCK_BY_ID.get(block.meta.id)).toBe(block);
    }

    for (const ref of REFERENCE_BLOCK_MAPPING) {
      expect(BLOCK_BY_ID.has(ref.blockId)).toBe(true);
    }
  });

  it("renders every block cleanly with defaultProps and example, enforcing pure JSON and real product copy", () => {
    for (const block of BLOCKS) {
      const { meta, Component } = block;

      // JSON round-trip (Rule B5)
      expect(JSON.parse(JSON.stringify(meta.defaultProps))).toEqual(meta.defaultProps);
      expect(JSON.parse(JSON.stringify(meta.example))).toEqual(meta.example);

      // No lorem ipsum / placeholder strings (Rule B8)
      const combined = `${meta.summary} ${JSON.stringify(meta.defaultProps)} ${JSON.stringify(meta.example)}`;
      expect(PLACEHOLDER_RE.test(combined)).toBe(false);

      // Default props render cleanly without throwing
      const htmlDefault = renderToStaticMarkup(createElement(Component, meta.defaultProps));
      expect(htmlDefault.length).toBeGreaterThan(0);

      // Example props render cleanly without throwing
      const htmlExample = renderToStaticMarkup(createElement(Component, meta.example));
      expect(htmlExample.length).toBeGreaterThan(0);
    }
  });

  it("resolves every page descriptor ID in ROUTE_COMPOSITIONS to a live block without planned entries", () => {
    const usedIds = new Set<string>();
    for (const comp of ROUTE_COMPOSITIONS) {
      expect(comp.blocks.length).toBeGreaterThan(0);
      for (const desc of comp.blocks) {
        const block = BLOCK_BY_ID.get(desc.id);
        expect(block, `Missing block "${desc.id}" referenced in ${comp.route}`).toBeDefined();
        expect(block!.meta.status).not.toBe("planned");
        usedIds.add(desc.id);
      }
    }

    // Every single shipped block must have accurate build-time usage metrics
    for (const block of BLOCKS) {
      expect(usedIds.has(block.meta.id), `Unused registered block "${block.meta.id}"`).toBe(true);
      expect(getBlockPageUsage(block.meta.id).length).toBeGreaterThanOrEqual(1);
    }
  });

  it("renders explicit unknown-block marker in non-production when BlockRenderer receives invalid ID", () => {
    const html = renderToStaticMarkup(
      createElement(BlockRenderer, {
        descriptor: { id: "nonexistent-block-id" },
      })
    );
    expect(html).toContain("Unknown block");
    expect(html).toContain("nonexistent-block-id");
  });

  it("produces type-valid copy-paste TSX snippets across all 41 blocks", () => {
    const appDir = process.cwd();
    const tsconfigPath = path.join(appDir, "tsconfig.json");
    const parsedConfig = ts.readConfigFile(tsconfigPath, (f) => fs.readFileSync(f, "utf8"));
    const compilerConfig = ts.parseJsonConfigFileContent(parsedConfig.config, ts.sys, appDir);

    const snippets = BLOCK_MANIFEST.map((entry, idx) => {
      const code = buildBlockCopySnippet(entry.meta, entry.importName, entry.meta.defaultProps);
      return {
        id: entry.meta.id,
        fileName: path.join(appDir, `src/__virtual_snippet_${idx}.tsx`),
        source: `${code.replace(/\n\n<([A-Za-z0-9_]+)/, `\n\nexport function Demo${idx}() {\n  return (<$1`).replace(/\/>\s*$/, "/>);\n}")}`,
      };
    });

    const virtualMap = new Map(snippets.map((s) => [path.resolve(s.fileName), s.source]));
    const defaultHost = ts.createCompilerHost(compilerConfig.options);
    const customHost: ts.CompilerHost = {
      ...defaultHost,
      fileExists: (fileName) => virtualMap.has(path.resolve(fileName)) || defaultHost.fileExists(fileName),
      readFile: (fileName) => virtualMap.get(path.resolve(fileName)) ?? defaultHost.readFile(fileName),
      getSourceFile: (fileName, languageVersion, onError, shouldCreateNewSourceFile) => {
        const v = virtualMap.get(path.resolve(fileName));
        if (v !== undefined) {
          return ts.createSourceFile(fileName, v, languageVersion);
        }
        return defaultHost.getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile);
      },
    };

    const program = ts.createProgram(
      snippets.map((s) => s.fileName),
      { ...compilerConfig.options, noEmit: true },
      customHost
    );

    const errors: string[] = [];
    for (const s of snippets) {
      const sf = program.getSourceFile(s.fileName);
      if (!sf) continue;
      for (const diag of program.getSemanticDiagnostics(sf)) {
        errors.push(`[${s.id}] ${ts.flattenDiagnosticMessageText(diag.messageText, " ")}`);
      }
    }

    expect(errors).toEqual([]);
  });
});
