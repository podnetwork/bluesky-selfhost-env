#!/usr/bin/env tsx

import * as plc             from '@did-plc/lib'
import yargs                from 'yargs'

type Options = {
  plcURL: string;
  did: string;
};

const main = async (options: Options): Promise<void> => {
  const cli = new plc.Client(options.plcURL);
  const doc = await cli.getDocument(options.did);
  console.log(JSON.stringify(doc));
};

const dom = process.env.DOMAIN ?? 'mysky.local.com'
const opt = yargs(process.argv.slice(2)).options({
 plcURL:        { type: 'string', description: 'PLC URL', default: `https://plc.${dom}`},
 did:           { type: 'string', description: 'DID in did:plc:... ', default: ''},
 tls:           { type: 'string', description: 'set NODE_TLS_REJECT_UNAUTHORIZED explicitly for local development', default: '1'}
}).parseSync()

process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = opt.tls
main(opt as Options).catch((error: unknown) => {
  console.error('Failed to retrieve the DID document:', error);
  process.exitCode = 1;
});
