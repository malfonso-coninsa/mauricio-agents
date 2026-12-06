/**
 * Every page and route handler appears in the route × role matrix (tdd-edge-cases).
 * Skipped in Sandbox projects (no login). Server Actions are reviewed by Mauro for now.
 */

import { existsSync } from "node:fs";
import { finding, isSandbox, listFiles, projectConfig, read } from "./lib.mjs";

const ENTRY = /^app\/(?:(.*)\/)?(page\.tsx|route\.ts)$/;

/** app/(auth)/clientes/[id]/page.tsx → /clientes/[id] */
export function routeOf(file) {
  const m = ENTRY.exec(file);
  if (!m) return null;
  const segments = (m[1] ?? "").split("/").filter((s) => s && !/^\(.*\)$/.test(s) && !s.startsWith("@"));
  return `/${segments.join("/")}`;
}

const authzMatrixCheck = {
  name: "authz-matrix",
  run() {
    if (isSandbox()) return [];
    const routes = listFiles().map((f) => [f, routeOf(f)]).filter(([, r]) => r);
    if (routes.length === 0) return [];
    const files = projectConfig().authzMatrixFiles.filter((f) => existsSync(f));
    if (files.length === 0) {
      return [finding(
        "tests/authz.test.ts", 1, "The route × role matrix is missing.",
        "The Coninsa standard requires it: every route with every role, allowed and denied. "
          + "Nana writes it in Phase 0.",
      )];
    }
    const matrix = files.map(read).join("\n");
    return routes
      .filter(([, route]) => !matrix.includes(`"${route}"`) && !matrix.includes(`'${route}'`))
      .map(([file, route]) => finding(
        file, 1, `Route "${route}" is not in the route × role matrix.`,
        "Deny by default only holds if every route is tested with every role. Add a row to "
          + `${files[0]} (public routes too, e.g. health: every role true), test first.`,
      ));
  },
};

export default authzMatrixCheck;
