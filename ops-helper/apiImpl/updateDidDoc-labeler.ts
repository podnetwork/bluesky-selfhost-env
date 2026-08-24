#!/usr/bin/env tsx

import { AtpAgent } from "@atproto/api";
import { Secp256k1Keypair } from "@atproto/crypto";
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
  labelerURL: string;
  pdsURL: string;
  handle?: string;
  password?: string;
  signingKeyHex?: string;
  secretFile?: string;
  plcSignToken?: string;
  tls: string;
};

const main = async function (opt: Options): Promise<void> {
  if (!opt.handle || !opt.plcSignToken) throw new Error('A handle and PLC signing token are required');
  const password = opt.secretFile ? readSecret(opt.secretFile, 'OZONE_ADMIN_PASSWORD') : opt.password;
  const signingKeyHex = opt.secretFile ? readSecret(opt.secretFile, 'OZONE_SIGNING_KEY_HEX') : opt.signingKeyHex;
  if (!password || !signingKeyHex) throw new Error('Password and signing key are required');
  const agent = new AtpAgent({ service: opt.pdsURL });
  await agent.login({ identifier: opt.handle, password });

  const gotCreds = await agent.com.atproto.identity.getRecommendedDidCredentials();
  const rkey = gotCreds.data.rotationKeys ?? [];
  if (!rkey) { throw new Error("No rotation key provided"); }
  const skey = await Secp256k1Keypair.import(signingKeyHex)

  const credentials = 
  {
    ...gotCreds.data,
    verificationMethods: { ...gotCreds.data.verificationMethods,  atproto_label:   skey.did(),  },
    services:            { ...gotCreds.data.services,             atproto_labeler: { type: "AtprotoLabeler", endpoint: opt.labelerURL }, },
    rotationKeys:        [ skey.did(), ...rkey ],
  };

  console.log(credentials)
  const plcOp = await agent.com.atproto.identity.signPlcOperation({ token: opt.plcSignToken, ...credentials });
  await agent.com.atproto.identity.submitPlcOperation({ operation: plcOp.data.operation, });
}

//===================================================

const dom = process.env.DOMAIN ?? 'mysky.local.com'
const opt = yargs(process.argv.slice(2)).options({
 labelerURL:    { type: 'string', description: 'labeler URL', default: `https://ozone.${dom}`},
 pdsURL:        { type: 'string', description: 'PDS URL',     default: `https://pds.${dom}`},
 handle:        { type: 'string', description: 'labeler handle'},
 password:      { type: 'string', description: 'labeler password'},
 signingKeyHex: { type: 'string', description: 'labeler SigningKeyHex (use secretFile for automation)'},
 secretFile:    { type: 'string', description: 'path to a dotenv secret file containing OZONE_ADMIN_PASSWORD and OZONE_SIGNING_KEY_HEX'},
 plcSignToken:  { type: 'string', description: 'PLC Token received in Email'},
 tls:           { type: 'string', description: 'set NODE_TLS_REJECT_UNAUTHORIZED explicitly for local development', default: '1'}
}).parseSync()

process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = opt.tls
main(opt as Options).catch((error: unknown) => {
  console.error('Failed to update the PLC document:', error);
  process.exitCode = 1;
});
