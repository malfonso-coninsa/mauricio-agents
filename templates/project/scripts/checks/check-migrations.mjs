/**
 * Existing Prisma migrations are history: they are never edited or deleted.
 */

import { baseRef, changedFiles, finding } from "./lib.mjs";

const migrationsCheck = {
  name: "migrations",
  run() {
    const base = baseRef();
    if (!base) return [];
    return changedFiles(base)
      .filter(({ status, file }) => file.startsWith("prisma/migrations/") && status !== "A")
      .map(({ status, file }) => finding(
        file, 1, `Existing migration ${status === "D" ? "deleted" : "modified"}.`,
        "Databases that already ran this migration will never run it again, so the change would "
          + "silently differ between environments. Restore it and add a new migration instead "
          + "(npx prisma migrate dev --name <change>).",
      ));
  },
};

export default migrationsCheck;
