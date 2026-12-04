import { rm, mkdir, cp } from "node:fs/promises";
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
for (const p of ["index.html", "src", "assets", "docs"])
  await cp(p, `dist/${p}`, { recursive: true });
console.log("Built static game in dist/");
