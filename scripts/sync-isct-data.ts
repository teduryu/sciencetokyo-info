/**
 * Isct-Data の公開データを data/isct-data/ に写す。
 *
 *   node scripts/sync-isct-data.ts
 *
 * index.sha256 で index.json を、index.json の hash で各ファイルを確かめ、
 * すべて通ったときだけ写しを入れ替える。1 つでも失敗したら何も書かずに終了コード 1 で終わる
 * （前のデータのまま配信を続けるため）。変わったかどうかは git の差分で見る。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type IndexEntry, selectSources, sha256Hex, sourceHash } from '../src/lib/isct-hash.ts';

const BASE =
  process.env.ISCT_DATA_BASE ?? 'https://raw.githubusercontent.com/isct-companion/Isct-Data/main/';
const DEST = path.resolve('data/isct-data');

async function fetchBytes(rel: string): Promise<Uint8Array> {
  const res = await fetch(new URL(rel, BASE));
  if (!res.ok) throw new Error(`${rel}: HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function main(): Promise<void> {
  const indexBytes = await fetchBytes('index.json');
  const indexSha = new TextDecoder().decode(await fetchBytes('index.sha256')).trim();
  if (sha256Hex(indexBytes) !== indexSha) throw new Error('index.json does not match index.sha256');

  const index = JSON.parse(new TextDecoder().decode(indexBytes));
  const sources: IndexEntry[] = selectSources(index);

  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'isct-data-'));
  for (const entry of sources) {
    const bytes = await fetchBytes(entry.source);
    const actual = sourceHash(entry.source, bytes);
    if (actual !== entry.hash) {
      throw new Error(`${entry.source}: hash ${actual} does not match index (${entry.hash})`);
    }
    const out = path.join(staging, entry.source);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, bytes);
  }
  fs.writeFileSync(path.join(staging, 'index.json'), indexBytes);
  fs.writeFileSync(path.join(staging, 'index.sha256'), `${indexSha}\n`);

  // すべて確かめ終わってから入れ替える。
  fs.rmSync(DEST, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(DEST), { recursive: true });
  fs.cpSync(staging, DEST, { recursive: true });
  fs.rmSync(staging, { recursive: true, force: true });
  console.log(`Isct-Data: ${sources.length} files verified and copied to data/isct-data/`);
}

main().catch((error: unknown) => {
  console.error(`Isct-Data sync failed, keeping the previous copy: ${String(error)}`);
  process.exit(1);
});
