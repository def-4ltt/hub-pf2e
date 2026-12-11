'use client';
import { CLASSES, buscarClasse, escolhasDeClasse } from '@/compendio/opcoes';
import { TextoRegra } from '@/componentes/ui/TextoRegra';
import { PERICIAS_POR_ID } from '@/regras/pericias';
import { NOMES_ATRIBUTOS, NOMES_GRAUS } from '@/tipos/comum';
import type { Classe, ProficienciaInicial } from '@/tipos/opcoes';
import { EscolhaDivindade } from './EscolhaDivindade';
import { CartaoEscolha, Dado, SeletorAtributo, Secao, SIGLAS, primeiraFrase, type PropsPasso } from './ui';

const listaProf = (itens: ProficienciaInicial[]) =>
  itens.map((i) => `${NOMES_GRAUS[i.grau]} em ${i.alvo}`).join('; ') || '—';

function Proficiencias({ classe }: { classe: Classe }) {
  const p = classe.proficienciasIniciais;
  const pericias = [
    ...p.periciasFixas.map((id) => PERICIAS_POR_ID[id]?.nome ?? id),
    ...p.periciasOutras,
    `mais ${p.periciasAdicionais} + modificador de Inteligência`,
  ];
  return (
    <div className="space-y-3 rounded-xl border border-borda bg-superficie p-4 text-sm shadow-cartao">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Dado rotulo="PV por nível">{classe.pvPorNivel} + CON</Dado>
        <Dado rotulo="Percepção">{NOMES_GRAUS[p.percepcao]}</Dado>
        <Dado rotulo="Fortitude">{NOMES_GRAUS[p.fortitude]}</Dado>
        <Dado rotulo="Reflexos">{NOMES_GRAUS[p.reflexos]}</Dado>
        <Dado rotulo="Vontade">{NOMES_GRAUS[p.vontade]}</Dado>
      </dl>
      <dl className="space-y-2 border-t border-borda pt-3">
        <Dado rotulo="Perícias treinadas">{pericias.join('; ')}</Dado>
        <Dado rotulo="Ataques">{listaProf(p.ataques)}</Dado>
        <Dado rotulo="Defesas">{listaProf(p.defesas)}</Dado>
        {p.magias.length > 0 && <Dado rotulo="Magias">{listaProf(p.magias)}</Dado>}
        <Dado rotulo="CD de Classe">{p.cdClasse ? NOMES_GRAUS[p.cdClasse] : 'Não possui'}</Dado>
      </dl>
    </div>
  );
}

export function PassoClasse({ p, alterar }: PropsPasso) {
  const classe = buscarClasse(p.classeId);

  const escolher = (c: Classe) => {
    if (c.id === p.classeId) return;
    // Trocar de classe invalida atributo-chave, subclasse e talentos de classe
    alterar({
      classeId: c.id,
      aumentos: { ...p.aumentos, classe: c.atributoChave.length === 1 ? c.atributoChave[0] : null },
      escolhasClasse: {},
      escolhasNivel: {},
      talentos: p.talentos.filter((t) => !t.espaco.startsWith('classe')),
      proficiencias: p.proficiencias.filter((x) => !x.origem.startsWith('classe-escolha')),
      conjuracao: [],
    });
  };

  return (
    <div className="space-y-8">
      <Secao titulo="Classe" descricao="A vocação aventureira do personagem: define PV, proficiências e habilidades.">
        <div role="radiogroup" aria-label="Classe" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CLASSES.map((c) => (
            <CartaoEscolha
              key={c.id}
              titulo={c.nome}
              subtitulo={`PV ${c.pvPorNivel} · ${c.atributoChave.map((a) => SIGLAS[a]).join(' ou ')}${
                c.conjuracao ? ' · Conjurador' : ''
              }`}
              selecionado={c.id === p.classeId}
              aoSelecionar={() => escolher(c)}
              detalhes={<p className="leading-relaxed text-suave">{c.descricao}</p>}
            />
          ))}
        </div>
      </Secao>

      {classe && (
        <>
          <Proficiencias classe={classe} />

          <Secao
            titulo="Atributo-chave"
            descricao={`A classe concede um aumento no atributo-chave (${classe.atributoChaveTexto}).`}
          >
            <SeletorAtributo
              rotulo="Atributo-chave"
              valor={p.aumentos.classe}
              opcoes={classe.atributoChave}
              aoMudar={(a) => alterar({ aumentos: { ...p.aumentos, classe: a } })}
            />
            {p.aumentos.classe && (
              <p className="text-xs text-suave">+1 aumento em {NOMES_ATRIBUTOS[p.aumentos.classe]}.</p>
            )}
          </Secao>

          {escolhasDeClasse(classe).map((caracteristica) => (
            <Secao key={caracteristica.id} titulo={caracteristica.nome} descricao={primeiraFrase(caracteristica.texto, 240)}>
              <div role="radiogroup" aria-label={caracteristica.nome} className="grid gap-2 md:grid-cols-2">
                {caracteristica.opcoes!.map((o) => (
                  <CartaoEscolha
                    key={o.id}
                    titulo={o.nome}
                    subtitulo={primeiraFrase(o.texto)}
                    selecionado={p.escolhasClasse[caracteristica.id] === o.id}
                    aoSelecionar={() =>
                      alterar({ escolhasClasse: { ...p.escolhasClasse, [caracteristica.id]: o.id } })
                    }
                    detalhes={<TextoRegra texto={o.texto} />}
                  />
                ))}
              </div>
            </Secao>
          ))}

          <EscolhaDivindade p={p} alterar={alterar} />
        </>
      )}
    </div>
  );
}
