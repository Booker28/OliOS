import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const here=path.dirname(fileURLToPath(import.meta.url));
const envPath=path.resolve(here,"../../../.env.local");
let content="";
try{content=await fs.readFile(envPath,"utf8")}catch{}
const line=`HEALTH_IMPORT_TOKEN=${randomBytes(32).toString("hex")}`;
const next=/^HEALTH_IMPORT_TOKEN=.*$/m.test(content)?content.replace(/^HEALTH_IMPORT_TOKEN=.*$/m,line):`${content.trimEnd()}${content.trim()?"\n":""}${line}\n`;
await fs.writeFile(envPath,next,{mode:0o600});
console.log("HEALTH_IMPORT_TOKEN generated/rotated in .env.local. Restart OliOS and recreate both Health Auto Export automations.");
