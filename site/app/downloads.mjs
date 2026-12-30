export const repository = "https://github.com/AlbertAZ1992/every-landmark";

export function releaseBase(tag) {
  if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag)) {
    throw Error("Use an explicit release version such as v1.2.3");
  }
  return repository + "/releases/download/" + tag + "/";
}

export function archive(name, root = "./", tag = process.env.NEXT_PUBLIC_RELEASE_TAG) {
  const base = tag ? releaseBase(tag) : root;
  return base + name + ".zip";
}

export function modelAsset(id, file, tag = process.env.NEXT_PUBLIC_RELEASE_TAG) {
  if (!tag) return "./examples/" + id + "/" + (file === "zip" ? id + ".zip" : file);
  return releaseBase(tag) + "model-" + id + "." + file;
}

export function pullRequestUrl(owner, branch, kind) {
  if (!["new-model", "update-model", "project"].includes(kind)) return null;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(owner)) return null;
  if (!/^[a-z0-9_][a-z0-9_./-]{0,199}$/i.test(branch)) return null;
  if (branch.includes("..") || branch.split("/").some(invalidSegment)) return null;
  const head = owner.toLowerCase() === "albertaz1992" ? branch : owner + ":" + branch;
  return repository + "/compare/community..." + head + "?quick_pull=1&template=" + kind + ".md";
}

function invalidSegment(part) {
  return !part || part.startsWith(".") || part.endsWith(".") || part.endsWith(".lock");
}
