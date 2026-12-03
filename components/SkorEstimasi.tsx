'use client';

import { useState } from 'react';
import { BLUEPRINT } from '@/lib/blueprint';
import { SKOR, skorTotal } from '@/lib/skor';
import type { KodeSubtes } from '@/lib/types';

const fmt = (n: number, d = 2) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

export function SkorEstimasi() {
  const [benar, setBenar] = useState<Record<KodeSubtes, number>>({ verbal: 45, kuantitatif: 45, penalaran: 35 });
  const hasil = skorTotal(benar);

  return (
    <>
      <div>
        <h1 className="page-title">Skor estimasi</h1>
        <p className="sub">Pratinjau skor dari jumlah jawaban benar.</p>
      </div>
      <div className="note warn" role="note"><strong>{SKOR.label}.</strong> Jangan ditampilkan sebagai skor resmi.</div>
      <div className="cols">
        <section className="card grow">
          <h2>Jumlah benar per subtes</h2>
          <div className="tbl-wrap">
            <table className="tbl num" style={{ minWidth: 520 }}>
              <thead><tr><th>Subtes</th><th>Jumlah benar</th><th className="r">Rata-rata</th><th className="r">Simpangan baku</th><th className="r">Skor (20-80)</th></tr></thead>
              <tbody>
                {BLUEPRINT.subtes.map((s) => {
                  const p = SKOR.subtes[s.kode];
                  return (
                    <tr key={s.kode}>
                      <td><strong>{s.nama}</strong></td>
                      <td>
                        <label className="sr-only" htmlFor={`benar-${s.kode}`}>Jumlah benar {s.nama}</label>
                        <input id={`benar-${s.kode}`} className="input input-sel num" type="number" min={0} max={p.soal} value={benar[s.kode]} onChange={(e) => setBenar({ ...benar, [s.kode]: Math.max(0, Math.min(p.soal, Number(e.target.value) || 0)) })} /> <span className="small">dari {p.soal}</span>
                      </td>
                      <td className="r">{fmt(p.mu)}</td>
                      <td className="r">{fmt(p.sigma)}</td>
                      <td className="r"><strong>{fmt(hasil.subtes[s.kode])}</strong></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="small" style={{ margin: '10px 0 0' }}>Skor subtes = 50 + 10 × (benar − rata-rata) ÷ simpangan baku, dibatasi 20-80. Total = rata-rata ketiga skor × 10.</p>
        </section>
        <aside className="card side stack" style={{ gap: 12 }}>
          <div>
            <div className="small">Total estimasi</div>
            <div className="num" style={{ fontSize: 40, fontWeight: 800 }}>{fmt(hasil.total, 0)}</div>
          </div>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{SKOR.catatan.map((c) => <li key={c}>{c}</li>)}</ul>
        </aside>
      </div>
    </>
  );
}
