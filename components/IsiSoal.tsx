'use client';

import { memo } from 'react';
import { Bloks, GambarSvg, Sebaris } from './RichText';
import { LABEL_SUMBER, namaMateri } from '@/lib/blueprint';
import { mutuSoal } from '@/lib/mutu';
import type { Soal, Stimulus } from '@/lib/types';

export const HURUF = 'ABCDE';
export const TINGKAT: Record<string, string> = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };

/** Baris label: nomor, materi, tingkat, sumber, dan penanda suntingan. */
export function LabelSoal({ soal: s, nomor, ringkas = false }: { soal: Soal; nomor?: number; ringkas?: boolean }) {
  return (
    <>
      {nomor !== undefined && <span className="tag" style={{ fontWeight: 700 }}>No. {nomor}</span>}
      <span className="tag">{namaMateri(s.subtes, s.materi, s.submateri)}</span>
      <span className={'tag' + (s.tingkat === 'sulit' ? ' sulit' : '')}>{TINGKAT[s.tingkat]}</span>
      {!ringkas && <span className={'tag ' + s.sumber}>{LABEL_SUMBER[s.sumber]}</span>}
      {s.asal.disunting && <span className="tag revisi">Disunting</span>}
    </>
  );
}

/** Isi soal tanpa bacaan bersama: stem, opsi, kunci (kecuali tampilan peserta), dan pembahasan bila diminta. */
export const IsiSoal = memo(function IsiSoal({ soal: s, peserta = false, pembahasan = true }: { soal: Soal; peserta?: boolean; pembahasan?: boolean }) {
  const bergambar = s.opsi.every((o) => o.svg);
  return (
    <>
      <Bloks isi={s.stem} />
      {bergambar ? (
        <div className="opsi-gambar">
          {s.opsi.map((o, i) => {
            const kunci = !peserta && i === s.kunci;
            return (
              <div key={i} className={'opsi' + (kunci ? ' kunci' : '')}>
                <div className="kepala-opsi"><strong>{HURUF[i]}</strong>{kunci && <span className="k">Kunci</span>}</div>
                <GambarSvg svg={o.svg!} alt={o.alt ?? `Opsi ${HURUF[i]}`} kelas="gambar-opsi" />
              </div>
            );
          })}
        </div>
      ) : s.opsi.map((o, i) => {
        const kunci = !peserta && i === s.kunci;
        return (
          <div key={i} className={'opsi' + (kunci ? ' kunci' : '')}>
            <strong>{HURUF[i]}</strong>
            <span>{o.svg ? <GambarSvg svg={o.svg} alt={o.alt ?? `Opsi ${HURUF[i]}`} kelas="gambar-opsi" /> : <Sebaris teks={o.teks ?? ''} />}</span>
            {kunci && <span className="k">Kunci</span>}
          </div>
        );
      })}
      {!peserta && pembahasan && (
        <div className="pemb">
          <strong>Pembahasan</strong>
          <Bloks isi={s.pembahasan} />
        </div>
      )}
    </>
  );
});

/** Bacaan bersama. Paragraf yang menjadi dasar jawaban soal aktif disorot. */
export const Bacaan = memo(function Bacaan({ stimulus, sorot }: { stimulus: Stimulus; sorot?: Set<number> }) {
  return (
    <div className="rich bacaan">
      {stimulus.isi.map((b, i) => {
        if (b.t !== 'p') return <Bloks key={i} isi={[b]} />;
        const no = /^(\d+)\) /.exec(b.teks)?.[1];
        return <p key={i} className={no && sorot?.has(Number(no)) ? 'sorot-paragraf' : undefined}><Sebaris teks={b.teks} /></p>;
      })}
    </div>
  );
});

/** Mutu otomatis dan asal soal. */
export function PanelMutu({ soal: s }: { soal: Soal }) {
  const asal: [string, string][] = [['Sumber', LABEL_SUMBER[s.sumber]]];
  if (s.asal.famili) asal.push(['Famili', s.asal.famili]);
  if (s.asal.model) asal.push(['Model', s.asal.model]);
  if (s.asal.kataUji) asal.push(['Kata uji', s.asal.kataUji]);
  if (s.asal.hubungan) asal.push(['Jenis', s.asal.hubungan]);
  if (s.asal.tema) asal.push(['Topik', s.asal.tema]);
  return (
    <>
      <section className="card mutu-panel">
        <h2>Mutu otomatis</h2>
        <ul className="mutu">{mutuSoal(s).map((m, i) => <li key={i} className={m.level}><span aria-hidden="true">{m.level === 'ok' ? '✓' : '!'}</span>{m.teks}</li>)}</ul>
      </section>
      <section className="card mutu-panel">
        <h2>Asal</h2>
        <dl className="asal">{asal.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      {s.telaah && (
        <section className="card mutu-panel">
          <h2>Telaah</h2>
          <p className="small" style={{ margin: 0 }}>{{ lolos: 'Lolos', revisi: 'Perlu revisi', tolak: 'Ditolak' }[s.telaah.keputusan]}{s.telaah.oleh ? ` oleh ${s.telaah.oleh}` : ''}. {s.telaah.catatan ?? ''}</p>
        </section>
      )}
    </>
  );
}

/** Kartu satu soal lengkap dengan bacaan, dipakai di Pustaka, Telaah, dan cetak. */
export function KartuSoal({ soal: s, stimulus, nomor, peserta = false }: { soal: Soal; stimulus?: Stimulus; nomor?: number; peserta?: boolean }) {
  return (
    <article>
      <div className="row" style={{ gap: 6, marginBottom: 10 }}><LabelSoal soal={s} nomor={nomor} /></div>
      {stimulus && <div className="stim"><Bacaan stimulus={stimulus} /></div>}
      <IsiSoal soal={s} peserta={peserta} />
    </article>
  );
}
