import fs from "node:fs";
import path from "node:path";
import os from "node:os";

// Optional: retain local HTML previews for existing installations. New chats
// render inline HTML and require no workspace configuration.
export function loadConfig(env = process.env) {
  const location =
    env.SIDEQUEST_CONFIG ||
    path.join(os.homedir(), ".config", "dsh-sidequest", "config.json");
  const config = fs.existsSync(location)
    ? JSON.parse(fs.readFileSync(location, "utf8"))
    : {};
  const allowedOrigins = config.allowedOrigins || [];
  if (
    !Array.isArray(allowedOrigins) ||
    allowedOrigins.some((origin) => {
      try {
        const url = new URL(origin);
        return (
          !["http:", "https:"].includes(url.protocol) || url.origin !== origin
        );
      } catch {
        return true;
      }
    })
  )
    throw Error("SideQuest: allowedOrigins must contain exact HTTP origins");
  const workspace = env.SIDEQUEST_WORKSPACE || config.workspace;
  if (workspace === undefined)
    return allowedOrigins.length ? { allowedOrigins } : {};
  if (typeof workspace !== "string" || !path.isAbsolute(workspace))
    throw Error("SideQuest: set an absolute workspace path in " + location);
  const real = fs.realpathSync(workspace);
  if (!fs.statSync(real).isDirectory())
    throw Error("SideQuest: workspace must be a directory");
  return {
    workspace: real,
    ...(allowedOrigins.length ? { allowedOrigins } : {}),
  };
}
