import { lookup } from 'node:dns';
import { Agent, get, type AgentOptions } from 'node:https';
import type { IncomingMessage } from 'node:http';
import type { LookupFunction } from 'node:net';
import ipaddr from 'ipaddr.js';

export const agent = 'DubaiExpatGuideBot';
export function isPublicAddress(address: string) {
  return ipaddr.isValid(address) && ipaddr.parse(address).range() === 'unicast';
}

// Validate the addresses used by the actual socket, without a second DNS lookup.
// A configured HTTPS proxy must enforce equivalent controls on its own DNS.
const publicLookup: LookupFunction = (host, options, callback) => {
  lookup(host, { ...options, all: true }, (error, addresses) => {
    if (error || !addresses.length || addresses.some(a => !isPublicAddress(a.address))) {
      callback(error || new Error('Non-public feed address'), '', 0);
    } else if (options.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  });
};

let transport: Agent | undefined;
export async function download(url: string, robots = false) {
  // Node 24.5+ supports proxyEnv. Keep environment proxy settings local to the worker.
  transport ??= new Agent({ keepAlive: true, proxyEnv: process.env } as AgentOptions);
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    get(url, {
      agent: transport, lookup: publicLookup, signal: AbortSignal.timeout(20000),
      headers: { 'User-Agent': agent + '/1.0', 'Accept-Encoding': 'identity' },
    }, resolve).on('error', reject);
  });
  // Never follow a redirect, including redirects on the robots policy itself.
  if (response.statusCode !== 200) {
    response.destroy();
    if (robots && response.statusCode === 404) return '';
    throw new Error('HTTP ' + response.statusCode);
  }
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of response) {
    size += chunk.length;
    if (size > (robots ? 512_000 : 4_000_000)) throw new Error('Response too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}
