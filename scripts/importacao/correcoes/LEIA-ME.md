# Correções manuais

Os importadores leem os PDFs automaticamente. Quando algum texto sai errado
(tabela embaralhada, frase cortada), a correção é feita aqui e é aplicada
**por cima** do resultado do importador sempre que você roda `npm run importar`.

## Arquivos

| Arquivo | Dados corrigidos |
|---|---|
| `magias.json` | Magias, truques, magias de foco e rituais |
| `talentos.json` | Talentos |
| `biografias.json` | Biografias |
| `ancestralidades.json` / `herancas.json` | Ancestralidades e heranças |
| `classes.json` | Classes |
| `condicoes.json` | Condições |
| `criaturas-b1.json` / `criaturas-b2.json` | Bestiário 1 e 2 |
| `equipamentos.json` | Armas, armaduras, escudos e itens |

Crie o arquivo se ele ainda não existir.

## Formato

Um objeto JSON em que cada chave é o **id** da entrada (aparece no endereço,
por exemplo `/bestiario/lich`, ou no `src/dados/*.json`) e o valor contém só
os campos que você quer substituir:

```json
{
  "ansias-de-carnical": {
    "descricao": "Texto completo e corrigido da magia."
  },
  "lich": {
    "defesas": {
      "ca": 31,
      "salvamentos": { "fortitude": 17, "reflexos": 21, "vontade": 23 },
      "pv": 190,
      "imunidades": ["doença", "efeitos de morte", "paralisado", "veneno", "inconsciente"],
      "resistencias": [{ "tipo": "frio", "valor": 10 }],
      "fraquezas": []
    }
  },
  "entrada-indesejada": null
}
```

- Campos não mencionados continuam como o importador gerou.
- Um campo de objeto (como `defesas`) é substituído **inteiro**: copie o
  objeto todo do `src/dados/*.json` e ajuste o que precisar.
- `null` remove a entrada.
- Texto aceita `*itálico*`, `**negrito**`, parágrafos separados por linha em
  branco, itens começando com `• ` e ícones de ação `[1]`, `[2]`, `[3]`,
  `[L]` (livre) e `[R]` (reação).
- Tabela: um parágrafo com uma linha por fileira, células entre `|`; a
  primeira linha é o cabeçalho. Ex.: `"| 1d4 | Cor |\n| 1 | Branco |"`.

Depois de editar: `npm run importar` e confira com `npm run verificar-dados`.
