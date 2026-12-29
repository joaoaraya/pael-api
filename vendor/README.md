# Pacotes corrigidos localmente

O AdonisJS 4 não recebe mais correções: as versões seguras destes pacotes só
existem para o AdonisJS 6 ou mais novo, ou não existem. Aqui ficam cópias corrigidas,
instaladas por `file:` no `package.json`. Os trechos alterados em relação ao
original estão marcados com `[fork pael]`.

| Pasta | Original | Correção |
| --- | --- | --- |
| `adonis-bodyparser` | `@adonisjs/bodyparser@2.0.9` | CVE-2026-21440 (arquivo gravado fora da pasta de destino) e CVE-2026-25754 (prototype pollution). A CVE-2026-25762 é na detecção de tipo de arquivo em memória, que não existe nesta versão. |
| `adonis-lucid` | `@adonisjs/lucid@6.3.0` | CVE-2026-22814 (mass assignment) e adaptação ao knex 3, que corrige a CVE-2016-20018. |
| `useragent` | `useragent@2.3.0` | Só a função `is()`, sem as expressões regulares vulneráveis a ReDoS. |
| `toggle-array` | `toggle-array@1.0.1` | Mesma API, sem prototype pollution. |

## Cuidados

- O Dependabot não acompanha estas cópias. Novas falhas nos pacotes originais
  precisam ser avaliadas à mão. A solução definitiva é migrar de versão do AdonisJS.
- `edge.js` foi forçado para a versão 5, incompatível com o `ViewProvider` do
  AdonisJS 4. Esta API não usa views; não ative esse provider.
- No deploy, a pasta `vendor/` precisa estar presente antes do `npm ci`.
