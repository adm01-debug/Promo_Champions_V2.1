# Código construído e nunca ligado (14/12/2026)

Varredura de tudo em `src/` que existe mas ninguém usa: o módulo foi feito (ou extraído) e nenhuma tela,
rota ou hook o consome. A tabela completa, item a item, está em [codigo-sem-uso.csv](codigo-sem-uso.csv).

## Como foi medido

- **Arquivos:** grafo de imports a partir de `src/main.tsx`. Resolve os aliases do `tsconfig`, `import()`/`lazy` e
  barrels (re-export em `index` não conta como uso). Arestas só de tipo são descartadas.
  Ferramentas: `dependency-cruiser` mais um analisador próprio por AST.
- **Exports:**
  `npx -y -p knip@5 -p typescript@5 knip --production --include files,exports,types`,
  com entrada `src/main.tsx`.
- Cada achado foi confirmado com `grep` do caminho e do nome. Um segundo agente tentou refutar a classificação.
- Base: `main` em `e0555f4`.

| Medida                          | Quantidade |
| ------------------------------- | ---------: |
| Arquivos em `src/`              |      2.661 |
| Arquivos de teste               |        441 |
| Arquivos de produção            |      2.218 |
| Alcançáveis a partir da entrada |      2.209 |
| **Arquivos órfãos**             |      **9** |
| **Exports sem uso analisados**  |     **38** |

Categorias: **A** = funcionalidade perdida (feita para uso, nunca ligada); **B** = substituída por uma
versão viva; **C** = morta; **D** = intencional (tipos, barrel, utilitário de teste).

|          |   A |   B |   C |   D |
| -------- | --: | --: | --: | --: |
| Arquivos |   1 |   1 |   1 |   6 |
| Exports  |   6 |   9 |   6 |  17 |

B, C e D ficam só no relatório: nada foi apagado, renomeado ou refatorado.

## Funcionalidades perdidas (A) e o que foi feito

| Funcionalidade                                                       | Destino                                                                                                                                                                          |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aviso "+XP" na tela ao ganhar XP (`XPToast`)                         | **Ligado** na PR #1427, mergeada. O deploy de produção está bloqueado na Vercel (ver o README).                                                                                  |
| Inscrever contatos em sequências (`useEnrollContacts`)               | **Ligado** na PR #1428. As sequências existiam sem nenhum jeito de receber contatos; `sequence_enrollments` estava vazia e o cron `sequence-runner` rodava sem ter o que enviar. |
| Card "Performance Queries" do /admin                                 | **Ligado** na PR #1429. O card lia um registro que nada preenchia e mostrava 0 sempre; agora mede todas as consultas do app.                                                     |
| Perfil de XP do vendedor (`useSalespersonXP`) e `gamified-toast.tsx` | **Em PR aberta #1379** (outro agente, CI vermelho). Também depende da decisão E058 (qual tabela de níveis vale).                                                                 |
| Checagem de IP bloqueado antes do login (`useCheckIPStatus`)         | **Aguardando aprovação.** Precisa de uma checagem no servidor antes do login, que é mudança de arquitetura de segurança. Hoje a tabela `blocked_ips` não bloqueia ninguém.       |
| Testes A/B (`useVarianteDoExperimento`)                              | **Bloqueado.** Falta o dono escolher qual experimento rodar e em que tela.                                                                                                       |

Re-scan com as PRs #1427, #1428 e #1429 aplicadas: os símbolos ligados (`useEnrollContacts`,
`useEnrollableContacts`, `EnrollContactsDialog`, `monitorQueryCache`, `useXPToast`, `XPToastProvider`,
`decidirGanhoDeXP`) deixaram de aparecer como sem uso. Os 9 arquivos órfãos do grafo de imports continuam os mesmos,
porque nenhuma das três PRs os toca. O knip, que conta re-export em barrel e import só de tipo como uso, aponta
apenas `src/test/g3Render.tsx`, um utilitário de teste (D).

## Rotas sem caminho na interface

33 rotas autenticadas não têm item de menu. 31 delas têm link em alguma tela. As duas sem link nenhum são
intencionais: `/contas/:id` (redirecionamento legado) e `/acesso-negado` (destino do bloqueio de permissão).
