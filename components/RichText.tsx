'use client';

import katex from 'katex';
import { memo } from 'react';
import { potong } from '@/lib/richtext';
import type { Blok } from '@/lib/types';

const cache = new Map<string, string>();
function rumus(s: string) {
  let html = cache.get(s);
  if (html === undefined) {
    html = katex.renderToString(s, { throwOnError: false, strict: 'ignore', output: 'html' });
    cache.set(s, html);
  }
  return html;
}

/** Teks sebaris: **tebal**, *miring*, ~~coret~~, dan $LaTeX$. */
export const Sebaris = memo(function Sebaris({ teks }: { teks: string }) {
  return (
    <>
      {potong(teks).map((p, i) => {
        if (p.t === 'math') return <span key={i} dangerouslySetInnerHTML={{ __html: rumus(p.s) }} />;
        if (p.t === 'img') return null;
        let el: React.ReactNode = p.s;
        if (p.coret) el = <s>{el}</s>;
        if (p.i) el = <em>{el}</em>;
        if (p.b) el = <strong>{el}</strong>;
        return <span key={i}>{el}</span>;
      })}
    </>
  );
});

/** SVG dihasilkan mesin figural proyek ini, bukan masukan dari luar. */
export function GambarSvg({ svg, alt, kelas }: { svg: string; alt: string; kelas?: string }) {
  return <span className={kelas ?? 'gambar-svg'} role="img" aria-label={alt} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export const Bloks = memo(function Bloks({ isi }: { isi: Blok[] }) {
  return (
    <div className="rich">
      {isi.map((b, i) => {
        if (b.t === 'p') return <p key={i}><Sebaris teks={b.teks} /></p>;
        if (b.t === 'svg') return <p key={i}><GambarSvg svg={b.svg} alt={b.alt} /></p>;
        if (b.kepala === false) {
          return (
            <div key={i} className="tbl-wrap">
              <table><tbody>{b.baris.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}><Sebaris teks={c} /></td>)}</tr>)}</tbody></table>
            </div>
          );
        }
        const [kepala, ...badan] = b.baris;
        return (
          <div key={i} className="tbl-wrap">
            <table>
              <thead><tr>{kepala.map((c, j) => <th key={j}><Sebaris teks={c} /></th>)}</tr></thead>
              <tbody>{badan.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}><Sebaris teks={c} /></td>)}</tr>)}</tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
});
