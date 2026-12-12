# Connect Inkdrop to Claude Code (for Mauro)

Mauro runs in **Local** mode, so he uses the MCP servers of your own Claude Code.

1. In Inkdrop: **Preferences → Integrations (or Advanced) → Local HTTP Server**. Enable it
   and set a username and password. Default address: `http://localhost:19840`.
   (Docs: https://developers.inkdrop.app/guides/integrate-with-external-programs)

2. Add the official MCP server to Claude Code at **user scope** (available in every
   project). Put the credentials in your shell environment, not in a repo:

   ```bash
   # ~/.bashrc or ~/.zshrc  (never commit this)
   export INKDROP_LOCAL_USERNAME="..."
   export INKDROP_LOCAL_PASSWORD="..."
   ```

   ```bash
   claude mcp add inkdrop --scope user \
     -e INKDROP_LOCAL_SERVER_URL=http://localhost:19840 \
     -e INKDROP_LOCAL_USERNAME="$INKDROP_LOCAL_USERNAME" \
     -e INKDROP_LOCAL_PASSWORD="$INKDROP_LOCAL_PASSWORD" \
     -- npx -y @inkdropapp/mcp-server
   ```

3. Check: run `claude` anywhere and ask "list my Inkdrop notebooks". You should see
   `Coninsa/_Equipo` and one `Coninsa/<project>` per project.

4. Install Inkdrop's official agent skills (the Markdown know-how: alerts, snippet
   attributes, Mermaid, and the `fill-out-template` workflow). Run it from your home
   folder and pick **Claude Code** and the **global** scope when it asks:

   ```bash
   cd ~ && npx skills@latest add inkdropapp/skills
   ```

   Skills to select: `note-taking`, `fill-out-template`, `mermaid`, `split-long-note`.
   Our `inkdrop-journal` and `inkdrop-new-project` skills build on top of them.

5. For each new project, Mauro runs `inkdrop-new-project` once. It creates `Coninsa/<project>`
   with the folders `ADR`, `Boards`, `QA`, `Reuniones`, `Referencia` and `Archivo`, and the
   `00` notes (`00 Índice`, `01 Estado actual`, `02 Reglas de negocio`, and one `00` per
   folder). The structure is in `Coninsa/_Equipo/00 Convención`.

The Inkdrop MCP server is marked experimental by its authors. Inkdrop must be open for
the local server to answer.
