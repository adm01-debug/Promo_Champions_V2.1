## 📝 Descrição

<!-- Descreva as mudanças desta PR -->

## 🎯 Issue Relacionada

Closes #

## 🔄 Tipo de Mudança

- [ ] 🐛 Bug fix
- [ ] ✨ Nova feature
- [ ] 💥 Breaking change
- [ ] 📚 Documentação
- [ ] ♻️ Refatoração
- [ ] 🧪 Testes
- [ ] 🔒 Segurança
- [ ] ⚡ Performance

## ✅ Checklist Obrigatório

- [ ] `tsc --noEmit` passa sem erros (strict mode)
- [ ] `eslint` passa sem warnings
- [ ] Testes existentes continuam passando (`vitest run`)
- [ ] Novos testes adicionados para lógica de negócio

> **O que o gate de cobertura realmente protege:** o `Coverage ratchet` impede
> **queda** acima de 0,05pp em relação ao `coverage-baseline.json` (piso global
> ~4,6% de linhas) — ele **não** exige cobertura e **não** garante que a lógica
> nova está testada. Quem cobra piso alto é a `Coverage ladder`, por módulo
> crítico (`coverage-ladder-baseline.json`: `validators/`, `markupHelpers`,
> `gamification.ts`, `orderTracking/`, `revenueForecast/`). Se você tocou um
> desses módulos, o teste é obrigatório.
- [ ] Build passa sem erros

## 🗄️ Evidência Pós-Aplicação

<!--
  OBRIGATÓRIO se esta PR altera supabase/migrations/** ou supabase/functions/**.
  "Mesclado no GitHub" não é "aplicado em produção" — ver docs/execucao/HARDENING_CANONICO_2026-08-31.md
  e docs/estado/AFIRMACOES_NAO_VERIFICADAS.md para os episódios em que essa distinção foi ignorada.
  Cole a consulta/comando executado, a saída literal e o horário do servidor (não o seu).
-->

- [ ] Não aplicável — esta PR não toca `supabase/migrations/**` nem `supabase/functions/**`

```
comando/consulta:


saída literal:


server_time: (SELECT now();)
```

## 🔒 Checklist de Segurança

- [ ] Nenhum secret/credencial no código-fonte
- [ ] RLS policies atualizadas (se tabelas foram modificadas)
- [ ] Inputs validados no backend (Edge Functions)
- [ ] Sem `console.info` em código de produção (usar guard `import.meta.env.DEV`)
- [ ] CORS restritivo em Edge Functions

## ⚡ Checklist de Performance

- [ ] Componentes pesados usam `React.memo` / `useMemo`
- [ ] Lazy loading para rotas e componentes grandes
- [ ] Queries com paginação server-side
- [ ] Bundle size não aumentou significativamente

## ♿ Checklist de Acessibilidade

- [ ] Labels ARIA em botões de ícone
- [ ] Contraste adequado (WCAG AA)
- [ ] Navegação por teclado funcional

## 🧪 Como Testar

1. Checkout desta branch
2. Executar `npm install`
3. Executar `npm run ci` (lint + typecheck + secrets + tests + build + bundle budget)
4. Testar funcionalidade descrita

## 📸 Screenshots

<!-- Se aplicável -->

## 📝 Notas Adicionais

<!-- Qualquer informação relevante -->
