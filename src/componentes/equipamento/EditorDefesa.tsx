'use client';
import { Shield } from 'lucide-react';
import {
  ARMADURAS,
  ESCUDOS,
  NOMES_CATEGORIA_ARMADURA,
  armaduraDoCatalogo,
  escudoDoCatalogo,
} from '@/compendio/equipamentos';
import { calcularCa, penalidadesDeArmadura } from '@/regras/combate';
import { NOMES_GRAUS } from '@/tipos/comum';
import type { ArmaduraVestida, EscudoPersonagem, Personagem } from '@/tipos/personagem';

const CAMPO = 'w-full rounded-md border border-borda bg-superficie px-2 py-1.5 text-sm focus:border-destaque focus:outline-none';
const ROTULO = 'block space-y-1 text-[0.7rem] font-semibold uppercase tracking-wide text-suave';
const numero = (v: string) => Number(v.replace(',', '.')) || 0;

export function EditorDefesa({ p, atualizar }: { p: Personagem; atualizar: (a: Partial<Personagem>) => void }) {
  const a = p.armadura;
  const e = p.escudo;
  const ca = calcularCa(p);
  const pen = penalidadesDeArmadura(p);
  const mudarArmadura = (alt: Partial<ArmaduraVestida>) => a && atualizar({ armadura: { ...a, ...alt } });
  const mudarEscudo = (alt: Partial<EscudoPersonagem>) => e && atualizar({ escudo: { ...e, ...alt } });

  return (
    <section className="space-y-4 rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
      <h2 className="flex items-center justify-between gap-2 font-titulo text-base font-bold">
        <span className="flex items-center gap-2">
          <Shield aria-hidden className="size-4 text-destaque" /> Armadura e escudo
        </span>
        {ca && <span className="text-sm font-semibold">CA {ca.total}</span>}
      </h2>

      <div className="space-y-2">
        <label className={ROTULO}>
          Armadura
          <select
            value={a?.itemId ?? (a ? '__personalizada' : '')}
            onChange={(ev) => {
              const v = ev.target.value;
              if (!v) atualizar({ armadura: null });
              else if (v === '__personalizada') atualizar({ armadura: { nome: 'Armadura', categoria: 'leve', bonusCa: 1, limiteDes: null, potencia: 0, resiliente: 0 } });
              else atualizar({ armadura: armaduraDoCatalogo(ARMADURAS.find((x) => x.id === v)!) });
            }}
            className={CAMPO}
          >
            <option value="">Sem armadura</option>
            {(['sem', 'leve', 'media', 'pesada'] as const).map((cat) => (
              <optgroup key={cat} label={NOMES_CATEGORIA_ARMADURA[cat]}>
                {ARMADURAS.filter((x) => x.categoria === cat && x.id !== 'nenhuma-armadura').map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome} (CA +{x.bonusCa}, {x.precoTexto})
                  </option>
                ))}
              </optgroup>
            ))}
            <option value="__personalizada">Personalizada…</option>
          </select>
        </label>
        {a && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label className={`${ROTULO} col-span-2`}>
              Nome
              <input value={a.nome} onChange={(ev) => mudarArmadura({ nome: ev.target.value })} className={CAMPO} />
            </label>
            <label className={ROTULO}>
              Categoria
              <select value={a.categoria} onChange={(ev) => mudarArmadura({ categoria: ev.target.value as ArmaduraVestida['categoria'] })} className={CAMPO}>
                {Object.entries(NOMES_CATEGORIA_ARMADURA).map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className={ROTULO}>
              Bônus CA
              <input value={a.bonusCa} onChange={(ev) => mudarArmadura({ bonusCa: numero(ev.target.value) })} inputMode="numeric" className={CAMPO} />
            </label>
            <label className={ROTULO}>
              Limite Des
              <input
                value={a.limiteDes ?? ''}
                onChange={(ev) => mudarArmadura({ limiteDes: ev.target.value === '' ? null : numero(ev.target.value) })}
                placeholder="—"
                inputMode="numeric"
                className={CAMPO}
              />
            </label>
            <label className={ROTULO}>
              Pen. testes
              <input value={a.penalidadeTestes ?? 0} onChange={(ev) => mudarArmadura({ penalidadeTestes: numero(ev.target.value) })} inputMode="numeric" className={CAMPO} />
            </label>
            <label className={ROTULO}>
              Força
              <input
                value={a.forca ?? ''}
                onChange={(ev) => mudarArmadura({ forca: ev.target.value === '' ? null : numero(ev.target.value) })}
                placeholder="—"
                inputMode="numeric"
                className={CAMPO}
              />
            </label>
            <label className={ROTULO}>
              Pen. desloc. (m)
              <input value={a.penalidadeVelocidade ?? 0} onChange={(ev) => mudarArmadura({ penalidadeVelocidade: numero(ev.target.value) })} inputMode="decimal" className={CAMPO} />
            </label>
            <label className={ROTULO}>
              Runa de potência
              <select value={a.potencia ?? 0} onChange={(ev) => mudarArmadura({ potencia: Number(ev.target.value) })} className={CAMPO}>
                {[0, 1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n ? `+${n}` : 'Nenhuma'}
                  </option>
                ))}
              </select>
            </label>
            <label className={ROTULO}>
              Resiliente
              <select value={a.resiliente ?? 0} onChange={(ev) => mudarArmadura({ resiliente: Number(ev.target.value) })} className={CAMPO}>
                {['Nenhuma', 'Resiliente (+1)', 'Maior (+2)', 'Superior (+3)'].map((n, i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {ca && (
          <p className="text-xs text-suave">
            Proficiência: {NOMES_GRAUS[ca.grau]} · Destreza aplicada {ca.destreza >= 0 ? '+' : ''}
            {ca.destreza}
            {pen.testes !== 0 && ` · ${pen.testes} em testes de For/Des`}
            {pen.velocidade !== 0 && ` · ${String(pen.velocidade).replace('.', ',')} m de deslocamento`}
            {a?.tracos?.length ? ` · ${a.tracos.join(', ')}` : ''}
          </p>
        )}
      </div>

      <div className="space-y-2 border-t border-borda pt-3">
        <label className={ROTULO}>
          Escudo
          <select
            value={e?.itemId ?? (e ? '__personalizado' : '')}
            onChange={(ev) => {
              const v = ev.target.value;
              if (!v) atualizar({ escudo: null });
              else if (v === '__personalizado') atualizar({ escudo: { nome: 'Escudo', bonus: 2, dureza: 5, pv: 20, limiar: 10 } });
              else atualizar({ escudo: escudoDoCatalogo(ESCUDOS.find((x) => x.id === v)!) });
            }}
            className={CAMPO}
          >
            <option value="">Sem escudo</option>
            {ESCUDOS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome} (CA +{x.bonusCa}, {x.precoTexto})
              </option>
            ))}
            <option value="__personalizado">Personalizado…</option>
          </select>
        </label>
        {e && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <label className={`${ROTULO} col-span-2 sm:col-span-1`}>
              Nome
              <input value={e.nome} onChange={(ev) => mudarEscudo({ nome: ev.target.value })} className={CAMPO} />
            </label>
            {(['bonus', 'dureza', 'pv', 'limiar'] as const).map((campo) => (
              <label key={campo} className={ROTULO}>
                {{ bonus: 'CA +', dureza: 'Dureza', pv: 'PV', limiar: 'LQ' }[campo]}
                <input value={e[campo] ?? 0} onChange={(ev) => mudarEscudo({ [campo]: numero(ev.target.value) })} inputMode="numeric" className={CAMPO} />
              </label>
            ))}
          </div>
        )}
        {e && ca && <p className="text-xs text-suave">Com o escudo erguido: CA {ca.total + e.bonus}.</p>}
      </div>
    </section>
  );
}
