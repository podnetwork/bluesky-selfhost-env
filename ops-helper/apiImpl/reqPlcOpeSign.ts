#!/usr/bin/env tsx

import { AtpAgent } from "@atproto/api";
import { readFileSync } from "node:fs";
import yargs from 'yargs/yargs';

const readSecret = (file: string, name: string): string => {
  const line = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`Missing ${name} in secret file`);
  return line.slice(name.length + 1).trim();
};

type Options = {
  pdsURL: string;
  handle?: string;
  password?: string;
  secretFile?: string;
  tls: string;
};

const main = async function (opt: Options): Promise<void> {
  if (!opt.handle) throw new Error('A handle is required');
  const password = opt.secretFile ? readSecret(opt.secretFile, 'OZONE_ADMIN_PASSWORD') : opt.password;
  if (!password) throw new Error('A password or secret file is required');
  const agent = new AtpAgent({ service: opt.pdsURL });
  await agent.login({ identifier: opt.handle, password });
  await agent.com.atproto.identity.requestPlcOperationSignature();
}

// ======================================================================

const dom = process.env.DOMAIN ?? 'mysky.local.com'
const opt = yargs(process.argv.slice(2)).options({
 pdsURL:        { type: 'string', description: 'PDS URL', default: `https://pds.${dom}`},
 handle:        { type: 'string', description: 'bluesky handle'},
 password:      { type: 'string', description: 'password (use secretFile for automation)'},
 secretFile:   { type: 'string', description: 'path to a dotenv secret file containing OZONE_ADMIN_PASSWORD'},
 tls:           { type: 'string', description: 'set NODE_TLS_REJECT_UNAUTHORIZED explicitly for local development', default: '1'}
}).parseSync()

process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = opt.tls

main(opt as Options)
  .then(() => console.log("PLC operation signature requested. Check the email sent to the handle."))
  .catch((error: unknown) => {
    console.error("Failed to request PLC operation signature:", error);
    process.exitCode = 1;
  });
