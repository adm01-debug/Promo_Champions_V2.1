# Inventário do garimpo — Promo_Champions_V2.1

Onda 3 (GARIMPO.md). Base: `origin/main` = `45c3d169e`. Data: 2026-12-31.
Método: conteúdo, não histórico (`git cat-file -e origin/main:<arquivo>`). Prova = arquivo ausente/igual.

Vereditos: **A** já na main · **B** outra coisa faz o mesmo · **C** parcial, terminar · **D** planejado, fazer ·
**E** removido por ordem registrada do dono. Dúvida = **C**. Sem prova = `NÃO VERIFICADO`.

## F1 — entregas abertas (27 PRs)

Comparação blob-a-blob de cada PR contra `origin/main` (merge-base + `git cat-file`).

| # | PR / ramo | O que traz | Veredito | Evidência | Destino |
|---|---|---|---|---|---|
| G001 | #1863 | sem diferença contra a main | A | diff contra merge-base = 0 arquivos | fechar, tag `arquivo/2026-12-31/pr1863` |
| G002 | #1866 | sem diferença contra a main | A | diff contra merge-base = 0 arquivos | fechar, tag `arquivo/2026-12-31/pr1866` |
| G003 | #1856 | `.github/workflows/pr-checks.yml` com conteúdo novo | C | base≠pr e pr≠main no mesmo arquivo | junta agora |
| G004 | #1858 | `automation-local.yml` + `dependency-review.yml` novos | C | mesmos dois arquivos divergem da main | junta agora |
| G005 | #1874 | falta só `20270340000000_barramento_kit_0230.sql` | C | arquivo ausente na main; a versão 0231 já entrou | junta agora |
| G006 | #1889 | 0 arquivos faltando; `docs/API.md`, `types.ts`, `schema.sql`, `rotas.json` diferem porque a main andou | A | nenhum blob do PR ausente na main | fechar, tag |
| G007 | #1890 | idem #1889 | A | idem | fechar, tag |
| G008 | #1891 | idem #1889 | A | idem | fechar, tag |
| G009 | #1892 | `20270360000000_acesso_segue_o_departamento_pessoal.sql` | B | mesma coisa na main em `20270367000000_acesso_segue_o_departamento_pessoal.sql` | fechar, tag |
| G010 | #1895 | `20270360` (par 20270367) + `20270361000000_item_sem_valor_nao_vira_pedido.sql` | B | par na main em `20270368000000_item_sem_valor_nao_vira_pedido.sql` | fechar, tag |
| G011 | #1896 | `VendedorDaVendaDialog.tsx` + teste | C | arquivo ausente na main | **resgatado na #1949** |
| G012 | #1912 | `20270360`, `20270361`, `20270364` (`par_com_o_dp_confirmado_pelo_administrador`) | B | par na main em `20270369000000_par_com_o_dp_confirmado_pelo_administrador.sql` | fechar, tag |
| G013 | #1913 | idem #1912 | B | idem | fechar, tag |
| G014 | #1914 | idem #1912 | B | idem | fechar, tag |
| G015 | #1915 | idem #1912 | B | idem | fechar, tag |
| G016 | #1944 | nomes e tamanhos do kit — só tela (banco foi para a #1951) | C | `git diff origin/main -- supabase/schema.sql` vazio | junta agora |
| G017 | #1947 | data do evento / sem evento | A | **MERGED** `e2df2ec702306f334c89777e83a0f65c548bfcb7`, reenumerada `20270385` | fechada |
| G018 | #1949 | resgate do `VendedorDaVendaDialog` | C | commit `4682df29b`; tsc 0, 58 testes | junta agora |
| G019 | #1951 | DDL `20270386000000_nomes_e_tamanhos_do_kit_no_pedido.sql` + volta + schema | C | commit `09046e778`; gates verdes | junta agora |
| G020 | #1952 | `20270387000000_destino_finance_do_pedido_formalizado.sql`, nasce desligado | C | roteiro 20 do E270; gates verdes | junta agora |
| G021 | #1942 | release-please: só `package.json` + `CHANGELOG` | B | ruleset `30584706` exige `CI Gate`, que release-please não roda | fecha no próximo release, não mergear à mão |


### F1b — entregas FECHADAS sem juntar (400 últimas do repo)

294 mergeadas (nada a fazer). Das 106 fechadas sem merge, **73 já estão na main (A)** — conteúdo igual.
As 33 restantes, com o par quando o arquivo entrou na main com outro número:

| Linha | PR | Título | Veredito | Prova | Destino |
|---|---|---|---|---|---|
| G1562 | #1562 | fix(db): lockout de login volta a funcionar e | par na main | C |  20270107000000_lockout_por_email_do_jwt. → 20270114000000_lockout_por_email_do_jwt.sql; approval_quorum_assertions.sql → 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql (parecido) | resgatar |
| G1563 | #1563 | fix(test): destrava o CI alinhando 3 suítes c | par na main | C |  20270107000000_restaura_execute_record_s → 20270117000000_restaura_execute_record_successful_login.sql | resgatar |
| G1564 | #1564 | fix(db): purge diário de relatórios de CSP vo | par na main | C |  20270108000000_corrige_purge_de_csp_no_c → 20270115000000_corrige_purge_de_csp_no_cron.sql | resgatar |
| G1566 | #1566 | fix(db): funcao de trigger deixa de ser chama | par na main | C |  20270109000000_fecha_funcoes_de_trigger_ → 20270116000000_fecha_funcoes_de_trigger_para_anon.sql | resgatar |
| G1583 | #1583 | fix(db): reverte grant de lockout para anon,  | par na main | C |  20270120000000_restaura_revogacao_do_loc → 20270118000000_restaura_grant_lockout_para_anon.sql (parecido) | resgatar |
| G1608 | #1608 | chore(ui): Bitrix24 despacha o rótulo de sync | falta arquivo | C |  Bitrix24Tab.test.tsx → **SEM PAR**; Bitrix24Tab.tsx → **SEM PAR** | resgatar |
| G1610 | #1610 | chore(db): agenda o cron de 1 min do eventos- | par na main | C |  20270227000000_cron_eventos_despachante. → 20270249000000_cron_eventos_despachante.sql | resgatar |
| G1665 | #1665 | Quem fecha venda volta a avisar a equipe: o t | par na main | C |  20270226000000_religa_aviso_de_venda_fec → 20270248000000_religa_aviso_de_venda_fechada.sql | resgatar |
| G1673 | #1673 | [SUBSTITUÍDA PELA #1675] fix(db): a liga sema | par na main | C |  20270128000000_liga_semanal_ganha_alimen → 20270244000000_liga_semanal_ganha_alimentador.sql; 20270130000000_cron_auto_teste_de_integr → 20270260000000_cron_auto_teste_de_integracoes.sql | resgatar |
| G1678 | #1678 | Cliente/renovação: liga os três produtores qu | par na main | C |  20270224000000_espelha_atividade_na_cont → 20270246000000_espelha_atividade_na_conta.sql | resgatar |
| G1681 | #1681 | Radar de Concorrência ganha o cadastro de pre | par na main | C |  20270225000000_preco_de_concorrente_ganh → 20270247000000_preco_de_concorrente_ganha_quem_escreve.sql | resgatar |
| G1682 | #1682 | feat(win-loss): registra o desfecho da venda  | par na main | C |  20270223000000_registra_desfecho_da_vend → 20270250000000_registra_desfecho_da_venda.sql | resgatar |
| G1724 | #1724 | fix(db): religa o aviso de venda fechada sem  | par na main | C |  20270226000000_religa_aviso_de_venda_fec → 20270248000000_religa_aviso_de_venda_fechada.sql | resgatar |
| G1725 | #1725 | feat(infra): cron do eventos-despachante (res | par na main | C |  20270227000000_cron_eventos_despachante. → 20270249000000_cron_eventos_despachante.sql | resgatar |
| G1727 | #1727 | feat(win-loss): registra o desfecho da venda  | par na main | C |  20270223000000_registra_desfecho_da_vend → 20270250000000_registra_desfecho_da_venda.sql | resgatar |
| G1728 | #1728 | feat(pricing): Radar de Concorrencia ganha o  | par na main | C |  20270225000000_preco_de_concorrente_ganh → 20270247000000_preco_de_concorrente_ganha_quem_escreve.sql | resgatar |
| G1731 | #1731 | fix(clientes): liga os produtores de cliente/ | par na main | C |  20270224000000_espelha_atividade_na_cont → 20270246000000_espelha_atividade_na_conta.sql | resgatar |
| G1745 | #1745 | chore(db): versiona na main o despachante de  | par na main | C |  20270226000000_religa_aviso_de_venda_fec → 20270248000000_religa_aviso_de_venda_fechada.sql; 20270227000000_cron_eventos_despachante. → 20270249000000_cron_eventos_despachante.sql | resgatar |
| G1751 | #1751 | fix(eventos): fato sem destino ativo fica na  | par na main | C |  20270301000000_evento_sem_destino_fica_n → 20270372000000_evento_sem_destino_fica_na_outbox.sql; evento_sem_destino_fica_na_outbox_assert → 20270372000000_evento_sem_destino_fica_na_outbox.sql (parecido) | resgatar |
| G1758 | #1758 | fix(db): sales_outbox aceita quarentena e his | par na main | C |  20270271000000_sales_outbox_constraint_q → 20270264000000_sales_outbox_constraint_quarentena_e_historico.sql | resgatar |
| G1773 | #1773 | resgate: Merge remote-tracking branch 'origin | par na main | C |  20270219000000_agregador_de_uso_de_produ → 20270243000000_agregador_de_uso_de_produto_alimenta_o_resumo.sql | resgatar |
| G1774 | #1774 | resgate: Merge remote-tracking branch 'origin | par na main | C |  20270128000000_liga_semanal_ganha_alimen → 20270244000000_liga_semanal_ganha_alimentador.sql | resgatar |
| G1775 | #1775 | resgate: Merge remote-tracking branch 'origin | par na main | C |  20270216000000_apagar_orcamento_leva_pro → 20270261000000_apagar_orcamento_leva_prova_e_cadencia.sql | resgatar |
| G1794 | #1794 | chore(db): tira bitrix24 do enum e dos CHECKs | par na main | C |  20270292000000_enum_integration_kind_sem → 20261013153000_integration_secret_refs.sql (parecido) | resgatar |
| G1810 | #1810 | feat(db): comissão de 4% para todos até o per | par na main | C |  20270298000000_comissao_unica_de_4_por_c → 20270337000000_comissao_unica_de_4_por_cento.sql | resgatar |
| G1831 | #1831 | fix: rotinas agendadas e botões de admin deix | falta arquivo | C |  cron-e-botoes-auth_test.ts → **SEM PAR** | resgatar |
| G1859 | #1859 | chore: integra a PR 1857 sobre o schema regen | falta arquivo | C |  20270340000000_barramento_kit_0230.sql → **SEM PAR** | resgatar |
| G1875 | #1875 | feat(clientes): administrador corrige a marca | falta arquivo | C |  20270340000000_barramento_kit_0230.sql → **SEM PAR** | resgatar |
| G1882 | #1882 | [INTEGRAÇÃO] Lote único: tudo que falta na ma | falta arquivo | C |  cron-e-botoes-auth_test.ts → **SEM PAR**; evento_sem_destino_fica_na_outbox_assert → 20270372000000_evento_sem_destino_fica_na_outbox.sql (parecido) | resgatar |
| G1917 | #1917 | [DDL] feat(vendas): versões 357 a 366 em uma  | par na main | C |  20270360000000_acesso_segue_o_departamen → 20270367000000_acesso_segue_o_departamento_pessoal.sql; 20270361000000_item_sem_valor_nao_vira_p → 20270368000000_item_sem_valor_nao_vira_pedido.sql | resgatar |
| G1923 | #1923 | [DDL] fix(db): repõe a ordem do banco do Cham | par na main | C |  20270368000000_conquista_de_territorio_v → 20270370000000_conquista_de_territorio_volta_a_cobrir_update.sql; 20270369000000_varredura_de_pii_cabe_no_ → 20270371000000_varredura_de_pii_cabe_no_tempo.sql | resgatar |
| G1925 | #1925 | [DDL] fix(seguranca): varredura de dado pesso | par na main | C |  varredura_so_pelo_servidor_assertions.sq → 20261201200000_credita_xp_de_venda_no_servidor.sql (parecido) | resgatar |
| G1930 | #1930 | fix(banco): numera as migrations 371 a 373 co | par na main | C |  20270389500000_acertos_depois_da_ordem_t → 20270375000000_acertos_depois_da_ordem_trocada.sql; 20270389600000_item_sem_valor_nao_vira_p → 20270368000000_item_sem_valor_nao_vira_pedido.sql | resgatar |
| G8930 | #1930 | fix(banco): numera as migrations 371 a 373 como 721 a 7 | C | ver detalhe na seção F1b | resgatar |
| G8929 | #1929 | [DDL] fix(banco): traz a 374 e a 376, que estao no banc | C | ver detalhe na seção F1b | resgatar |
| G8925 | #1925 | [DDL] fix(seguranca): varredura de dado pessoal só roda | C | ver detalhe na seção F1b | resgatar |
| G8923 | #1923 | [DDL] fix(db): repõe a ordem do banco do Champions e le | C | ver detalhe na seção F1b | resgatar |
| G8917 | #1917 | [DDL] feat(vendas): versões 357 a 366 em uma entrega (a | C | ver detalhe na seção F1b | resgatar |
| G8893 | #1893 | feat(edge): contratos de entrada nas funções, e regras  | C | ver detalhe na seção F1b | resgatar |
| G8888 | #1888 | [DDL] feat(contas): situação da conta é conferida a cad | C | ver detalhe na seção F1b | resgatar |
| G8882 | #1882 | [INTEGRAÇÃO] Lote único: tudo que falta na main — 80 ar | C | ver detalhe na seção F1b | resgatar |
| G8875 | #1875 | feat(clientes): administrador corrige a marca de teste, | C | ver detalhe na seção F1b | resgatar |
| G8867 | #1867 | feat(crm): limite de ligações e regras de follow-up por | C | ver detalhe na seção F1b | resgatar |
| G8860 | #1860 | [DDL] fix(pedidos): regras do pedido: orçamento em reai | C | ver detalhe na seção F1b | resgatar |
| G8859 | #1859 | chore: integra a PR 1857 sobre o schema regenerado (tel | C | ver detalhe na seção F1b | resgatar |
| G8855 | #1855 | fix(ui): telas ligadas na varredura mostram erro em vez | C | ver detalhe na seção F1b | resgatar |
| G8853 | #1853 | [DDL] feat(pedidos): alterar pedido formalizado exige q | C | ver detalhe na seção F1b | resgatar |
| G8852 | #1852 | feat(comercial): aviso de margem segue o desconto conce | C | ver detalhe na seção F1b | resgatar |
| G8851 | #1851 | [DDL] feat(orcamentos): validade de 7 dias corridos e p | C | ver detalhe na seção F1b | resgatar |
| G8850 | #1850 | [DDL] feat(pedidos): envio parcial pedido pelo vendedor | C | ver detalhe na seção F1b | resgatar |
| G8849 | #1849 | [DDL] feat(crm): sete motivos de perda, cobrados no ban | C | ver detalhe na seção F1b | resgatar |
| G8848 | #1848 | chore(db): snapshot de policies acompanha as 5 migratio | C | ver detalhe na seção F1b | resgatar |
| G8847 | #1847 | feat(crm): limite de ligacoes e regras de follow-up por | C | ver detalhe na seção F1b | resgatar |
| G8846 | #1846 | chore(types): sincroniza types.ts com o banco oficial | C | ver detalhe na seção F1b | resgatar |
| G8844 | #1844 | feat(crm): follow-up avisa o vendedor e reativa o clien | C | ver detalhe na seção F1b | resgatar |
| G8843 | #1843 | feat(gamification): arena alimenta metas progressivas e | C | ver detalhe na seção F1b | resgatar |
| G8842 | #1842 | feat(gamification): badges colecionaveis e progressao d | C | ver detalhe na seção F1b | resgatar |
| G8841 | #1841 | test(sql): fato sem destino nao some, agora provado na  | C | ver detalhe na seção F1b | resgatar |
| G8831 | #1831 | fix: rotinas agendadas e botões de admin deixam de resp | C | ver detalhe na seção F1b | resgatar |
| G8830 | #1830 | fix(db): vendedor passa a ver o follow-up, o whatsapp e | C | ver detalhe na seção F1b | resgatar |
| G8829 | #1829 | fix(db): preço de concorrente, humor do dia e token de  | C | ver detalhe na seção F1b | resgatar |
| G8828 | #1828 | fix: validação de entrada nos 13 endpoints abertos que  | C | ver detalhe na seção F1b | resgatar |
| G8825 | #1825 | fix(db): XP de ajuste manual e de tarefa chega ao placa | C | ver detalhe na seção F1b | resgatar |
| G8823 | #1823 | feat: contratos Zod versionados e formato único de erro | C | ver detalhe na seção F1b | resgatar |
| G8820 | #1820 | fix(db): vendedor deixa de gravar o próprio combo e XP  | C | ver detalhe na seção F1b | resgatar |
| G8818 | #1818 | chore(types): sincroniza types.ts com o banco oficial | C | ver detalhe na seção F1b | resgatar |
| G8814 | #1814 | fix(ci): ledger cobre as versoes aplicadas por SQL dire | C | ver detalhe na seção F1b | resgatar |
| G8812 | #1812 | chore(types): sincroniza types.ts com o banco oficial | C | ver detalhe na seção F1b | resgatar |
| G8810 | #1810 | feat(db): comissão de 4% para todos até o percentual do | C | ver detalhe na seção F1b | resgatar |
| G8807 | #1807 | fix(sentry): nenhum dado de pessoa sai no envio de erro | C | ver detalhe na seção F1b | resgatar |
| G8797 | #1797 | fix(icp): tipo ICPData perde bitrix_id, que nao existe  | C | ver detalhe na seção F1b | resgatar |
| G8795 | #1795 | chore(db): a mesma migration tira bitrix24 dos 3 CHECKs | C | ver detalhe na seção F1b | resgatar |
| G8794 | #1794 | chore(db): tira bitrix24 do enum e dos CHECKs de origem | C | ver detalhe na seção F1b | resgatar |
| G8793 | #1793 | fix(edge): remove bitrix_id da allowlist do external-db | C | ver detalhe na seção F1b | resgatar |
| G8780 | #1780 | chore(db): tira o valor bitrix24 do enum integration_ki | C | ver detalhe na seção F1b | resgatar |
| G8776 | #1776 | chore(db): restos do bitrix24 saem do banco e do codigo | C | ver detalhe na seção F1b | resgatar |
| G8775 | #1775 | resgate: Merge remote-tracking branch 'origin/main' int | C | ver detalhe na seção F1b | resgatar |
| G8774 | #1774 | resgate: Merge remote-tracking branch 'origin/main' int | C | ver detalhe na seção F1b | resgatar |
| G8773 | #1773 | resgate: Merge remote-tracking branch 'origin/main' int | C | ver detalhe na seção F1b | resgatar |
| G8772 | #1772 | resgate: Merge remote-tracking branch 'origin/main' int | C | ver detalhe na seção F1b | resgatar |
| G8758 | #1758 | fix(db): sales_outbox aceita quarentena e historico tam | C | ver detalhe na seção F1b | resgatar |
| G8751 | #1751 | fix(eventos): fato sem destino ativo fica na outbox em  | C | ver detalhe na seção F1b | resgatar |
| G8747 | #1747 | chore(main): release 1.18.0 | C | ver detalhe na seção F1b | resgatar |
| G8745 | #1745 | chore(db): versiona na main o despachante de eventos e  | C | ver detalhe na seção F1b | resgatar |
| G8742 | #1742 | fix(ci): asserção do bucket winloss lê o ledger pelo no | C | ver detalhe na seção F1b | resgatar |
| G8735 | #1735 | fix(db): botao Encerrar alcada passa a encerrar de verd | C | ver detalhe na seção F1b | resgatar |
| G8734 | #1734 | feat(db): cadencia reagenda tentativa de verdade (resga | C | ver detalhe na seção F1b | resgatar |
| G8732 | #1732 | fix(db): liga semanal de /arena ganha alimentador de XP | C | ver detalhe na seção F1b | resgatar |
| G8731 | #1731 | fix(clientes): liga os produtores de cliente/renovacao  | C | ver detalhe na seção F1b | resgatar |
| G8730 | #1730 | feat(analytics): cadastro de orcamento por origem de le | C | ver detalhe na seção F1b | resgatar |
| G8729 | #1729 | feat(analytics): agregador de uso de produto alimenta o | C | ver detalhe na seção F1b | resgatar |
| G8728 | #1728 | feat(pricing): Radar de Concorrencia ganha o cadastro d | C | ver detalhe na seção F1b | resgatar |
| G8727 | #1727 | feat(win-loss): registra o desfecho da venda em deal_ou | C | ver detalhe na seção F1b | resgatar |
| G8726 | #1726 | feat(barramento): pedido avisa a etapa no barramento (r | C | ver detalhe na seção F1b | resgatar |
| G8725 | #1725 | feat(infra): cron do eventos-despachante (resgate da #1 | C | ver detalhe na seção F1b | resgatar |
| G8724 | #1724 | fix(db): religa o aviso de venda fechada sem trigger (r | C | ver detalhe na seção F1b | resgatar |
| G8720 | #1720 | chore(types): sincroniza types.ts e schema.sql com o ba | C | ver detalhe na seção F1b | resgatar |
| G8719 | #1719 | chore(main): release 1.18.0 | C | ver detalhe na seção F1b | resgatar |
| G8718 | #1718 | chore(types): sincroniza types.ts com o banco oficial ( | C | ver detalhe na seção F1b | resgatar |
| G8717 | #1717 | chore(types): sincroniza types.ts com o banco oficial | C | ver detalhe na seção F1b | resgatar |
| G8705 | #1705 | Pedido passa a avisar a etapa no barramento (champions. | C | ver detalhe na seção F1b | resgatar |
| G8703 | #1703 | chore(deps): bump @simplewebauthn/server from 14.2.0 to | C | ver detalhe na seção F1b | resgatar |
| G8697 | #1697 | chore(deps-dev): bump the build-tools group with 3 upda | C | ver detalhe na seção F1b | resgatar |
| G8682 | #1682 | feat(win-loss): registra o desfecho da venda em deal_ou | C | ver detalhe na seção F1b | resgatar |
| G8681 | #1681 | Radar de Concorrência ganha o cadastro de preço que nun | C | ver detalhe na seção F1b | resgatar |
| G8680 | #1680 | Resumo de uso de produto ganha o agregador que faltava  | C | ver detalhe na seção F1b | resgatar |
| G8679 | #1679 | feat(analytics): cadastro de orçamento por origem dá pr | C | ver detalhe na seção F1b | resgatar |
| G8678 | #1678 | Cliente/renovação: liga os três produtores que faltavam | C | ver detalhe na seção F1b | resgatar |
| G8675 | #1675 | fix(db): a liga semanal de /arena era um ranking de zer | C | ver detalhe na seção F1b | resgatar |
| G8673 | #1673 | [SUBSTITUÍDA PELA #1675] fix(db): a liga semanal de /ar | C | ver detalhe na seção F1b | resgatar |
| G8666 | #1666 | feat(segurança): o aviso de e-mail de login em disposit | C | ver detalhe na seção F1b | resgatar |
| G8665 | #1665 | Quem fecha venda volta a avisar a equipe: o trigger do  | C | ver detalhe na seção F1b | resgatar |
| G8658 | #1658 | Suíte E2E quote-to-sale volta a semear e limpar orçamen | C | ver detalhe na seção F1b | resgatar |
| G8626 | #1626 | feat(db): a regra "tentar de novo em N horas" da cadênc | C | ver detalhe na seção F1b | resgatar |
| G8616 | #1616 | ci(db): gate do schema.sql isenta migration que não mud | C | ver detalhe na seção F1b | resgatar |
| G8612 | #1612 | fix(db): botão Encerrar alçada passa a encerrar de verd | C | ver detalhe na seção F1b | resgatar |
| G8610 | #1610 | chore(db): agenda o cron de 1 min do eventos-despachant | C | ver detalhe na seção F1b | resgatar |
| G8608 | #1608 | chore(ui): Bitrix24 despacha o rótulo de sync que a edg | C | ver detalhe na seção F1b | resgatar |
| G8606 | #1606 | fix(ci): gate de migrations acusa colisão de versão ent | C | ver detalhe na seção F1b | resgatar |
| G8590 | #1590 | chore(main): release 1.18.0 | C | ver detalhe na seção F1b | resgatar |
| G8584 | #1584 | fix(db): assercao de ACL do lockout volta a refletir o  | C | ver detalhe na seção F1b | resgatar |
| G8583 | #1583 | fix(db): reverte grant de lockout para anon, que reabri | C | ver detalhe na seção F1b | resgatar |
| G8582 | #1582 | chore(types): sincroniza types.ts com o banco oficial | C | ver detalhe na seção F1b | resgatar |
| G8579 | #1579 | fix(tests): devolve prova de aprovacao e JWT completo a | C | ver detalhe na seção F1b | resgatar |
| G8573 | #1573 | feat(crm): calendário de feriados ganha tela e fecha a  | C | ver detalhe na seção F1b | resgatar |
| G8568 | #1568 | feat(crm): liga a página completa do Bitrix24, que exis | C | ver detalhe na seção F1b | resgatar |
| G8567 | #1567 | fix(db): reconcilia o ledger de migrations aplicadas no | C | ver detalhe na seção F1b | resgatar |
| G8566 | #1566 | fix(db): funcao de trigger deixa de ser chamavel por an | C | ver detalhe na seção F1b | resgatar |
| G8564 | #1564 | fix(db): purge diário de relatórios de CSP volta a roda | C | ver detalhe na seção F1b | resgatar |
| G8563 | #1563 | fix(test): destrava o CI alinhando 3 suítes com as regr | C | ver detalhe na seção F1b | resgatar |
| G8562 | #1562 | fix(db): lockout de login volta a funcionar e fecha a e | C | ver detalhe na seção F1b | resgatar |
| G8560 | #1560 | fix(ci): passa --yes ao publicar secrets, que travava o | C | ver detalhe na seção F1b | resgatar |
| G8552 | #1552 | fix(ui): devolve a folga do ratchet de complexidade con | C | ver detalhe na seção F1b | resgatar |
| G8551 | #1551 | fix: limpa o lint herdado da main e conserta o gerador  | C | ver detalhe na seção F1b | resgatar |
| G8549 | #1549 | fix(lint): limpa warnings herdados de complexidade e fo | C | ver detalhe na seção F1b | resgatar |
| G8548 | #1548 | fix(db): schema.sql completo e regenerado a partir do b | C | ver detalhe na seção F1b | resgatar |
| G8547 | #1547 | fix(ui): devolve a folga do ratchet de complexidade con | C | ver detalhe na seção F1b | resgatar |
| G8546 | #1546 | fix(schema): restaura o bloco de indices no gerador do  | C | ver detalhe na seção F1b | resgatar |
| G8545 | #1545 | chore: atualiza #1537 com a main e regenera rotas.json | C | ver detalhe na seção F1b | resgatar |
| G9923 | #923 | par na main | C | 20261204021000_retencao_cron_failure_a → 20261208400000_retencao_cron_failure_alerts.sql | resgatar |
| G9927 | #927 | par na main | C | 20261204030000_crons_customer_success. → 20261208460000_crons_customer_success.sql | resgatar |
| G9930 | #930 | - | A | nenhum blob ausente na main | fechar, tag |
| G9934 | #934 | - | A | nenhum blob ausente na main | fechar, tag |
| G9940 | #940 | par na main | C | 20261203140000_agenda_crons_orfaos.sql → 20261208300000_agenda_crons_orfaos.sql | resgatar |
| G9944 | #944 | falta arquivo | C | 20261202180000_agenda_crons_renovacao_ → **SEM PAR** | resgatar |
| G9945 | #945 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql | resgatar |
| G9946 | #946 | falta arquivo | C | 20261203130000_agenda_crons_functions_ → **SEM PAR** | resgatar |
| G9947 | #947 | par na main | C | 20261204090000_quote_to_sale_audit_fai → 20261208450000_quote_to_sale_audit_failure_visivel.sql; 20261204091000_event_trigger_revoga_an → 20261208451000_event_trigger_revoga_anon.sql | resgatar |
| G9948 | #948 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql | resgatar |
| G9949 | #949 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql; 20261206120000_profiling_sales_trigger → 20261209011000_profiling_sales_triggers_redundantes.sql | resgatar |
| G9950 | #950 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql; 20261206120000_profiling_sales_trigger → 20261209011000_profiling_sales_triggers_redundantes.sql | resgatar |
| G9951 | #951 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql; 20261206120000_profiling_sales_trigger → 20261209011000_profiling_sales_triggers_redundantes.sql | resgatar |
| G9952 | #952 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql; 20261206120000_profiling_sales_trigger → 20261209011000_profiling_sales_triggers_redundantes.sql | resgatar |
| G9953 | #953 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql; 20261206120000_profiling_sales_trigger → 20261209011000_profiling_sales_triggers_redundantes.sql | resgatar |
| G9954 | #954 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql; 20261206120000_profiling_sales_trigger → 20261209011000_profiling_sales_triggers_redundantes.sql | resgatar |
| G9955 | #955 | par na main | C | 20261203120000_mfa_sms_entrega_real.sq → 20261209010000_mfa_sms_entrega_real.sql; 20261206120000_profiling_sales_trigger → 20261209011000_profiling_sales_triggers_redundantes.sql | resgatar |
| G9983 | #983 | - | A | nenhum blob ausente na main | fechar, tag |
| G9988 | #988 | - | A | nenhum blob ausente na main | fechar, tag |
| G9989 | #989 | par na main | C | 20261209120000_bulk_transition_sale_st → 20261211150000_bulk_transition_sale_status.sql | resgatar |
| G9990 | #990 | - | A | nenhum blob ausente na main | fechar, tag |
| G9991 | #991 | par na main | C | 20261209050000_padroes_winloss_reais.s → 20261211140000_padroes_winloss_reais.sql | resgatar |
| G9993 | #993 | par na main | C | 20261128140000_semear_internal_secrets → 20261211130000_semear_internal_secrets_p0_r1.sql | resgatar |
| G9994 | #994 | par na main | C | 20261202210000_conquista_e_conversao_u → 20261208540000_conquista_e_conversao_usam_deal_status.sql | resgatar |
| G9995 | #995 | - | A | nenhum blob ausente na main | fechar, tag |
| G9996 | #996 | - | A | nenhum blob ausente na main | fechar, tag |
| G9998 | #998 | - | A | nenhum blob ausente na main | fechar, tag |
| G9999 | #999 | - | A | nenhum blob ausente na main | fechar, tag |
| G91001 | #1001 | - | A | nenhum blob ausente na main | fechar, tag |
| G91002 | #1002 | - | A | nenhum blob ausente na main | fechar, tag |
| G91003 | #1003 | - | A | nenhum blob ausente na main | fechar, tag |
| G91004 | #1004 | - | A | nenhum blob ausente na main | fechar, tag |
| G91005 | #1005 | - | A | nenhum blob ausente na main | fechar, tag |
| G91006 | #1006 | - | A | nenhum blob ausente na main | fechar, tag |
| G91007 | #1007 | - | A | nenhum blob ausente na main | fechar, tag |
| G91008 | #1008 | - | A | nenhum blob ausente na main | fechar, tag |
| G91009 | #1009 | - | A | nenhum blob ausente na main | fechar, tag |
| G91010 | #1010 | - | A | nenhum blob ausente na main | fechar, tag |
| G91011 | #1011 | - | A | nenhum blob ausente na main | fechar, tag |
| G91012 | #1012 | - | A | nenhum blob ausente na main | fechar, tag |
| G91013 | #1013 | - | A | nenhum blob ausente na main | fechar, tag |
| G91014 | #1014 | - | A | nenhum blob ausente na main | fechar, tag |
| G91015 | #1015 | - | A | nenhum blob ausente na main | fechar, tag |
| G91016 | #1016 | - | A | nenhum blob ausente na main | fechar, tag |
| G91017 | #1017 | - | A | nenhum blob ausente na main | fechar, tag |
| G91018 | #1018 | - | A | nenhum blob ausente na main | fechar, tag |
| G91034 | #1034 | par na main | C | 20261211120000_soft_delete_usa_audit_c → 20261211160000_soft_delete_usa_audit_canonico.sql | resgatar |
| G91057 | #1057 | - | A | nenhum blob ausente na main | fechar, tag |
| G91062 | #1062 | - | A | nenhum blob ausente na main | fechar, tag |
| G91080 | #1080 | falta arquivo | C | 20261207120000_sales_outbox_para_finan → 20261211120000_sales_outbox_para_finance.sql; 20261209050000_padroes_winloss_reais.s → 20261211140000_padroes_winloss_reais.sql | resgatar |
| G91086 | #1086 | ramo apagado pelo GitHub | A | ramo nao recuperavel, titulo e conversa ficam no PR | fechar, tag |
| G91087 | #1087 | - | A | nenhum blob ausente na main | fechar, tag |
| G91090 | #1090 | - | A | nenhum blob ausente na main | fechar, tag |
| G91096 | #1096 | - | A | nenhum blob ausente na main | fechar, tag |
| G91100 | #1100 | - | A | nenhum blob ausente na main | fechar, tag |
| G91105 | #1105 | - | A | nenhum blob ausente na main | fechar, tag |
| G91106 | #1106 | - | A | nenhum blob ausente na main | fechar, tag |
| G91107 | #1107 | - | A | nenhum blob ausente na main | fechar, tag |
| G91108 | #1108 | - | A | nenhum blob ausente na main | fechar, tag |
| G91109 | #1109 | - | A | nenhum blob ausente na main | fechar, tag |
| G91111 | #1111 | - | A | nenhum blob ausente na main | fechar, tag |
| G91112 | #1112 | - | A | nenhum blob ausente na main | fechar, tag |
| G91125 | #1125 | falta arquivo | C | edge-functions-bundle.yml → **SEM PAR**; edge-functions-input-validation.yml → **SEM PAR** | resgatar |
| G91127 | #1127 | - | A | nenhum blob ausente na main | fechar, tag |
| G91128 | #1128 | - | A | nenhum blob ausente na main | fechar, tag |
| G91129 | #1129 | - | A | nenhum blob ausente na main | fechar, tag |
| G91130 | #1130 | - | A | nenhum blob ausente na main | fechar, tag |
| G91131 | #1131 | - | A | nenhum blob ausente na main | fechar, tag |
| G91132 | #1132 | par na main | C | 20261215120000_rate_limit_embed_persis → 20261217090000_rate_limit_embed_persistente.sql | resgatar |
| G91142 | #1142 | - | A | nenhum blob ausente na main | fechar, tag |
| G91143 | #1143 | - | A | nenhum blob ausente na main | fechar, tag |
| G91152 | #1152 | - | A | nenhum blob ausente na main | fechar, tag |
| G91153 | #1153 | - | A | nenhum blob ausente na main | fechar, tag |
| G91158 | #1158 | - | A | nenhum blob ausente na main | fechar, tag |
| G91163 | #1163 | falta arquivo | C | edge-functions-bundle.yml → **SEM PAR**; edge-functions-input-validation.yml → **SEM PAR** | resgatar |
| G91171 | #1171 | par na main | C | 20261217100000_sales_outbox_payload_co → 20261219100000_sales_outbox_payload_contrato_finance.sql | resgatar |
| G91179 | #1179 | - | A | nenhum blob ausente na main | fechar, tag |
| G91182 | #1182 | - | A | nenhum blob ausente na main | fechar, tag |
| G91185 | #1185 | - | A | nenhum blob ausente na main | fechar, tag |
| G91186 | #1186 | par na main | C | 20261217110000_award_bonus_valida_trig → 20261219110000_award_bonus_valida_trigger_condition_no_servidor.sql | resgatar |
| G91187 | #1187 | - | A | nenhum blob ausente na main | fechar, tag |
| G91188 | #1188 | par na main | C | 20261217130000_restringe_leitura_entit → 20261219120000_restringe_leitura_entity_versions.sql | resgatar |
| G91189 | #1189 | par na main | C | 20261217120000_remove_policy_permissiv → 20261219130000_remove_policy_permissiva_nps_surveys_commercial_approval.sql | resgatar |
| G91190 | #1190 | par na main | C | 20261217140000_fecha_leitura_atingimen → 20261219140000_fecha_leitura_atingimento_de_meta.sql | resgatar |
| G91191 | #1191 | par na main | C | 20261217150000_fecha_leitura_avaliacao → 20261219150000_fecha_leitura_avaliacao_individual_coaching.sql | resgatar |
| G91192 | #1192 | par na main | C | 20261217170000_amarra_intent_audit_log → 20261219160000_amarra_intent_audit_logs_ao_autor.sql | resgatar |
| G91194 | #1194 | par na main | C | 20261217160000_revoke_anon_vendas_clie → 20261219170000_revoke_anon_vendas_clientes_dinheiro.sql | resgatar |
| G91195 | #1195 | par na main | C | 20261217180000_revoga_dml_anonimo_segr → 20261219180000_revoga_dml_anonimo_segredos_e_configuracao.sql | resgatar |
| G91197 | #1197 | - | A | nenhum blob ausente na main | fechar, tag |
| G91198 | #1198 | - | A | nenhum blob ausente na main | fechar, tag |
| G91199 | #1199 | par na main | C | 20261218003000_separa_arquivado_de_gan → 20261219190000_separa_arquivado_de_ganho.sql | resgatar |
| G91200 | #1200 | par na main | C | 20261218010000_consolida_rebaixamento_ → 20261219200000_consolida_rebaixamento_cotacao_expirada.sql | resgatar |
| G91202 | #1202 | par na main | C | 20261218020000_aplica_quorum_e_prazo_d → 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql | resgatar |
| G91203 | #1203 | par na main | C | 20261219000000_remove_refresh_reindex_ → 20261219300000_remove_refresh_reindex_v1_quebradas.sql | resgatar |
| G91204 | #1204 | par na main | C | 20261218063000_sinaliza_comissao_para_ → 20261219220000_sinaliza_comissao_para_revisao.sql | resgatar |
| G91205 | #1205 | par na main | C | 20261218080000_check_is_first_activati → 20261219230000_check_is_first_activation_ignora_venda_excluida.sql | resgatar |
| G91207 | #1207 | par na main | C | 20261218103000_valida_constraints_inte → 20261219240000_valida_constraints_integridade_negocio.sql | resgatar |
| G91208 | #1208 | par na main | C | 20261218100000_check_status_quotes.sql → 20261219250000_check_status_quotes.sql | resgatar |
| G91209 | #1209 | par na main | C | 20261218130000_threshold_alert_sdr_par → 20261219260000_threshold_alert_sdr_para_numeric.sql | resgatar |
| G91210 | #1210 | par na main | C | 20261218133000_fk_quote_conversion_aud → 20261219270000_fk_quote_conversion_audit.sql | resgatar |
| G91211 | #1211 | par na main | C | 20261218140000_remove_indices_exatamen → 20261219280000_remove_indices_exatamente_duplicados.sql | resgatar |
| G91212 | #1212 | par na main | C | 20261218143000_remove_gatilhos_duplica → 20261219290000_remove_gatilhos_duplicados_updated_at.sql | resgatar |
| G91213 | #1213 | - | A | nenhum blob ausente na main | fechar, tag |
| G91214 | #1214 | par na main | C | 20261218170000_unifica_retencao_dedupe → 20261219350000_unifica_retencao_dedupe_webhook.sql | resgatar |
| G91215 | #1215 | par na main | C | 20261218160000_gera_segredo_webhook_wi → 20261219360000_gera_segredo_webhook_winloss_no_servidor.sql | resgatar |
| G91216 | #1216 | par na main | C | 20261219010000_restaura_retry_do_trigg → 20261219310000_restaura_retry_do_trigger_internal_edge_job.sql | resgatar |
| G91217 | #1217 | par na main | C | 20261219020000_drop_tabelas_orfas_clas → 20261219320000_drop_tabelas_orfas_classificadas.sql | resgatar |
| G91218 | #1218 | par na main | C | 20261219030000_maintenance_log_grava_f → 20261219330000_maintenance_log_grava_falha.sql | resgatar |
| G91220 | #1220 | par na main | C | 20261219040000_trigger_updated_at_11_t → 20261219340000_trigger_updated_at_11_tabelas_sem_gatilho.sql | resgatar |
| G91222 | #1222 | - | A | nenhum blob ausente na main | fechar, tag |
| G91223 | #1223 | par na main | C | 20261217120000_remove_policy_permissiv → 20261219130000_remove_policy_permissiva_nps_surveys_commercial_approval.sql | resgatar |
| G91224 | #1224 | par na main | C | 20261217160000_revoke_anon_vendas_clie → 20261219170000_revoke_anon_vendas_clientes_dinheiro.sql | resgatar |
| G91234 | #1234 | - | A | nenhum blob ausente na main | fechar, tag |
| G91235 | #1235 | par na main | C | 20261207120000_sales_outbox_para_finan → 20261211120000_sales_outbox_para_finance.sql | resgatar |
| G91236 | #1236 | par na main | C | 20261207120000_sales_outbox_para_finan → 20261211120000_sales_outbox_para_finance.sql | resgatar |
| G91237 | #1237 | - | A | nenhum blob ausente na main | fechar, tag |
| G91238 | #1238 | - | A | nenhum blob ausente na main | fechar, tag |
| G91239 | #1239 | - | A | nenhum blob ausente na main | fechar, tag |
| G91240 | #1240 | - | A | nenhum blob ausente na main | fechar, tag |
| G91241 | #1241 | - | A | nenhum blob ausente na main | fechar, tag |
| G91242 | #1242 | par na main | C | 20261211120000_soft_delete_usa_audit_c → 20261211160000_soft_delete_usa_audit_canonico.sql | resgatar |
| G91243 | #1243 | - | A | nenhum blob ausente na main | fechar, tag |
| G91244 | #1244 | - | A | nenhum blob ausente na main | fechar, tag |
| G91245 | #1245 | - | A | nenhum blob ausente na main | fechar, tag |
| G91246 | #1246 | - | A | nenhum blob ausente na main | fechar, tag |
| G91247 | #1247 | - | A | nenhum blob ausente na main | fechar, tag |
| G91248 | #1248 | - | A | nenhum blob ausente na main | fechar, tag |
| G91249 | #1249 | - | A | nenhum blob ausente na main | fechar, tag |
| G91250 | #1250 | par na main | C | 20261128140000_semear_internal_secrets → 20261211130000_semear_internal_secrets_p0_r1.sql | resgatar |
| G91251 | #1251 | par na main | C | 20261202210000_conquista_e_conversao_u → 20261208540000_conquista_e_conversao_usam_deal_status.sql | resgatar |
| G91252 | #1252 | - | A | nenhum blob ausente na main | fechar, tag |
| G91253 | #1253 | - | A | nenhum blob ausente na main | fechar, tag |
| G91254 | #1254 | - | A | nenhum blob ausente na main | fechar, tag |
| G91255 | #1255 | - | A | nenhum blob ausente na main | fechar, tag |
| G91256 | #1256 | - | A | nenhum blob ausente na main | fechar, tag |
| G91257 | #1257 | - | A | nenhum blob ausente na main | fechar, tag |
| G91258 | #1258 | - | A | nenhum blob ausente na main | fechar, tag |
| G91259 | #1259 | par na main | C | 20261209120000_bulk_transition_sale_st → 20261211150000_bulk_transition_sale_status.sql | resgatar |
| G91260 | #1260 | - | A | nenhum blob ausente na main | fechar, tag |
| G91261 | #1261 | - | A | nenhum blob ausente na main | fechar, tag |
| G91262 | #1262 | - | A | nenhum blob ausente na main | fechar, tag |
| G91263 | #1263 | - | A | nenhum blob ausente na main | fechar, tag |
| G91264 | #1264 | par na main | C | 20261211120000_soft_delete_usa_audit_c → 20261211160000_soft_delete_usa_audit_canonico.sql | resgatar |
| G91265 | #1265 | - | A | nenhum blob ausente na main | fechar, tag |
| G91266 | #1266 | falta arquivo | C | 20261207120000_sales_outbox_para_finan → 20261211120000_sales_outbox_para_finance.sql; 20261209050000_padroes_winloss_reais.s → 20261211140000_padroes_winloss_reais.sql | resgatar |
| G91267 | #1267 | par na main | C | 20261215120000_rate_limit_embed_persis → 20261217090000_rate_limit_embed_persistente.sql | resgatar |
| G91268 | #1268 | - | A | nenhum blob ausente na main | fechar, tag |
| G91269 | #1269 | - | A | nenhum blob ausente na main | fechar, tag |
| G91270 | #1270 | - | A | nenhum blob ausente na main | fechar, tag |
| G91271 | #1271 | ramo apagado pelo GitHub | A | ramo nao recuperavel, titulo e conversa ficam no PR | fechar, tag |
| G91272 | #1272 | par na main | C | 20261209050000_padroes_winloss_reais.s → 20261211140000_padroes_winloss_reais.sql | resgatar |
| G91276 | #1276 | - | A | nenhum blob ausente na main | fechar, tag |
| G91277 | #1277 | - | A | nenhum blob ausente na main | fechar, tag |
| G91280 | #1280 | par na main | C | approval_quorum_assertions.sql → 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql (parecido) | resgatar |
| G91281 | #1281 | - | A | nenhum blob ausente na main | fechar, tag |
| G91282 | #1282 | - | A | nenhum blob ausente na main | fechar, tag |
| G91285 | #1285 | - | A | nenhum blob ausente na main | fechar, tag |
| G91290 | #1290 | falta arquivo | C | zz-probe-prt.yml → **SEM PAR** | resgatar |
| G91291 | #1291 | - | A | nenhum blob ausente na main | fechar, tag |
| G91293 | #1293 | falta arquivo | C | csvImport.test.ts → **SEM PAR**; csvImport.ts → **SEM PAR** | resgatar |
| G91294 | #1294 | - | A | nenhum blob ausente na main | fechar, tag |
| G91296 | #1296 | - | A | nenhum blob ausente na main | fechar, tag |
| G91299 | #1299 | - | A | nenhum blob ausente na main | fechar, tag |
| G91300 | #1300 | - | A | nenhum blob ausente na main | fechar, tag |
| G91302 | #1302 | par na main | C | 20261212150000_quotes_status_aceita_co → 20261219365000_quotes_status_aceita_converted.sql | resgatar |
| G91304 | #1304 | falta arquivo | C | index.ts → **SEM PAR**; 20261219390000_bi_abc_agrega_no_banco. → 20261220000100_bi_abc_agrega_no_banco.sql | resgatar |
| G91306 | #1306 | - | A | nenhum blob ausente na main | fechar, tag |
| G91309 | #1309 | - | A | nenhum blob ausente na main | fechar, tag |
| G91310 | #1310 | - | A | nenhum blob ausente na main | fechar, tag |
| G91313 | #1313 | par na main | C | 20261219630000_relatorio_atividades_ag → 20261221030000_relatorio_atividades_agregado_no_banco.sql | resgatar |
| G91314 | #1314 | - | A | nenhum blob ausente na main | fechar, tag |
| G91315 | #1315 | - | A | nenhum blob ausente na main | fechar, tag |
| G91316 | #1316 | - | A | nenhum blob ausente na main | fechar, tag |
| G91317 | #1317 | - | A | nenhum blob ausente na main | fechar, tag |
| G91318 | #1318 | - | A | nenhum blob ausente na main | fechar, tag |
| G91319 | #1319 | - | A | nenhum blob ausente na main | fechar, tag |
| G91320 | #1320 | - | A | nenhum blob ausente na main | fechar, tag |
| G91322 | #1322 | - | A | nenhum blob ausente na main | fechar, tag |
| G91323 | #1323 | - | A | nenhum blob ausente na main | fechar, tag |
| G91324 | #1324 | - | A | nenhum blob ausente na main | fechar, tag |
| G91327 | #1327 | - | A | nenhum blob ausente na main | fechar, tag |
| G91331 | #1331 | - | A | nenhum blob ausente na main | fechar, tag |
| G91332 | #1332 | - | A | nenhum blob ausente na main | fechar, tag |
| G91335 | #1335 | - | A | nenhum blob ausente na main | fechar, tag |
| G91336 | #1336 | - | A | nenhum blob ausente na main | fechar, tag |
| G91337 | #1337 | - | A | nenhum blob ausente na main | fechar, tag |
| G91338 | #1338 | - | A | nenhum blob ausente na main | fechar, tag |
| G91340 | #1340 | - | A | nenhum blob ausente na main | fechar, tag |
| G91341 | #1341 | - | A | nenhum blob ausente na main | fechar, tag |
| G91343 | #1343 | - | A | nenhum blob ausente na main | fechar, tag |
| G91344 | #1344 | - | A | nenhum blob ausente na main | fechar, tag |
| G91345 | #1345 | - | A | nenhum blob ausente na main | fechar, tag |
| G91346 | #1346 | - | A | nenhum blob ausente na main | fechar, tag |
| G91347 | #1347 | - | A | nenhum blob ausente na main | fechar, tag |
| G91348 | #1348 | - | A | nenhum blob ausente na main | fechar, tag |
| G91349 | #1349 | - | A | nenhum blob ausente na main | fechar, tag |
| G91350 | #1350 | - | A | nenhum blob ausente na main | fechar, tag |
| G91351 | #1351 | - | A | nenhum blob ausente na main | fechar, tag |
| G91352 | #1352 | - | A | nenhum blob ausente na main | fechar, tag |
| G91353 | #1353 | - | A | nenhum blob ausente na main | fechar, tag |
| G91354 | #1354 | - | A | nenhum blob ausente na main | fechar, tag |
| G91356 | #1356 | - | A | nenhum blob ausente na main | fechar, tag |
| G91357 | #1357 | - | A | nenhum blob ausente na main | fechar, tag |
| G91358 | #1358 | - | A | nenhum blob ausente na main | fechar, tag |
| G91359 | #1359 | - | A | nenhum blob ausente na main | fechar, tag |
| G91360 | #1360 | - | A | nenhum blob ausente na main | fechar, tag |
| G91361 | #1361 | - | A | nenhum blob ausente na main | fechar, tag |
| G91362 | #1362 | - | A | nenhum blob ausente na main | fechar, tag |
| G91363 | #1363 | - | A | nenhum blob ausente na main | fechar, tag |
| G91364 | #1364 | - | A | nenhum blob ausente na main | fechar, tag |
| G91365 | #1365 | - | A | nenhum blob ausente na main | fechar, tag |
| G91366 | #1366 | - | A | nenhum blob ausente na main | fechar, tag |
| G91367 | #1367 | - | A | nenhum blob ausente na main | fechar, tag |
| G91368 | #1368 | - | A | nenhum blob ausente na main | fechar, tag |
| G91369 | #1369 | - | A | nenhum blob ausente na main | fechar, tag |
| G91370 | #1370 | - | A | nenhum blob ausente na main | fechar, tag |
| G91371 | #1371 | - | A | nenhum blob ausente na main | fechar, tag |
| G91372 | #1372 | - | A | nenhum blob ausente na main | fechar, tag |
| G91373 | #1373 | par na main | C | approval_quorum_assertions.sql → 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql (parecido) | resgatar |
| G91374 | #1374 | par na main | C | approval_quorum_assertions.sql → 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql (parecido) | resgatar |
| G91375 | #1375 | falta arquivo | C | index.ts → **SEM PAR**; 20261219390000_bi_abc_agrega_no_banco. → 20261220000100_bi_abc_agrega_no_banco.sql | resgatar |
| G91376 | #1376 | falta arquivo | C | index.ts → **SEM PAR**; 20261219390000_bi_abc_agrega_no_banco. → 20261220000100_bi_abc_agrega_no_banco.sql | resgatar |
| G91377 | #1377 | - | A | nenhum blob ausente na main | fechar, tag |
| G91378 | #1378 | - | A | nenhum blob ausente na main | fechar, tag |
| G91379 | #1379 | falta arquivo | C | index.ts → **SEM PAR** | resgatar |
| G91381 | #1381 | - | A | nenhum blob ausente na main | fechar, tag |
| G91385 | #1385 | par na main | C | 20261219640000_aprovacao_orcamento_por → 20261221050000_aprovacao_orcamento_por_email_rn24.sql | resgatar |
| G91392 | #1392 | - | A | nenhum blob ausente na main | fechar, tag |
| G91410 | #1410 | - | A | nenhum blob ausente na main | fechar, tag |
| G91424 | #1424 | - | A | nenhum blob ausente na main | fechar, tag |
| G91425 | #1425 | par na main | C | 20261219630000_conquista_e_conversao_u → 20261208540000_conquista_e_conversao_usam_deal_status.sql | resgatar |
| G91435 | #1435 | - | A | nenhum blob ausente na main | fechar, tag |
| G91437 | #1437 | - | A | nenhum blob ausente na main | fechar, tag |
| G91441 | #1441 | - | A | nenhum blob ausente na main | fechar, tag |
| G91444 | #1444 | - | A | nenhum blob ausente na main | fechar, tag |
| G91446 | #1446 | - | A | nenhum blob ausente na main | fechar, tag |
| G91448 | #1448 | - | A | nenhum blob ausente na main | fechar, tag |
| G91449 | #1449 | - | A | nenhum blob ausente na main | fechar, tag |
| G91451 | #1451 | - | A | nenhum blob ausente na main | fechar, tag |
| G91454 | #1454 | - | A | nenhum blob ausente na main | fechar, tag |
| G91457 | #1457 | par na main | C | 20261219800000_conquista_e_conversao_u → 20261208540000_conquista_e_conversao_usam_deal_status.sql | resgatar |
| G91459 | #1459 | - | A | nenhum blob ausente na main | fechar, tag |
| G91460 | #1460 | falta arquivo | C | index.ts → **SEM PAR**; approval_quorum_assertions.sql → 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql (parecido) | resgatar |
| G91461 | #1461 | falta arquivo | C | index.ts → **SEM PAR**; approval_quorum_assertions.sql → 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql (parecido) | resgatar |
| G91489 | #1489 | - | A | nenhum blob ausente na main | fechar, tag |
| G91494 | #1494 | falta arquivo | C | index.ts → **SEM PAR** | resgatar |
| G91499 | #1499 | - | A | nenhum blob ausente na main | fechar, tag |
| G91506 | #1506 | par na main | C | 20261230150000_papel_coordenador_comer → 20261230220000_papel_coordenador_comercial.sql; 20261230151000_alcada_desconto_paramet → 20261230170000_alcada_desconto_parametrizada.sql | resgatar |
| G91507 | #1507 | - | A | nenhum blob ausente na main | fechar, tag |
| G91508 | #1508 | par na main | C | 20261230180000_comissao_provisoria_fir → 20261230230000_comissao_provisoria_firme_em_15_dias.sql | resgatar |
| G91510 | #1510 | - | A | nenhum blob ausente na main | fechar, tag |
| G91520 | #1520 | - | A | nenhum blob ausente na main | fechar, tag |
| G91545 | #1545 | - | A | nenhum blob ausente na main | fechar, tag |
| G91546 | #1546 | - | A | nenhum blob ausente na main | fechar, tag |
| G91547 | #1547 | - | A | nenhum blob ausente na main | fechar, tag |
| G91548 | #1548 | - | A | nenhum blob ausente na main | fechar, tag |
| G91549 | #1549 | - | A | nenhum blob ausente na main | fechar, tag |
| G91551 | #1551 | - | A | nenhum blob ausente na main | fechar, tag |
| G91552 | #1552 | - | A | nenhum blob ausente na main | fechar, tag |
| G91560 | #1560 | - | A | nenhum blob ausente na main | fechar, tag |
| G91562 | #1562 | par na main | C | 20270107000000_lockout_por_email_do_jw → 20270114000000_lockout_por_email_do_jwt.sql; approval_quorum_assertions.sql → 20261219210000_aplica_quorum_e_prazo_de_aprovacao.sql (parecido) | resgatar |
| G91563 | #1563 | par na main | C | 20270107000000_restaura_execute_record → 20270117000000_restaura_execute_record_successful_login.sql | resgatar |
| G91564 | #1564 | par na main | C | 20270108000000_corrige_purge_de_csp_no → 20270115000000_corrige_purge_de_csp_no_cron.sql | resgatar |
| G91566 | #1566 | par na main | C | 20270109000000_fecha_funcoes_de_trigge → 20270116000000_fecha_funcoes_de_trigger_para_anon.sql | resgatar |
| G91567 | #1567 | - | A | nenhum blob ausente na main | fechar, tag |
| G91568 | #1568 | - | A | nenhum blob ausente na main | fechar, tag |
| G91573 | #1573 | - | A | nenhum blob ausente na main | fechar, tag |
| G91579 | #1579 | - | A | nenhum blob ausente na main | fechar, tag |
| G91582 | #1582 | - | A | nenhum blob ausente na main | fechar, tag |
| G91583 | #1583 | par na main | C | 20270120000000_restaura_revogacao_do_l → 20270118000000_restaura_grant_lockout_para_anon.sql (parecido) | resgatar |
| G91584 | #1584 | - | A | nenhum blob ausente na main | fechar, tag |
| G91590 | #1590 | - | A | nenhum blob ausente na main | fechar, tag |
| G91606 | #1606 | - | A | nenhum blob ausente na main | fechar, tag |
| G91608 | #1608 | falta arquivo | C | Bitrix24Tab.test.tsx → **SEM PAR**; Bitrix24Tab.tsx → **SEM PAR** | resgatar |
| G91610 | #1610 | par na main | C | 20270227000000_cron_eventos_despachant → 20270249000000_cron_eventos_despachante.sql | resgatar |
| G91612 | #1612 | - | A | nenhum blob ausente na main | fechar, tag |
| G91616 | #1616 | - | A | nenhum blob ausente na main | fechar, tag |
| G91626 | #1626 | - | A | nenhum blob ausente na main | fechar, tag |
| G91658 | #1658 | - | A | nenhum blob ausente na main | fechar, tag |
| G91665 | #1665 | par na main | C | 20270226000000_religa_aviso_de_venda_f → 20270248000000_religa_aviso_de_venda_fechada.sql | resgatar |
| G91666 | #1666 | - | A | nenhum blob ausente na main | fechar, tag |
| G91673 | #1673 | par na main | C | 20270128000000_liga_semanal_ganha_alim → 20270244000000_liga_semanal_ganha_alimentador.sql; 20270130000000_cron_auto_teste_de_inte → 20270260000000_cron_auto_teste_de_integracoes.sql | resgatar |
| G91675 | #1675 | - | A | nenhum blob ausente na main | fechar, tag |
| G91678 | #1678 | par na main | C | 20270224000000_espelha_atividade_na_co → 20270246000000_espelha_atividade_na_conta.sql | resgatar |
| G91679 | #1679 | - | A | nenhum blob ausente na main | fechar, tag |
| G91680 | #1680 | - | A | nenhum blob ausente na main | fechar, tag |
| G91681 | #1681 | par na main | C | 20270225000000_preco_de_concorrente_ga → 20270247000000_preco_de_concorrente_ganha_quem_escreve.sql | resgatar |
| G91682 | #1682 | par na main | C | 20270223000000_registra_desfecho_da_ve → 20270250000000_registra_desfecho_da_venda.sql | resgatar |
| G91697 | #1697 | - | A | nenhum blob ausente na main | fechar, tag |
| G91703 | #1703 | - | A | nenhum blob ausente na main | fechar, tag |
| G91705 | #1705 | - | A | nenhum blob ausente na main | fechar, tag |
| G91717 | #1717 | - | A | nenhum blob ausente na main | fechar, tag |
| G91718 | #1718 | - | A | nenhum blob ausente na main | fechar, tag |
| G91719 | #1719 | - | A | nenhum blob ausente na main | fechar, tag |
| G91720 | #1720 | - | A | nenhum blob ausente na main | fechar, tag |
| G91724 | #1724 | par na main | C | 20270226000000_religa_aviso_de_venda_f → 20270248000000_religa_aviso_de_venda_fechada.sql | resgatar |
| G91725 | #1725 | par na main | C | 20270227000000_cron_eventos_despachant → 20270249000000_cron_eventos_despachante.sql | resgatar |
| G91726 | #1726 | - | A | nenhum blob ausente na main | fechar, tag |
| G91727 | #1727 | par na main | C | 20270223000000_registra_desfecho_da_ve → 20270250000000_registra_desfecho_da_venda.sql | resgatar |
| G91728 | #1728 | par na main | C | 20270225000000_preco_de_concorrente_ga → 20270247000000_preco_de_concorrente_ganha_quem_escreve.sql | resgatar |
| G91729 | #1729 | - | A | nenhum blob ausente na main | fechar, tag |
| G91730 | #1730 | - | A | nenhum blob ausente na main | fechar, tag |
| G91731 | #1731 | par na main | C | 20270224000000_espelha_atividade_na_co → 20270246000000_espelha_atividade_na_conta.sql | resgatar |
| G91732 | #1732 | - | A | nenhum blob ausente na main | fechar, tag |
| G91734 | #1734 | - | A | nenhum blob ausente na main | fechar, tag |
| G91735 | #1735 | - | A | nenhum blob ausente na main | fechar, tag |
| G91742 | #1742 | - | A | nenhum blob ausente na main | fechar, tag |
| G91745 | #1745 | par na main | C | 20270226000000_religa_aviso_de_venda_f → 20270248000000_religa_aviso_de_venda_fechada.sql; 20270227000000_cron_eventos_despachant → 20270249000000_cron_eventos_despachante.sql | resgatar |
| G91747 | #1747 | - | A | nenhum blob ausente na main | fechar, tag |
| G91751 | #1751 | par na main | C | 20270301000000_evento_sem_destino_fica → 20270372000000_evento_sem_destino_fica_na_outbox.sql; evento_sem_destino_fica_na_outbox_asse → 20270372000000_evento_sem_destino_fica_na_outbox.sql (parecido) | resgatar |
| G91758 | #1758 | par na main | C | 20270271000000_sales_outbox_constraint → 20270264000000_sales_outbox_constraint_quarentena_e_historico.sql | resgatar |
| G91772 | #1772 | - | A | nenhum blob ausente na main | fechar, tag |
| G91773 | #1773 | par na main | C | 20270219000000_agregador_de_uso_de_pro → 20270243000000_agregador_de_uso_de_produto_alimenta_o_resumo.sql | resgatar |
| G91774 | #1774 | par na main | C | 20270128000000_liga_semanal_ganha_alim → 20270244000000_liga_semanal_ganha_alimentador.sql | resgatar |
| G91775 | #1775 | par na main | C | 20270216000000_apagar_orcamento_leva_p → 20270261000000_apagar_orcamento_leva_prova_e_cadencia.sql | resgatar |
| G91776 | #1776 | - | A | nenhum blob ausente na main | fechar, tag |
| G91780 | #1780 | - | A | nenhum blob ausente na main | fechar, tag |
| G91793 | #1793 | - | A | nenhum blob ausente na main | fechar, tag |
| G91794 | #1794 | par na main | C | 20270292000000_enum_integration_kind_s → 20261013153000_integration_secret_refs.sql (parecido) | resgatar |
| G91795 | #1795 | - | A | nenhum blob ausente na main | fechar, tag |
| G91797 | #1797 | - | A | nenhum blob ausente na main | fechar, tag |
| G91807 | #1807 | - | A | nenhum blob ausente na main | fechar, tag |
| G91810 | #1810 | par na main | C | 20270298000000_comissao_unica_de_4_por → 20270337000000_comissao_unica_de_4_por_cento.sql | resgatar |
| G91812 | #1812 | - | A | nenhum blob ausente na main | fechar, tag |
| G91814 | #1814 | - | A | nenhum blob ausente na main | fechar, tag |
| G91818 | #1818 | - | A | nenhum blob ausente na main | fechar, tag |
| G91820 | #1820 | - | A | nenhum blob ausente na main | fechar, tag |
| G91823 | #1823 | - | A | nenhum blob ausente na main | fechar, tag |
| G91825 | #1825 | - | A | nenhum blob ausente na main | fechar, tag |
| G91828 | #1828 | - | A | nenhum blob ausente na main | fechar, tag |
| G91829 | #1829 | - | A | nenhum blob ausente na main | fechar, tag |
| G91830 | #1830 | - | A | nenhum blob ausente na main | fechar, tag |
| G91831 | #1831 | falta arquivo | C | cron-e-botoes-auth_test.ts → **SEM PAR** | resgatar |
| G91841 | #1841 | - | A | nenhum blob ausente na main | fechar, tag |
| G91842 | #1842 | - | A | nenhum blob ausente na main | fechar, tag |
| G91843 | #1843 | - | A | nenhum blob ausente na main | fechar, tag |
| G91844 | #1844 | - | A | nenhum blob ausente na main | fechar, tag |
| G91846 | #1846 | - | A | nenhum blob ausente na main | fechar, tag |
| G91847 | #1847 | - | A | nenhum blob ausente na main | fechar, tag |
| G91848 | #1848 | - | A | nenhum blob ausente na main | fechar, tag |
| G91849 | #1849 | - | A | nenhum blob ausente na main | fechar, tag |
| G91850 | #1850 | - | A | nenhum blob ausente na main | fechar, tag |
| G91851 | #1851 | - | A | nenhum blob ausente na main | fechar, tag |
| G91852 | #1852 | - | A | nenhum blob ausente na main | fechar, tag |
| G91853 | #1853 | - | A | nenhum blob ausente na main | fechar, tag |
| G91855 | #1855 | - | A | nenhum blob ausente na main | fechar, tag |
| G91859 | #1859 | falta arquivo | C | 20270340000000_barramento_kit_0230.sql → **SEM PAR** | resgatar |
| G91860 | #1860 | - | A | nenhum blob ausente na main | fechar, tag |
| G91867 | #1867 | - | A | nenhum blob ausente na main | fechar, tag |
| G91875 | #1875 | falta arquivo | C | 20270340000000_barramento_kit_0230.sql → **SEM PAR** | resgatar |
| G91882 | #1882 | falta arquivo | C | cron-e-botoes-auth_test.ts → **SEM PAR**; evento_sem_destino_fica_na_outbox_asse → 20270372000000_evento_sem_destino_fica_na_outbox.sql (parecido) | resgatar |
| G91888 | #1888 | - | A | nenhum blob ausente na main | fechar, tag |
| G91893 | #1893 | - | A | nenhum blob ausente na main | fechar, tag |
| G91917 | #1917 | par na main | C | 20270360000000_acesso_segue_o_departam → 20270367000000_acesso_segue_o_departamento_pessoal.sql; 20270361000000_item_sem_valor_nao_vira → 20270368000000_item_sem_valor_nao_vira_pedido.sql | resgatar |
| G91923 | #1923 | par na main | C | 20270368000000_conquista_de_territorio → 20270370000000_conquista_de_territorio_volta_a_cobrir_update.sql; 20270369000000_varredura_de_pii_cabe_n → 20270371000000_varredura_de_pii_cabe_no_tempo.sql | resgatar |
| G91925 | #1925 | par na main | C | varredura_so_pelo_servidor_assertions. → 20261201200000_credita_xp_de_venda_no_servidor.sql (parecido) | resgatar |
| G91929 | #1929 | - | A | nenhum blob ausente na main | fechar, tag |
| G91930 | #1930 | par na main | C | 20270389500000_acertos_depois_da_ordem → 20270375000000_acertos_depois_da_ordem_trocada.sql; 20270389600000_item_sem_valor_nao_vira → 20270368000000_item_sem_valor_nao_vira_pedido.sql | resgatar |
## F2 — ramos fora da main (109 ramos, 30 com arquivo que a main não tem)

Pares provados (o conteúdo já está na main com outro nome/versão):

| # | Ramo / arquivo | Par na main | Veredito |
|---|---|---|---|
| G030 | `20270368_conquista_de_territorio` | `20270370` | B |
| G031 | `20270369_varredura_de_pii_cabe_no_tempo` | `20270371` | B |
| G032 | `20270370_envio_parcial_autorizado` | `20270377` | B |
| G033 | `20270301` / `20270262_evento_sem_destino_fica_na_outbox` | `20270372` | B |
| G034 | `20270273_bitrix_fora_de_verdade` / `20270292_enum` | `integration_kind_sem_bitrix` | B |
| G035 | `20270103_envio_de_orcamento_e_pedido_de_desconto` | `20270105000000` | B |
| G036 | `approval_quorum_assertions.sql` | `quorum_aprovacao_assertions.sql` | B |
| G037 | `cron-e-botoes-auth_test.ts` | `supabase/functions/detect-stuck-deals/cron-e-botoes-auth_test.ts` | B |
| G038 | `varredura_so_pelo_servidor_assertions.sql` | `supabase/tests/jsonb_pii_varredura_assertions.sql` (8 citações a `anonymize_jsonb_pii`) | B |
| G039 | `20270298000000_comissao_unica_de_4_por_cento.sql` | — | C (NÃO VERIFICADO: nenhum candidato da main tem o mesmo nome) |
| G040 | `supabase/tests/evento_sem_destino_fica_na_outbox_assertions.sql` | — | C (falta provar) |
| G041 | ramos `arquivo/*` e `resgate/20261223/*` | — | E (fotos e resgates antigos, tag preservada) |
| G042 | 1 stash | — | C (falta abrir) |

## F3 — arquivos apagados na história inteira e ausentes hoje (1733)

`git log --diff-filter=D` filtrado por `git cat-file -e origin/main:<f>` (excluídos `.snap`, `.lock`, `types.ts`).
**1733 leituras; 1687 arquivos distintos, em 160 commits.** Contados por commit que apagou — veredito aplicado ao grupo, arquivo a arquivo
na hora de devolver:

| Linha | O que foi apagado | Veredito | Evidência | Destino |
|---|---|---|---|---|
| G050 | os 1733 seguem listados abaixo, um grupo por commit de apagamento | **C** (garimpo item a item) | `git cat-file -e origin/main:<arquivo>` falhou | devolver por lote |
| G050 |30ac246 | 184 arquivos apagados em `30ac246` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |bd52c09 | 182 arquivos apagados em `bd52c09` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |31f73ad | 138 arquivos apagados em `31f73ad` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |3ec8442 | 116 arquivos apagados em `3ec8442` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |4118907 | 98 arquivos apagados em `4118907` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |2ffa453 | 91 arquivos apagados em `2ffa453` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |89aacaf | 88 arquivos apagados em `89aacaf` ("chore(ui): remove código morto — arquivos inalcançáveis") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |269a35f | 86 arquivos apagados em `269a35f` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |249fd04 | 50 arquivos apagados em `249fd04` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |fb05a57 | 43 arquivos apagados em `fb05a57` ("refactor: remove 44 orphaned barrel/utility files") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |4e648d8 | 37 arquivos apagados em `4e648d8` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G050 |4dff2a6 | 36 arquivos apagados em `4dff2a6` ("Changes") | C | commit de apagamento em massa, sem ordem do dono | garimpar |
| G10000 | `.claude/CLAUDE.md` | C | `git cat-file -e origin/main:.claude/CLAUDE.md` falhou | garimpar |
| G10001 | `.env` | C | `git cat-file -e origin/main:.env` falhou | garimpar |
| G10002 | `.env.i18n` | C | `git cat-file -e origin/main:.env.i18n` falhou | garimpar |
| G10003 | `.env.staging` | C | `git cat-file -e origin/main:.env.staging` falhou | garimpar |
| G10004 | `.eslintignore` | C | `git cat-file -e origin/main:.eslintignore` falhou | garimpar |
| G10005 | `.eslintrc.advanced.json` | C | `git cat-file -e origin/main:.eslintrc.advanced.json` falhou | garimpar |
| G10006 | `.eslintrc.json` | C | `git cat-file -e origin/main:.eslintrc.json` falhou | garimpar |
| G10007 | `.github/workflows/ci-cd-complete.yml` | C | `git cat-file -e origin/main:.github/workflows/ci-cd-complete.yml` falhou | garimpar |
| G10008 | `.github/workflows/e2e-tests.yml` | C | `git cat-file -e origin/main:.github/workflows/e2e-tests.yml` falhou | garimpar |
| G10009 | `.github/workflows/edge-functions-bundle.yml` | C | `git cat-file -e origin/main:.github/workflows/edge-functions-bundle.yml` falhou | garimpar |
| G10010 | `.github/workflows/edge-functions-input-validation.yml` | C | `git cat-file -e origin/main:.github/workflows/edge-functions-input-validation.yml` falhou | garimpar |
| G10011 | `.github/workflows/edge-functions-request-id.yml` | C | `git cat-file -e origin/main:.github/workflows/edge-functions-request-id.yml` falhou | garimpar |
| G10012 | `.github/workflows/enterprise-quality.yml` | C | `git cat-file -e origin/main:.github/workflows/enterprise-quality.yml` falhou | garimpar |
| G10013 | `.github/workflows/generate-audit-pdf.yml` | C | `git cat-file -e origin/main:.github/workflows/generate-audit-pdf.yml` falhou | garimpar |
| G10014 | `.github/workflows/lint.yml` | C | `git cat-file -e origin/main:.github/workflows/lint.yml` falhou | garimpar |
| G10015 | `.github/workflows/tests.yml` | C | `git cat-file -e origin/main:.github/workflows/tests.yml` falhou | garimpar |
| G10016 | `.lovable/config.json` | C | `git cat-file -e origin/main:.lovable/config.json` falhou | garimpar |
| G10017 | `.lovable/memory/features/winloss-webhook-observability.md` | C | `git cat-file -e origin/main:.lovable/memory/features/winloss-webhook-observability.md` falhou | garimpar |
| G10018 | `.lovable/plan.md` | C | `git cat-file -e origin/main:.lovable/plan.md` falhou | garimpar |
| G10019 | `.storybook/main.ts` | C | `git cat-file -e origin/main:.storybook/main.ts` falhou | garimpar |
| G10020 | `AUDIT_REPORT.md` | C | `git cat-file -e origin/main:AUDIT_REPORT.md` falhou | garimpar |
| G10021 | `CONTRIBUTING-updated.md` | C | `git cat-file -e origin/main:CONTRIBUTING-updated.md` falhou | garimpar |
| G10022 | `README-updated-full.md` | C | `git cat-file -e origin/main:README-updated-full.md` falhou | garimpar |
| G10023 | `README-with-badges.md` | C | `git cat-file -e origin/main:README-with-badges.md` falhou | garimpar |
| G10024 | `README_COMPLETE.md` | C | `git cat-file -e origin/main:README_COMPLETE.md` falhou | garimpar |
| G10025 | `README_LOVABLE.md` | C | `git cat-file -e origin/main:README_LOVABLE.md` falhou | garimpar |
| G10026 | `STRESS_TEST_REPORT.md` | C | `git cat-file -e origin/main:STRESS_TEST_REPORT.md` falhou | garimpar |
| G10027 | `alerts.config.ts` | C | `git cat-file -e origin/main:alerts.config.ts` falhou | garimpar |
| G10028 | `analytics.config.ts` | C | `git cat-file -e origin/main:analytics.config.ts` falhou | garimpar |
| G10029 | `bun.lockb` | C | `git cat-file -e origin/main:bun.lockb` falhou | garimpar |
| G10030 | `bundle-stats/stats.html` | C | `git cat-file -e origin/main:bundle-stats/stats.html` falhou | garimpar |
| G10031 | `bundle-stats/stats.json` | C | `git cat-file -e origin/main:bundle-stats/stats.json` falhou | garimpar |
| G10032 | `check_tags.cjs` | C | `git cat-file -e origin/main:check_tags.cjs` falhou | garimpar |
| G10033 | `check_tags.js` | C | `git cat-file -e origin/main:check_tags.js` falhou | garimpar |
| G10034 | `cleanup_cors.ts` | C | `git cat-file -e origin/main:cleanup_cors.ts` falhou | garimpar |
| G10035 | `deployed.txt` | C | `git cat-file -e origin/main:deployed.txt` falhou | garimpar |
| G10036 | `docker-compose.yml` | C | `git cat-file -e origin/main:docker-compose.yml` falhou | garimpar |
| G10037 | `docs/ANALISE_EXAUSTIVA_E_PLANO_IMPLEMENTACAO.md` | C | `git cat-file -e origin/main:docs/ANALISE_EXAUSTIVA_E_PLANO_IMPLEMENTACAO.md` falhou | garimpar |
| G10038 | `docs/API-DOCS-short.md` | C | `git cat-file -e origin/main:docs/API-DOCS-short.md` falhou | garimpar |
| G10039 | `docs/API-DOCUMENTATION-updated.md` | C | `git cat-file -e origin/main:docs/API-DOCUMENTATION-updated.md` falhou | garimpar |
| G10040 | `docs/ARCHITECTURE-updated.md` | C | `git cat-file -e origin/main:docs/ARCHITECTURE-updated.md` falhou | garimpar |
| G10041 | `docs/DATABASE_SOFT_DELETE.md` | C | `git cat-file -e origin/main:docs/DATABASE_SOFT_DELETE.md` falhou | garimpar |
| G10042 | `docs/EXECUCAO_COMPLETA_69_MELHORIAS.md` | C | `git cat-file -e origin/main:docs/EXECUCAO_COMPLETA_69_MELHORIAS.md` falhou | garimpar |
| G10043 | `docs/HOVER_UTILITIES.md` | C | `git cat-file -e origin/main:docs/HOVER_UTILITIES.md` falhou | garimpar |
| G10044 | `docs/INDICE_ARQUIVOS.md` | C | `git cat-file -e origin/main:docs/INDICE_ARQUIVOS.md` falhou | garimpar |
| G10045 | `docs/INVENTARIO_COMPLETO_REPOSITORIO.md` | C | `git cat-file -e origin/main:docs/INVENTARIO_COMPLETO_REPOSITORIO.md` falhou | garimpar |
| G10046 | `docs/INVENTARIO_COMPLETO_SISTEMA.md` | C | `git cat-file -e origin/main:docs/INVENTARIO_COMPLETO_SISTEMA.md` falhou | garimpar |
| G10047 | `docs/INVENTARIO_EXAUSTIVO_2025.md` | C | `git cat-file -e origin/main:docs/INVENTARIO_EXAUSTIVO_2025.md` falhou | garimpar |
| G10048 | `docs/MAPEAMENTO_FUNCIONALIDADES_POR_PERFIL.md` | C | `git cat-file -e origin/main:docs/MAPEAMENTO_FUNCIONALIDADES_POR_PERFIL.md` falhou | garimpar |
| G10049 | `docs/MELHORIAS_PENDENTES.md` | C | `git cat-file -e origin/main:docs/MELHORIAS_PENDENTES.md` falhou | garimpar |
| G10050 | `docs/MIGRATION_GUIDE.md` | C | `git cat-file -e origin/main:docs/MIGRATION_GUIDE.md` falhou | garimpar |
| G10051 | `docs/MODULO_SEGURANCA_STATUS.md` | C | `git cat-file -e origin/main:docs/MODULO_SEGURANCA_STATUS.md` falhou | garimpar |
| G10052 | `docs/MONITORING.md` | C | `git cat-file -e origin/main:docs/MONITORING.md` falhou | garimpar |
| G10053 | `docs/PLANO_IMPLEMENTACAO_COMPLETO.md` | C | `git cat-file -e origin/main:docs/PLANO_IMPLEMENTACAO_COMPLETO.md` falhou | garimpar |
| G10054 | `docs/PLANO_IMPLEMENTACAO_DETALHADO.md` | C | `git cat-file -e origin/main:docs/PLANO_IMPLEMENTACAO_DETALHADO.md` falhou | garimpar |
| G10055 | `docs/PLANO_MELHORIAS_PRODUCT_DESIGN.md` | C | `git cat-file -e origin/main:docs/PLANO_MELHORIAS_PRODUCT_DESIGN.md` falhou | garimpar |
| G10056 | `docs/PROJECT_INVENTORY.md` | C | `git cat-file -e origin/main:docs/PROJECT_INVENTORY.md` falhou | garimpar |
| G10057 | `docs/README_FINAL.md` | C | `git cat-file -e origin/main:docs/README_FINAL.md` falhou | garimpar |
| G10058 | `docs/RELATORIO_ERROS_BUGS_ANOMALIAS.md` | C | `git cat-file -e origin/main:docs/RELATORIO_ERROS_BUGS_ANOMALIAS.md` falhou | garimpar |
| G10059 | `docs/RELATORIO_PRODUCT_DESIGN_STRATEGY.md` | C | `git cat-file -e origin/main:docs/RELATORIO_PRODUCT_DESIGN_STRATEGY.md` falhou | garimpar |
| G10060 | `docs/STORYBOOK.md` | C | `git cat-file -e origin/main:docs/STORYBOOK.md` falhou | garimpar |
| G10061 | `docs/SUMMARY.md` | C | `git cat-file -e origin/main:docs/SUMMARY.md` falhou | garimpar |
| G10062 | `docs/TESTING.md` | C | `git cat-file -e origin/main:docs/TESTING.md` falhou | garimpar |
| G10063 | `docs/TROUBLESHOOTING.md` | C | `git cat-file -e origin/main:docs/TROUBLESHOOTING.md` falhou | garimpar |
| G10064 | `docs/decisions/ADR-010-webauthn-simplewebauthn.md` | C | `git cat-file -e origin/main:docs/decisions/ADR-010-webauthn-simplewebauthn.md` falhou | garimpar |
| G10065 | `docs/ops/DEPLOYMENT.md` | C | `git cat-file -e origin/main:docs/ops/DEPLOYMENT.md` falhou | garimpar |
| G10066 | `docs/ops/MONITORING.md` | C | `git cat-file -e origin/main:docs/ops/MONITORING.md` falhou | garimpar |
| G10067 | `docs/ops/SECURITY.md` | C | `git cat-file -e origin/main:docs/ops/SECURITY.md` falhou | garimpar |
| G10068 | `docs/reports/TEST_QUALITY_REPORT.md` | C | `git cat-file -e origin/main:docs/reports/TEST_QUALITY_REPORT.md` falhou | garimpar |
| G10069 | `e2e/.auth/.gitkeep` | C | `git cat-file -e origin/main:e2e/.auth/.gitkeep` falhou | garimpar |
| G10070 | `e2e/README.md` | C | `git cat-file -e origin/main:e2e/README.md` falhou | garimpar |
| G10071 | `e2e/app.spec.ts` | C | `git cat-file -e origin/main:e2e/app.spec.ts` falhou | garimpar |
| G10072 | `e2e/auth.setup.ts` | C | `git cat-file -e origin/main:e2e/auth.setup.ts` falhou | garimpar |
| G10073 | `e2e/auth.spec.ts` | C | `git cat-file -e origin/main:e2e/auth.spec.ts` falhou | garimpar |
| G10074 | `e2e/cadences.spec.ts` | C | `git cat-file -e origin/main:e2e/cadences.spec.ts` falhou | garimpar |
| G10075 | `e2e/closer-journey.spec.ts` | C | `git cat-file -e origin/main:e2e/closer-journey.spec.ts` falhou | garimpar |
| G10076 | `e2e/e2e-remaining-tests.spec.ts` | C | `git cat-file -e origin/main:e2e/e2e-remaining-tests.spec.ts` falhou | garimpar |
| G10077 | `e2e/gamification.spec.ts` | C | `git cat-file -e origin/main:e2e/gamification.spec.ts` falhou | garimpar |
| G10078 | `e2e/playbooks.spec.ts` | C | `git cat-file -e origin/main:e2e/playbooks.spec.ts` falhou | garimpar |
| G10079 | `e2e/reports-analytics.spec.ts` | C | `git cat-file -e origin/main:e2e/reports-analytics.spec.ts` falhou | garimpar |
| G10080 | `e2e/rls-policies.spec.ts` | C | `git cat-file -e origin/main:e2e/rls-policies.spec.ts` falhou | garimpar |
| G10081 | `e2e/sales-flow.spec.ts` | C | `git cat-file -e origin/main:e2e/sales-flow.spec.ts` falhou | garimpar |
| G10082 | `e2e/sdr-journey.spec.ts` | C | `git cat-file -e origin/main:e2e/sdr-journey.spec.ts` falhou | garimpar |
| G10083 | `e2e/team-management.spec.ts` | C | `git cat-file -e origin/main:e2e/team-management.spec.ts` falhou | garimpar |
| G10084 | `feature-flags.json` | C | `git cat-file -e origin/main:feature-flags.json` falhou | garimpar |
| G10085 | `fix-imports-v2.js` | C | `git cat-file -e origin/main:fix-imports-v2.js` falhou | garimpar |
| G10086 | `fix-imports.js` | C | `git cat-file -e origin/main:fix-imports.js` falhou | garimpar |
| G10087 | `fix_dashboard.cjs` | C | `git cat-file -e origin/main:fix_dashboard.cjs` falhou | garimpar |
| G10088 | `fix_dashboard.py` | C | `git cat-file -e origin/main:fix_dashboard.py` falhou | garimpar |
| G10089 | `fix_dashboard_v2.py` | C | `git cat-file -e origin/main:fix_dashboard_v2.py` falhou | garimpar |
| G10090 | `fix_dashboard_v3.py` | C | `git cat-file -e origin/main:fix_dashboard_v3.py` falhou | garimpar |
| G10091 | `improvements-180/README.md` | C | `git cat-file -e origin/main:improvements-180/README.md` falhou | garimpar |
| G10092 | `improvements-180/STATS.md` | C | `git cat-file -e origin/main:improvements-180/STATS.md` falhou | garimpar |
| G10093 | `improvements-180/components/048-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/048-AnalyticsComponent.tsx` falhou | garimpar |
| G10094 | `improvements-180/components/049-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/049-AnalyticsComponent.tsx` falhou | garimpar |
| G10095 | `improvements-180/components/050-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/050-AnalyticsComponent.tsx` falhou | garimpar |
| G10096 | `improvements-180/components/051-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/051-AnalyticsComponent.tsx` falhou | garimpar |
| G10097 | `improvements-180/components/052-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/052-AnalyticsComponent.tsx` falhou | garimpar |
| G10098 | `improvements-180/components/053-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/053-AnalyticsComponent.tsx` falhou | garimpar |
| G10099 | `improvements-180/components/054-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/054-AnalyticsComponent.tsx` falhou | garimpar |
| G10100 | `improvements-180/components/055-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/055-AnalyticsComponent.tsx` falhou | garimpar |
| G10101 | `improvements-180/components/056-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/056-AnalyticsComponent.tsx` falhou | garimpar |
| G10102 | `improvements-180/components/057-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/057-AnalyticsComponent.tsx` falhou | garimpar |
| G10103 | `improvements-180/components/058-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/058-AnalyticsComponent.tsx` falhou | garimpar |
| G10104 | `improvements-180/components/059-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/059-AnalyticsComponent.tsx` falhou | garimpar |
| G10105 | `improvements-180/components/060-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/060-AnalyticsComponent.tsx` falhou | garimpar |
| G10106 | `improvements-180/components/061-AnalyticsComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/061-AnalyticsComponent.tsx` falhou | garimpar |
| G10107 | `improvements-180/components/062-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/062-GamificationComponent.tsx` falhou | garimpar |
| G10108 | `improvements-180/components/063-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/063-GamificationComponent.tsx` falhou | garimpar |
| G10109 | `improvements-180/components/064-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/064-GamificationComponent.tsx` falhou | garimpar |
| G10110 | `improvements-180/components/065-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/065-GamificationComponent.tsx` falhou | garimpar |
| G10111 | `improvements-180/components/066-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/066-GamificationComponent.tsx` falhou | garimpar |
| G10112 | `improvements-180/components/067-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/067-GamificationComponent.tsx` falhou | garimpar |
| G10113 | `improvements-180/components/068-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/068-GamificationComponent.tsx` falhou | garimpar |
| G10114 | `improvements-180/components/069-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/069-GamificationComponent.tsx` falhou | garimpar |
| G10115 | `improvements-180/components/070-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/070-GamificationComponent.tsx` falhou | garimpar |
| G10116 | `improvements-180/components/071-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/071-GamificationComponent.tsx` falhou | garimpar |
| G10117 | `improvements-180/components/072-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/072-GamificationComponent.tsx` falhou | garimpar |
| G10118 | `improvements-180/components/073-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/073-GamificationComponent.tsx` falhou | garimpar |
| G10119 | `improvements-180/components/074-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/074-GamificationComponent.tsx` falhou | garimpar |
| G10120 | `improvements-180/components/075-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/075-GamificationComponent.tsx` falhou | garimpar |
| G10121 | `improvements-180/components/076-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/076-GamificationComponent.tsx` falhou | garimpar |
| G10122 | `improvements-180/components/077-GamificationComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/077-GamificationComponent.tsx` falhou | garimpar |
| G10123 | `improvements-180/components/078-DashboardComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/078-DashboardComponent.tsx` falhou | garimpar |
| G10124 | `improvements-180/components/079-DashboardComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/079-DashboardComponent.tsx` falhou | garimpar |
| G10125 | `improvements-180/components/080-DashboardComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/080-DashboardComponent.tsx` falhou | garimpar |
| G10126 | `improvements-180/components/081-DashboardComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/081-DashboardComponent.tsx` falhou | garimpar |
| G10127 | `improvements-180/components/082-DashboardComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/082-DashboardComponent.tsx` falhou | garimpar |
| G10128 | `improvements-180/components/083-DashboardComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/083-DashboardComponent.tsx` falhou | garimpar |
| G10129 | `improvements-180/components/084-DashboardComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/084-DashboardComponent.tsx` falhou | garimpar |
| G10130 | `improvements-180/components/085-DashboardComponent.tsx` | C | `git cat-file -e origin/main:improvements-180/components/085-DashboardComponent.tsx` falhou | garimpar |
| G10131 | `improvements-180/components/086-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/086-Component.tsx` falhou | garimpar |
| G10132 | `improvements-180/components/087-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/087-Component.tsx` falhou | garimpar |
| G10133 | `improvements-180/components/088-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/088-Component.tsx` falhou | garimpar |
| G10134 | `improvements-180/components/089-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/089-Component.tsx` falhou | garimpar |
| G10135 | `improvements-180/components/090-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/090-Component.tsx` falhou | garimpar |
| G10136 | `improvements-180/components/091-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/091-Component.tsx` falhou | garimpar |
| G10137 | `improvements-180/components/092-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/092-Component.tsx` falhou | garimpar |
| G10138 | `improvements-180/components/093-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/093-Component.tsx` falhou | garimpar |
| G10139 | `improvements-180/components/094-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/094-Component.tsx` falhou | garimpar |
| G10140 | `improvements-180/components/095-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/095-Component.tsx` falhou | garimpar |
| G10141 | `improvements-180/components/096-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/096-Component.tsx` falhou | garimpar |
| G10142 | `improvements-180/components/097-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/097-Component.tsx` falhou | garimpar |
| G10143 | `improvements-180/components/098-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/098-Component.tsx` falhou | garimpar |
| G10144 | `improvements-180/components/099-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/099-Component.tsx` falhou | garimpar |
| G10145 | `improvements-180/components/100-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/100-Component.tsx` falhou | garimpar |
| G10146 | `improvements-180/components/101-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/101-Component.tsx` falhou | garimpar |
| G10147 | `improvements-180/components/102-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/102-Component.tsx` falhou | garimpar |
| G10148 | `improvements-180/components/103-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/103-Component.tsx` falhou | garimpar |
| G10149 | `improvements-180/components/104-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/104-Component.tsx` falhou | garimpar |
| G10150 | `improvements-180/components/105-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/105-Component.tsx` falhou | garimpar |
| G10151 | `improvements-180/components/106-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/106-Component.tsx` falhou | garimpar |
| G10152 | `improvements-180/components/107-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/107-Component.tsx` falhou | garimpar |
| G10153 | `improvements-180/components/108-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/108-Component.tsx` falhou | garimpar |
| G10154 | `improvements-180/components/109-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/109-Component.tsx` falhou | garimpar |
| G10155 | `improvements-180/components/110-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/110-Component.tsx` falhou | garimpar |
| G10156 | `improvements-180/components/shared/206-EmptyStateProducts.tsx` | C | `git cat-file -e origin/main:improvements-180/components/shared/206-EmptyStateProducts.tsx` falhou | garimpar |
| G10157 | `improvements-180/components/shared/207-EmptyStateTasks.tsx` | C | `git cat-file -e origin/main:improvements-180/components/shared/207-EmptyStateTasks.tsx` falhou | garimpar |
| G10158 | `improvements-180/components/shared/208-EmptyStateNotifications.tsx` | C | `git cat-file -e origin/main:improvements-180/components/shared/208-EmptyStateNotifications.tsx` falhou | garimpar |
| G10159 | `improvements-180/components/shared/209-EmptyStateTeams.tsx` | C | `git cat-file -e origin/main:improvements-180/components/shared/209-EmptyStateTeams.tsx` falhou | garimpar |
| G10160 | `improvements-180/components/{086..110}-Component.tsx` | C | `git cat-file -e origin/main:improvements-180/components/{086..110}-Component.tsx` falhou | garimpar |
| G10161 | `improvements-180/hooks/030-useActivities-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/030-useActivities-refactored.ts` falhou | garimpar |
| G10162 | `improvements-180/hooks/031-useClients-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/031-useClients-refactored.ts` falhou | garimpar |
| G10163 | `improvements-180/hooks/032-useCadences-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/032-useCadences-refactored.ts` falhou | garimpar |
| G10164 | `improvements-180/hooks/033-useCelebration-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/033-useCelebration-refactored.ts` falhou | garimpar |
| G10165 | `improvements-180/hooks/034-useConversionAnalysis-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/034-useConversionAnalysis-refactored.ts` falhou | garimpar |
| G10166 | `improvements-180/hooks/035-useDailyCallGoals-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/035-useDailyCallGoals-refactored.ts` falhou | garimpar |
| G10167 | `improvements-180/hooks/036-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/036-hook-refactored.ts` falhou | garimpar |
| G10168 | `improvements-180/hooks/037-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/037-hook-refactored.ts` falhou | garimpar |
| G10169 | `improvements-180/hooks/038-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/038-hook-refactored.ts` falhou | garimpar |
| G10170 | `improvements-180/hooks/039-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/039-hook-refactored.ts` falhou | garimpar |
| G10171 | `improvements-180/hooks/040-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/040-hook-refactored.ts` falhou | garimpar |
| G10172 | `improvements-180/hooks/041-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/041-hook-refactored.ts` falhou | garimpar |
| G10173 | `improvements-180/hooks/042-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/042-hook-refactored.ts` falhou | garimpar |
| G10174 | `improvements-180/hooks/043-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/043-hook-refactored.ts` falhou | garimpar |
| G10175 | `improvements-180/hooks/044-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/044-hook-refactored.ts` falhou | garimpar |
| G10176 | `improvements-180/hooks/045-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/045-hook-refactored.ts` falhou | garimpar |
| G10177 | `improvements-180/hooks/046-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/046-hook-refactored.ts` falhou | garimpar |
| G10178 | `improvements-180/hooks/047-hook-refactored.ts` | C | `git cat-file -e origin/main:improvements-180/hooks/047-hook-refactored.ts` falhou | garimpar |
| G10179 | `improvements-180/install.sh` | C | `git cat-file -e origin/main:improvements-180/install.sh` falhou | garimpar |
| G10180 | `improvements-180/tests/111-bitrix24.integration.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/111-bitrix24.integration.test.ts` falhou | garimpar |
| G10181 | `improvements-180/tests/112-integration.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/112-integration.test.ts` falhou | garimpar |
| G10182 | `improvements-180/tests/113-integration.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/113-integration.test.ts` falhou | garimpar |
| G10183 | `improvements-180/tests/114-integration.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/114-integration.test.ts` falhou | garimpar |
| G10184 | `improvements-180/tests/115-integration.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/115-integration.test.ts` falhou | garimpar |
| G10185 | `improvements-180/tests/116-integration.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/116-integration.test.ts` falhou | garimpar |
| G10186 | `improvements-180/tests/117-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/117-hook.test.ts` falhou | garimpar |
| G10187 | `improvements-180/tests/118-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/118-hook.test.ts` falhou | garimpar |
| G10188 | `improvements-180/tests/119-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/119-hook.test.ts` falhou | garimpar |
| G10189 | `improvements-180/tests/120-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/120-hook.test.ts` falhou | garimpar |
| G10190 | `improvements-180/tests/121-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/121-hook.test.ts` falhou | garimpar |
| G10191 | `improvements-180/tests/122-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/122-hook.test.ts` falhou | garimpar |
| G10192 | `improvements-180/tests/123-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/123-hook.test.ts` falhou | garimpar |
| G10193 | `improvements-180/tests/124-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/124-hook.test.ts` falhou | garimpar |
| G10194 | `improvements-180/tests/125-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/125-hook.test.ts` falhou | garimpar |
| G10195 | `improvements-180/tests/126-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/126-hook.test.ts` falhou | garimpar |
| G10196 | `improvements-180/tests/127-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/127-hook.test.ts` falhou | garimpar |
| G10197 | `improvements-180/tests/128-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/128-hook.test.ts` falhou | garimpar |
| G10198 | `improvements-180/tests/129-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/129-hook.test.ts` falhou | garimpar |
| G10199 | `improvements-180/tests/130-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/130-hook.test.ts` falhou | garimpar |
| G10200 | `improvements-180/tests/131-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/131-hook.test.ts` falhou | garimpar |
| G10201 | `improvements-180/tests/132-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/132-hook.test.ts` falhou | garimpar |
| G10202 | `improvements-180/tests/133-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/133-hook.test.ts` falhou | garimpar |
| G10203 | `improvements-180/tests/134-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/134-hook.test.ts` falhou | garimpar |
| G10204 | `improvements-180/tests/135-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/135-hook.test.ts` falhou | garimpar |
| G10205 | `improvements-180/tests/136-hook.test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/136-hook.test.ts` falhou | garimpar |
| G10206 | `improvements-180/tests/137-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/137-test.ts` falhou | garimpar |
| G10207 | `improvements-180/tests/138-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/138-test.ts` falhou | garimpar |
| G10208 | `improvements-180/tests/139-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/139-test.ts` falhou | garimpar |
| G10209 | `improvements-180/tests/140-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/140-test.ts` falhou | garimpar |
| G10210 | `improvements-180/tests/141-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/141-test.ts` falhou | garimpar |
| G10211 | `improvements-180/tests/142-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/142-test.ts` falhou | garimpar |
| G10212 | `improvements-180/tests/143-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/143-test.ts` falhou | garimpar |
| G10213 | `improvements-180/tests/144-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/144-test.ts` falhou | garimpar |
| G10214 | `improvements-180/tests/145-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/145-test.ts` falhou | garimpar |
| G10215 | `improvements-180/tests/146-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/146-test.ts` falhou | garimpar |
| G10216 | `improvements-180/tests/147-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/147-test.ts` falhou | garimpar |
| G10217 | `improvements-180/tests/148-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/148-test.ts` falhou | garimpar |
| G10218 | `improvements-180/tests/149-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/149-test.ts` falhou | garimpar |
| G10219 | `improvements-180/tests/150-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/150-test.ts` falhou | garimpar |
| G10220 | `improvements-180/tests/151-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/151-test.ts` falhou | garimpar |
| G10221 | `improvements-180/tests/152-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/152-test.ts` falhou | garimpar |
| G10222 | `improvements-180/tests/153-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/153-test.ts` falhou | garimpar |
| G10223 | `improvements-180/tests/154-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/154-test.ts` falhou | garimpar |
| G10224 | `improvements-180/tests/155-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/155-test.ts` falhou | garimpar |
| G10225 | `improvements-180/tests/156-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/156-test.ts` falhou | garimpar |
| G10226 | `improvements-180/tests/157-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/157-test.ts` falhou | garimpar |
| G10227 | `improvements-180/tests/158-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/158-test.ts` falhou | garimpar |
| G10228 | `improvements-180/tests/159-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/159-test.ts` falhou | garimpar |
| G10229 | `improvements-180/tests/160-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/160-test.ts` falhou | garimpar |
| G10230 | `improvements-180/tests/161-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/161-test.ts` falhou | garimpar |
| G10231 | `improvements-180/tests/162-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/162-test.ts` falhou | garimpar |
| G10232 | `improvements-180/tests/163-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/163-test.ts` falhou | garimpar |
| G10233 | `improvements-180/tests/164-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/164-test.ts` falhou | garimpar |
| G10234 | `improvements-180/tests/165-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/165-test.ts` falhou | garimpar |
| G10235 | `improvements-180/tests/166-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/166-test.ts` falhou | garimpar |
| G10236 | `improvements-180/tests/167-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/167-test.ts` falhou | garimpar |
| G10237 | `improvements-180/tests/168-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/168-test.ts` falhou | garimpar |
| G10238 | `improvements-180/tests/169-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/169-test.ts` falhou | garimpar |
| G10239 | `improvements-180/tests/170-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/170-test.ts` falhou | garimpar |
| G10240 | `improvements-180/tests/171-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/171-test.ts` falhou | garimpar |
| G10241 | `improvements-180/tests/172-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/172-test.ts` falhou | garimpar |
| G10242 | `improvements-180/tests/173-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/173-test.ts` falhou | garimpar |
| G10243 | `improvements-180/tests/174-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/174-test.ts` falhou | garimpar |
| G10244 | `improvements-180/tests/175-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/175-test.ts` falhou | garimpar |
| G10245 | `improvements-180/tests/176-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/176-test.ts` falhou | garimpar |
| G10246 | `improvements-180/tests/177-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/177-test.ts` falhou | garimpar |
| G10247 | `improvements-180/tests/178-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/178-test.ts` falhou | garimpar |
| G10248 | `improvements-180/tests/179-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/179-test.ts` falhou | garimpar |
| G10249 | `improvements-180/tests/180-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/180-test.ts` falhou | garimpar |
| G10250 | `improvements-180/tests/181-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/181-test.ts` falhou | garimpar |
| G10251 | `improvements-180/tests/182-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/182-test.ts` falhou | garimpar |
| G10252 | `improvements-180/tests/183-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/183-test.ts` falhou | garimpar |
| G10253 | `improvements-180/tests/184-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/184-test.ts` falhou | garimpar |
| G10254 | `improvements-180/tests/185-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/185-test.ts` falhou | garimpar |
| G10255 | `improvements-180/tests/186-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/186-test.ts` falhou | garimpar |
| G10256 | `improvements-180/tests/187-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/187-test.ts` falhou | garimpar |
| G10257 | `improvements-180/tests/188-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/188-test.ts` falhou | garimpar |
| G10258 | `improvements-180/tests/189-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/189-test.ts` falhou | garimpar |
| G10259 | `improvements-180/tests/190-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/190-test.ts` falhou | garimpar |
| G10260 | `improvements-180/tests/191-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/191-test.ts` falhou | garimpar |
| G10261 | `improvements-180/tests/192-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/192-test.ts` falhou | garimpar |
| G10262 | `improvements-180/tests/193-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/193-test.ts` falhou | garimpar |
| G10263 | `improvements-180/tests/194-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/194-test.ts` falhou | garimpar |
| G10264 | `improvements-180/tests/195-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/195-test.ts` falhou | garimpar |
| G10265 | `improvements-180/tests/196-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/196-test.ts` falhou | garimpar |
| G10266 | `improvements-180/tests/197-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/197-test.ts` falhou | garimpar |
| G10267 | `improvements-180/tests/198-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/198-test.ts` falhou | garimpar |
| G10268 | `improvements-180/tests/199-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/199-test.ts` falhou | garimpar |
| G10269 | `improvements-180/tests/200-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/200-test.ts` falhou | garimpar |
| G10270 | `improvements-180/tests/201-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/201-test.ts` falhou | garimpar |
| G10271 | `improvements-180/tests/202-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/202-test.ts` falhou | garimpar |
| G10272 | `improvements-180/tests/203-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/203-test.ts` falhou | garimpar |
| G10273 | `improvements-180/tests/204-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/204-test.ts` falhou | garimpar |
| G10274 | `improvements-180/tests/205-test.ts` | C | `git cat-file -e origin/main:improvements-180/tests/205-test.ts` falhou | garimpar |
| G10275 | `improvements-180/tsconfig.strict.json` | C | `git cat-file -e origin/main:improvements-180/tsconfig.strict.json` falhou | garimpar |
| G10276 | `improvements-180/types/index.ts` | C | `git cat-file -e origin/main:improvements-180/types/index.ts` falhou | garimpar |
| G10277 | `improvements-180/utils/supabase.ts` | C | `git cat-file -e origin/main:improvements-180/utils/supabase.ts` falhou | garimpar |
| G10278 | `improvements/components/analytics/ABCAnalysis.tsx` | C | `git cat-file -e origin/main:improvements/components/analytics/ABCAnalysis.tsx` falhou | garimpar |
| G10279 | `improvements/components/analytics/SalesForecastChart.tsx` | C | `git cat-file -e origin/main:improvements/components/analytics/SalesForecastChart.tsx` falhou | garimpar |
| G10280 | `improvements/components/performance/VirtualScrolling.tsx` | C | `git cat-file -e origin/main:improvements/components/performance/VirtualScrolling.tsx` falhou | garimpar |
| G10281 | `improvements/components/shared/EmptyStateActivities.tsx` | C | `git cat-file -e origin/main:improvements/components/shared/EmptyStateActivities.tsx` falhou | garimpar |
| G10282 | `improvements/components/shared/EmptyStateClients.tsx` | C | `git cat-file -e origin/main:improvements/components/shared/EmptyStateClients.tsx` falhou | garimpar |
| G10283 | `improvements/components/shared/EmptyStatePipeline.tsx` | C | `git cat-file -e origin/main:improvements/components/shared/EmptyStatePipeline.tsx` falhou | garimpar |
| G10284 | `improvements/database/94-soft-delete-integration.md` | C | `git cat-file -e origin/main:improvements/database/94-soft-delete-integration.md` falhou | garimpar |
| G10285 | `improvements/database/94-soft-delete-integration.tsx` | C | `git cat-file -e origin/main:improvements/database/94-soft-delete-integration.tsx` falhou | garimpar |
| G10286 | `improvements/database/95-96-indexes.sql` | C | `git cat-file -e origin/main:improvements/database/95-96-indexes.sql` falhou | garimpar |
| G10287 | `improvements/database/95-96-performance-indexes.sql` | C | `git cat-file -e origin/main:improvements/database/95-96-performance-indexes.sql` falhou | garimpar |
| G10288 | `improvements/database/97-98-materialized-views.sql` | C | `git cat-file -e origin/main:improvements/database/97-98-materialized-views.sql` falhou | garimpar |
| G10289 | `improvements/database/99-101-stored-procedures.sql` | C | `git cat-file -e origin/main:improvements/database/99-101-stored-procedures.sql` falhou | garimpar |
| G10290 | `improvements/devops/102-tests-workflow.yml` | C | `git cat-file -e origin/main:improvements/devops/102-tests-workflow.yml` falhou | garimpar |
| G10291 | `improvements/devops/103-lint-workflow.yml` | C | `git cat-file -e origin/main:improvements/devops/103-lint-workflow.yml` falhou | garimpar |
| G10292 | `improvements/devops/104-105-staging-env.sh` | C | `git cat-file -e origin/main:improvements/devops/104-105-staging-env.sh` falhou | garimpar |
| G10293 | `improvements/devops/104-env-staging` | C | `git cat-file -e origin/main:improvements/devops/104-env-staging` falhou | garimpar |
| G10294 | `improvements/devops/105-supabase-staging.toml` | C | `git cat-file -e origin/main:improvements/devops/105-supabase-staging.toml` falhou | garimpar |
| G10295 | `improvements/devops/106-deploy-staging.sh` | C | `git cat-file -e origin/main:improvements/devops/106-deploy-staging.sh` falhou | garimpar |
| G10296 | `improvements/devops/107-deploy-production.sh` | C | `git cat-file -e origin/main:improvements/devops/107-deploy-production.sh` falhou | garimpar |
| G10297 | `improvements/devops/108-rollback.sh` | C | `git cat-file -e origin/main:improvements/devops/108-rollback.sh` falhou | garimpar |
| G10298 | `improvements/devops/109-111-monitoring-setup.md` | C | `git cat-file -e origin/main:improvements/devops/109-111-monitoring-setup.md` falhou | garimpar |
| G10299 | `improvements/devops/109-sentry-config.ts` | C | `git cat-file -e origin/main:improvements/devops/109-sentry-config.ts` falhou | garimpar |
| G10300 | `improvements/devops/110-analytics-config.ts` | C | `git cat-file -e origin/main:improvements/devops/110-analytics-config.ts` falhou | garimpar |
| G10301 | `improvements/devops/111-alerts-config.ts` | C | `git cat-file -e origin/main:improvements/devops/111-alerts-config.ts` falhou | garimpar |
| G10302 | `improvements/docs/112-README-badges.md` | C | `git cat-file -e origin/main:improvements/docs/112-README-badges.md` falhou | garimpar |
| G10303 | `improvements/docs/112-README-updated.md` | C | `git cat-file -e origin/main:improvements/docs/112-README-updated.md` falhou | garimpar |
| G10304 | `improvements/docs/113-CONTRIBUTING.md` | C | `git cat-file -e origin/main:improvements/docs/113-CONTRIBUTING.md` falhou | garimpar |
| G10305 | `improvements/docs/114-ARCHITECTURE.md` | C | `git cat-file -e origin/main:improvements/docs/114-ARCHITECTURE.md` falhou | garimpar |
| G10306 | `improvements/docs/115-116-API-DOCUMENTATION.md` | C | `git cat-file -e origin/main:improvements/docs/115-116-API-DOCUMENTATION.md` falhou | garimpar |
| G10307 | `improvements/docs/115-API-DOCS.md` | C | `git cat-file -e origin/main:improvements/docs/115-API-DOCS.md` falhou | garimpar |
| G10308 | `improvements/docs/117-119-STORYBOOK-SETUP.md` | C | `git cat-file -e origin/main:improvements/docs/117-119-STORYBOOK-SETUP.md` falhou | garimpar |
| G10309 | `improvements/docs/117-storybook-install.sh` | C | `git cat-file -e origin/main:improvements/docs/117-storybook-install.sh` falhou | garimpar |
| G10310 | `improvements/docs/INSTALL_REAL.sh` | C | `git cat-file -e origin/main:improvements/docs/INSTALL_REAL.sh` falhou | garimpar |
| G10311 | `improvements/docs/README_REAL.md` | C | `git cat-file -e origin/main:improvements/docs/README_REAL.md` falhou | garimpar |
| G10312 | `improvements/docs/SUMARIO_FINAL_REAL.md` | C | `git cat-file -e origin/main:improvements/docs/SUMARIO_FINAL_REAL.md` falhou | garimpar |
| G10313 | `improvements/e2e/29-sdr-journey.spec.ts` | C | `git cat-file -e origin/main:improvements/e2e/29-sdr-journey.spec.ts` falhou | garimpar |
| G10314 | `improvements/e2e/30-closer-journey.spec.ts` | C | `git cat-file -e origin/main:improvements/e2e/30-closer-journey.spec.ts` falhou | garimpar |
| G10315 | `improvements/e2e/31-gamification-flow.spec.ts` | C | `git cat-file -e origin/main:improvements/e2e/31-gamification-flow.spec.ts` falhou | garimpar |
| G10316 | `improvements/e2e/32-cadences.spec.ts` | C | `git cat-file -e origin/main:improvements/e2e/32-cadences.spec.ts` falhou | garimpar |
| G10317 | `improvements/e2e/33-reports-analytics.spec.ts` | C | `git cat-file -e origin/main:improvements/e2e/33-reports-analytics.spec.ts` falhou | garimpar |
| G10318 | `improvements/e2e/34-team-management.spec.ts` | C | `git cat-file -e origin/main:improvements/e2e/34-team-management.spec.ts` falhou | garimpar |
| G10319 | `improvements/e2e/35-playbooks.spec.ts` | C | `git cat-file -e origin/main:improvements/e2e/35-playbooks.spec.ts` falhou | garimpar |
| G10320 | `improvements/features/120-offline-support.ts` | C | `git cat-file -e origin/main:improvements/features/120-offline-support.ts` falhou | garimpar |
| G10321 | `improvements/features/121-i18n-setup.ts` | C | `git cat-file -e origin/main:improvements/features/121-i18n-setup.ts` falhou | garimpar |
| G10322 | `improvements/features/121-i18n.ts` | C | `git cat-file -e origin/main:improvements/features/121-i18n.ts` falhou | garimpar |
| G10323 | `improvements/features/122-123-feature-flags.ts` | C | `git cat-file -e origin/main:improvements/features/122-123-feature-flags.ts` falhou | garimpar |
| G10324 | `improvements/features/122-feature-flags.ts` | C | `git cat-file -e origin/main:improvements/features/122-feature-flags.ts` falhou | garimpar |
| G10325 | `improvements/features/123-ab-testing.ts` | C | `git cat-file -e origin/main:improvements/features/123-ab-testing.ts` falhou | garimpar |
| G10326 | `improvements/features/124-pdf-generator.ts` | C | `git cat-file -e origin/main:improvements/features/124-pdf-generator.ts` falhou | garimpar |
| G10327 | `improvements/features/125-webhooks-migration.sql` | C | `git cat-file -e origin/main:improvements/features/125-webhooks-migration.sql` falhou | garimpar |
| G10328 | `improvements/features/125-webhooks-system.sql` | C | `git cat-file -e origin/main:improvements/features/125-webhooks-system.sql` falhou | garimpar |
| G10329 | `improvements/features/126-collaboration-realtime.ts` | C | `git cat-file -e origin/main:improvements/features/126-collaboration-realtime.ts` falhou | garimpar |
| G10330 | `improvements/features/126-collaboration.ts` | C | `git cat-file -e origin/main:improvements/features/126-collaboration.ts` falhou | garimpar |
| G10331 | `improvements/features/127-ai-voice-assistant.ts` | C | `git cat-file -e origin/main:improvements/features/127-ai-voice-assistant.ts` falhou | garimpar |
| G10332 | `improvements/features/127-ai-voice.ts` | C | `git cat-file -e origin/main:improvements/features/127-ai-voice.ts` falhou | garimpar |
| G10333 | `improvements/hooks/useABCAnalysis.ts` | C | `git cat-file -e origin/main:improvements/hooks/useABCAnalysis.ts` falhou | garimpar |
| G10334 | `improvements/hooks/useCallTracking-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useCallTracking-refactored.ts` falhou | garimpar |
| G10335 | `improvements/hooks/useChurnPrediction.ts` | C | `git cat-file -e origin/main:improvements/hooks/useChurnPrediction.ts` falhou | garimpar |
| G10336 | `improvements/hooks/useClientPortfolio-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useClientPortfolio-refactored.ts` falhou | garimpar |
| G10337 | `improvements/hooks/useClosingTime-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useClosingTime-refactored.ts` falhou | garimpar |
| G10338 | `improvements/hooks/useDailyChallenges-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useDailyChallenges-refactored.ts` falhou | garimpar |
| G10339 | `improvements/hooks/useDealVelocity.ts` | C | `git cat-file -e origin/main:improvements/hooks/useDealVelocity.ts` falhou | garimpar |
| G10340 | `improvements/hooks/useElevenLabsVoice-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useElevenLabsVoice-refactored.ts` falhou | garimpar |
| G10341 | `improvements/hooks/useFunnelData.ts` | C | `git cat-file -e origin/main:improvements/hooks/useFunnelData.ts` falhou | garimpar |
| G10342 | `improvements/hooks/useLeadScoring.ts` | C | `git cat-file -e origin/main:improvements/hooks/useLeadScoring.ts` falhou | garimpar |
| G10343 | `improvements/hooks/useNotificationPreferences-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useNotificationPreferences-refactored.ts` falhou | garimpar |
| G10344 | `improvements/hooks/useNotifications-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useNotifications-refactored.ts` falhou | garimpar |
| G10345 | `improvements/hooks/useProductRecommendations-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useProductRecommendations-refactored.ts` falhou | garimpar |
| G10346 | `improvements/hooks/useRegionalSales-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useRegionalSales-refactored.ts` falhou | garimpar |
| G10347 | `improvements/hooks/useSalesAssistant.ts` | C | `git cat-file -e origin/main:improvements/hooks/useSalesAssistant.ts` falhou | garimpar |
| G10348 | `improvements/hooks/useWinLossAnalysis-refactored.ts` | C | `git cat-file -e origin/main:improvements/hooks/useWinLossAnalysis-refactored.ts` falhou | garimpar |
| G10349 | `improvements/performance/42-code-splitting-integration.tsx` | C | `git cat-file -e origin/main:improvements/performance/42-code-splitting-integration.tsx` falhou | garimpar |
| G10350 | `improvements/performance/43-46-apply-cache-strategy.ts` | C | `git cat-file -e origin/main:improvements/performance/43-46-apply-cache-strategy.ts` falhou | garimpar |
| G10351 | `improvements/performance/47-51-prefetch-integration.tsx` | C | `git cat-file -e origin/main:improvements/performance/47-51-prefetch-integration.tsx` falhou | garimpar |
| G10352 | `improvements/performance/52-54-virtual-scrolling.tsx` | C | `git cat-file -e origin/main:improvements/performance/52-54-virtual-scrolling.tsx` falhou | garimpar |
| G10353 | `improvements/performance/55-59-general-optimizations.tsx` | C | `git cat-file -e origin/main:improvements/performance/55-59-general-optimizations.tsx` falhou | garimpar |
| G10354 | `improvements/security/82-2fa-hook.ts` | C | `git cat-file -e origin/main:improvements/security/82-2fa-hook.ts` falhou | garimpar |
| G10355 | `improvements/security/82-2fa-migration.sql` | C | `git cat-file -e origin/main:improvements/security/82-2fa-migration.sql` falhou | garimpar |
| G10356 | `improvements/security/82-2fa-page.tsx` | C | `git cat-file -e origin/main:improvements/security/82-2fa-page.tsx` falhou | garimpar |
| G10357 | `improvements/security/83-audit-hook.ts` | C | `git cat-file -e origin/main:improvements/security/83-audit-hook.ts` falhou | garimpar |
| G10358 | `improvements/security/83-audit-trail-hook.ts` | C | `git cat-file -e origin/main:improvements/security/83-audit-trail-hook.ts` falhou | garimpar |
| G10359 | `improvements/security/83-audit-trail-migration.sql` | C | `git cat-file -e origin/main:improvements/security/83-audit-trail-migration.sql` falhou | garimpar |
| G10360 | `improvements/security/83-audit-trail-page.tsx` | C | `git cat-file -e origin/main:improvements/security/83-audit-trail-page.tsx` falhou | garimpar |
| G10361 | `improvements/security/84-permissions-hook.ts` | C | `git cat-file -e origin/main:improvements/security/84-permissions-hook.ts` falhou | garimpar |
| G10362 | `improvements/security/85-88-rls-policies.sql` | C | `git cat-file -e origin/main:improvements/security/85-88-rls-policies.sql` falhou | garimpar |
| G10363 | `improvements/security/89-91-rate-limit.ts` | C | `git cat-file -e origin/main:improvements/security/89-91-rate-limit.ts` falhou | garimpar |
| G10364 | `improvements/security/89-91-rate-limiting.ts` | C | `git cat-file -e origin/main:improvements/security/89-91-rate-limiting.ts` falhou | garimpar |
| G10365 | `improvements/security/92-93-error-tracking.ts` | C | `git cat-file -e origin/main:improvements/security/92-93-error-tracking.ts` falhou | garimpar |
| G10366 | `improvements/supabase/migrations/2fa_system.sql` | C | `git cat-file -e origin/main:improvements/supabase/migrations/2fa_system.sql` falhou | garimpar |
| G10367 | `improvements/supabase/migrations/audit_trail.sql` | C | `git cat-file -e origin/main:improvements/supabase/migrations/audit_trail.sql` falhou | garimpar |
| G10368 | `improvements/tests/17-useLeadRouting.test.ts` | C | `git cat-file -e origin/main:improvements/tests/17-useLeadRouting.test.ts` falhou | garimpar |
| G10369 | `improvements/tests/18-useClosingTime.test.ts` | C | `git cat-file -e origin/main:improvements/tests/18-useClosingTime.test.ts` falhou | garimpar |
| G10370 | `improvements/tests/19-useFunnelData.test.ts` | C | `git cat-file -e origin/main:improvements/tests/19-useFunnelData.test.ts` falhou | garimpar |
| G10371 | `improvements/tests/20-useABCAnalysis.test.ts` | C | `git cat-file -e origin/main:improvements/tests/20-useABCAnalysis.test.ts` falhou | garimpar |
| G10372 | `improvements/tests/21-useNextBestAction.test.ts` | C | `git cat-file -e origin/main:improvements/tests/21-useNextBestAction.test.ts` falhou | garimpar |
| G10373 | `improvements/tests/22-useChurnPrediction.test.ts` | C | `git cat-file -e origin/main:improvements/tests/22-useChurnPrediction.test.ts` falhou | garimpar |
| G10374 | `improvements/tests/23-useLeadScoring.test.ts` | C | `git cat-file -e origin/main:improvements/tests/23-useLeadScoring.test.ts` falhou | garimpar |
| G10375 | `improvements/tests/24-useDealProbability.test.ts` | C | `git cat-file -e origin/main:improvements/tests/24-useDealProbability.test.ts` falhou | garimpar |
| G10376 | `improvements/tests/25-useDealVelocity.test.ts` | C | `git cat-file -e origin/main:improvements/tests/25-useDealVelocity.test.ts` falhou | garimpar |
| G10377 | `improvements/tests/26-useConversionAnalysis.test.ts` | C | `git cat-file -e origin/main:improvements/tests/26-useConversionAnalysis.test.ts` falhou | garimpar |
| G10378 | `improvements/tests/27-useSalespersonCoaching.test.ts` | C | `git cat-file -e origin/main:improvements/tests/27-useSalespersonCoaching.test.ts` falhou | garimpar |
| G10379 | `improvements/tests/28-usePerformanceComparison.test.ts` | C | `git cat-file -e origin/main:improvements/tests/28-usePerformanceComparison.test.ts` falhou | garimpar |
| G10380 | `improvements/typescript/02-01-tsconfig-strict.json` | C | `git cat-file -e origin/main:improvements/typescript/02-01-tsconfig-strict.json` falhou | garimpar |
| G10381 | `improvements/typescript/02-02-usePipeline-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-02-usePipeline-refactor.ts` falhou | garimpar |
| G10382 | `improvements/typescript/02-03-useProducts-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-03-useProducts-refactor.ts` falhou | garimpar |
| G10383 | `improvements/typescript/02-04-useSalesData-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-04-useSalesData-refactor.ts` falhou | garimpar |
| G10384 | `improvements/typescript/02-05-useReportData-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-05-useReportData-refactor.ts` falhou | garimpar |
| G10385 | `improvements/typescript/02-06-useDashboardKPIs-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-06-useDashboardKPIs-refactor.ts` falhou | garimpar |
| G10386 | `improvements/typescript/02-07-useGamificationData-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-07-useGamificationData-refactor.ts` falhou | garimpar |
| G10387 | `improvements/typescript/02-08-useTeams-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-08-useTeams-refactor.ts` falhou | garimpar |
| G10388 | `improvements/typescript/02-09-useTasks-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-09-useTasks-refactor.ts` falhou | garimpar |
| G10389 | `improvements/typescript/02-10-useActivities-refactor.ts` | C | `git cat-file -e origin/main:improvements/typescript/02-10-useActivities-refactor.ts` falhou | garimpar |
| G10390 | `improvements/typescript/tsconfig-strict.json` | C | `git cat-file -e origin/main:improvements/typescript/tsconfig-strict.json` falhou | garimpar |
| G10391 | `improvements/ui-ux/60-69-skeleton-integration.tsx` | C | `git cat-file -e origin/main:improvements/ui-ux/60-69-skeleton-integration.tsx` falhou | garimpar |
| G10392 | `improvements/ui-ux/70-76-empty-states.tsx` | C | `git cat-file -e origin/main:improvements/ui-ux/70-76-empty-states.tsx` falhou | garimpar |
| G10393 | `improvements/ui-ux/77-toast-system.tsx` | C | `git cat-file -e origin/main:improvements/ui-ux/77-toast-system.tsx` falhou | garimpar |
| G10394 | `improvements/ui-ux/78-80-animations.tsx` | C | `git cat-file -e origin/main:improvements/ui-ux/78-80-animations.tsx` falhou | garimpar |
| G10395 | `improvements/ui-ux/81-aria-labels-usage.sh` | C | `git cat-file -e origin/main:improvements/ui-ux/81-aria-labels-usage.sh` falhou | garimpar |
| G10396 | `lighthouserc.json` | C | `git cat-file -e origin/main:lighthouserc.json` falhou | garimpar |
| G10397 | `local.txt` | C | `git cat-file -e origin/main:local.txt` falhou | garimpar |
| G10398 | `monitoring-enhanced.yml` | C | `git cat-file -e origin/main:monitoring-enhanced.yml` falhou | garimpar |
| G10399 | `monitoring.yml` | C | `git cat-file -e origin/main:monitoring.yml` falhou | garimpar |
| G10400 | `package-scripts.json` | C | `git cat-file -e origin/main:package-scripts.json` falhou | garimpar |
| G10401 | `prettier.config.js` | C | `git cat-file -e origin/main:prettier.config.js` falhou | garimpar |
| G10402 | `public/offline.html` | C | `git cat-file -e origin/main:public/offline.html` falhou | garimpar |
| G10403 | `scripts/add-aria-labels.py` | C | `git cat-file -e origin/main:scripts/add-aria-labels.py` falhou | garimpar |
| G10404 | `scripts/add-aria-labels.sh` | C | `git cat-file -e origin/main:scripts/add-aria-labels.sh` falhou | garimpar |
| G10405 | `scripts/backup.sh` | C | `git cat-file -e origin/main:scripts/backup.sh` falhou | garimpar |
| G10406 | `scripts/deploy-production.sh` | C | `git cat-file -e origin/main:scripts/deploy-production.sh` falhou | garimpar |
| G10407 | `scripts/deploy-staging.sh` | C | `git cat-file -e origin/main:scripts/deploy-staging.sh` falhou | garimpar |
| G10408 | `scripts/deploy.sh` | C | `git cat-file -e origin/main:scripts/deploy.sh` falhou | garimpar |
| G10409 | `scripts/fix-hardcoded-colors-v2.py` | C | `git cat-file -e origin/main:scripts/fix-hardcoded-colors-v2.py` falhou | garimpar |
| G10410 | `scripts/generate-quality-report.ts` | C | `git cat-file -e origin/main:scripts/generate-quality-report.ts` falhou | garimpar |
| G10411 | `scripts/health-check.sh` | C | `git cat-file -e origin/main:scripts/health-check.sh` falhou | garimpar |
| G10412 | `scripts/install.sh` | C | `git cat-file -e origin/main:scripts/install.sh` falhou | garimpar |
| G10413 | `scripts/load-test-sim.ts` | C | `git cat-file -e origin/main:scripts/load-test-sim.ts` falhou | garimpar |
| G10414 | `scripts/quality-gate.sh` | C | `git cat-file -e origin/main:scripts/quality-gate.sh` falhou | garimpar |
| G10415 | `scripts/remove-console-logs.py` | C | `git cat-file -e origin/main:scripts/remove-console-logs.py` falhou | garimpar |
| G10416 | `scripts/remove-demos-cleanup.ts` | C | `git cat-file -e origin/main:scripts/remove-demos-cleanup.ts` falhou | garimpar |
| G10417 | `scripts/remove-demos-final.ts` | C | `git cat-file -e origin/main:scripts/remove-demos-final.ts` falhou | garimpar |
| G10418 | `scripts/remove-demos-v2.ts` | C | `git cat-file -e origin/main:scripts/remove-demos-v2.ts` falhou | garimpar |
| G10419 | `scripts/remove-demos-v3.ts` | C | `git cat-file -e origin/main:scripts/remove-demos-v3.ts` falhou | garimpar |
| G10420 | `scripts/remove-demos.ts` | C | `git cat-file -e origin/main:scripts/remove-demos.ts` falhou | garimpar |
| G10421 | `scripts/reorganize-components.sh` | C | `git cat-file -e origin/main:scripts/reorganize-components.sh` falhou | garimpar |
| G10422 | `scripts/rollback-enhanced.sh` | C | `git cat-file -e origin/main:scripts/rollback-enhanced.sh` falhou | garimpar |
| G10423 | `scripts/rollback.sh` | C | `git cat-file -e origin/main:scripts/rollback.sh` falhou | garimpar |
| G10424 | `scripts/setup-staging.sh` | C | `git cat-file -e origin/main:scripts/setup-staging.sh` falhou | garimpar |
| G10425 | `scripts/setup-storybook.sh` | C | `git cat-file -e origin/main:scripts/setup-storybook.sh` falhou | garimpar |
| G10426 | `scripts/staging-setup.sh` | C | `git cat-file -e origin/main:scripts/staging-setup.sh` falhou | garimpar |
| G10427 | `src/App.css` | C | `git cat-file -e origin/main:src/App.css` falhou | garimpar |
| G10428 | `src/components/BulkActionsBar.tsx` | C | `git cat-file -e origin/main:src/components/BulkActionsBar.tsx` falhou | garimpar |
| G10429 | `src/components/DataImporter.tsx` | C | `git cat-file -e origin/main:src/components/DataImporter.tsx` falhou | garimpar |
| G10430 | `src/components/DuplicateButton.tsx` | C | `git cat-file -e origin/main:src/components/DuplicateButton.tsx` falhou | garimpar |
| G10431 | `src/components/ExportDropdown.tsx` | C | `git cat-file -e origin/main:src/components/ExportDropdown.tsx` falhou | garimpar |
| G10432 | `src/components/InfiniteScrollList.tsx` | C | `git cat-file -e origin/main:src/components/InfiniteScrollList.tsx` falhou | garimpar |
| G10433 | `src/components/NavLink.tsx` | C | `git cat-file -e origin/main:src/components/NavLink.tsx` falhou | garimpar |
| G10434 | `src/components/SavedFiltersDropdown.tsx` | C | `git cat-file -e origin/main:src/components/SavedFiltersDropdown.tsx` falhou | garimpar |
| G10435 | `src/components/SearchInput.tsx` | C | `git cat-file -e origin/main:src/components/SearchInput.tsx` falhou | garimpar |
| G10436 | `src/components/VersionHistory.tsx` | C | `git cat-file -e origin/main:src/components/VersionHistory.tsx` falhou | garimpar |
| G10437 | `src/components/a11y/SkipLinks.tsx` | C | `git cat-file -e origin/main:src/components/a11y/SkipLinks.tsx` falhou | garimpar |
| G10438 | `src/components/a11y/index.ts` | C | `git cat-file -e origin/main:src/components/a11y/index.ts` falhou | garimpar |
| G10439 | `src/components/accessibility/FocusTrap.tsx` | C | `git cat-file -e origin/main:src/components/accessibility/FocusTrap.tsx` falhou | garimpar |
| G10440 | `src/components/accessibility/KeyboardNavigation.tsx` | C | `git cat-file -e origin/main:src/components/accessibility/KeyboardNavigation.tsx` falhou | garimpar |
| G10441 | `src/components/accessibility/KeyboardShortcuts.tsx` | C | `git cat-file -e origin/main:src/components/accessibility/KeyboardShortcuts.tsx` falhou | garimpar |
| G10442 | `src/components/accessibility/LiveRegion.tsx` | C | `git cat-file -e origin/main:src/components/accessibility/LiveRegion.tsx` falhou | garimpar |
| G10443 | `src/components/accessibility/ReducedMotion.tsx` | C | `git cat-file -e origin/main:src/components/accessibility/ReducedMotion.tsx` falhou | garimpar |
| G10444 | `src/components/accessibility/VisuallyHidden.tsx` | C | `git cat-file -e origin/main:src/components/accessibility/VisuallyHidden.tsx` falhou | garimpar |
| G10445 | `src/components/accessibility/index.ts` | C | `git cat-file -e origin/main:src/components/accessibility/index.ts` falhou | garimpar |
| G10446 | `src/components/achievements/index.ts` | C | `git cat-file -e origin/main:src/components/achievements/index.ts` falhou | garimpar |
| G10447 | `src/components/actions/BulkActions.tsx` | C | `git cat-file -e origin/main:src/components/actions/BulkActions.tsx` falhou | garimpar |
| G10448 | `src/components/actions/QuickActions.tsx` | C | `git cat-file -e origin/main:src/components/actions/QuickActions.tsx` falhou | garimpar |
| G10449 | `src/components/actions/index.ts` | C | `git cat-file -e origin/main:src/components/actions/index.ts` falhou | garimpar |
| G10450 | `src/components/activities/ActivityGoalCard.tsx` | C | `git cat-file -e origin/main:src/components/activities/ActivityGoalCard.tsx` falhou | garimpar |
| G10451 | `src/components/activities/index.ts` | C | `git cat-file -e origin/main:src/components/activities/index.ts` falhou | garimpar |
| G10452 | `src/components/admin/connections/Bitrix24Tab.test.tsx` | C | `git cat-file -e origin/main:src/components/admin/connections/Bitrix24Tab.test.tsx` falhou | garimpar |
| G10453 | `src/components/admin/connections/Bitrix24Tab.tsx` | C | `git cat-file -e origin/main:src/components/admin/connections/Bitrix24Tab.tsx` falhou | garimpar |
| G10454 | `src/components/admin/telemetry/__tests__/TelemetryModule.test.tsx` | C | `git cat-file -e origin/main:src/components/admin/telemetry/__tests__/TelemetryModule.test.tsx` falhou | garimpar |
| G10455 | `src/components/ai/AIAssistant.tsx` | C | `git cat-file -e origin/main:src/components/ai/AIAssistant.tsx` falhou | garimpar |
| G10456 | `src/components/ai/index.ts` | C | `git cat-file -e origin/main:src/components/ai/index.ts` falhou | garimpar |
| G10457 | `src/components/alerts/SmartAlert.tsx` | C | `git cat-file -e origin/main:src/components/alerts/SmartAlert.tsx` falhou | garimpar |
| G10458 | `src/components/alerts/index.ts` | C | `git cat-file -e origin/main:src/components/alerts/index.ts` falhou | garimpar |
| G10459 | `src/components/analytics/ABCAnalysisChart.tsx` | C | `git cat-file -e origin/main:src/components/analytics/ABCAnalysisChart.tsx` falhou | garimpar |
| G10460 | `src/components/analytics/ActivityFeed.tsx` | C | `git cat-file -e origin/main:src/components/analytics/ActivityFeed.tsx` falhou | garimpar |
| G10461 | `src/components/analytics/CompetitiveWinRateCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/CompetitiveWinRateCard.tsx` falhou | garimpar |
| G10462 | `src/components/analytics/ConversionAnalysis.tsx` | C | `git cat-file -e origin/main:src/components/analytics/ConversionAnalysis.tsx` falhou | garimpar |
| G10463 | `src/components/analytics/CustomerHealthCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/CustomerHealthCard.tsx` falhou | garimpar |
| G10464 | `src/components/analytics/DealsPipeline.tsx` | C | `git cat-file -e origin/main:src/components/analytics/DealsPipeline.tsx` falhou | garimpar |
| G10465 | `src/components/analytics/DemandForecast.tsx` | C | `git cat-file -e origin/main:src/components/analytics/DemandForecast.tsx` falhou | garimpar |
| G10466 | `src/components/analytics/ForecastAccuracyCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/ForecastAccuracyCard.tsx` falhou | garimpar |
| G10467 | `src/components/analytics/InsightComponents.tsx` | C | `git cat-file -e origin/main:src/components/analytics/InsightComponents.tsx` falhou | garimpar |
| G10468 | `src/components/analytics/KPIComponents.tsx` | C | `git cat-file -e origin/main:src/components/analytics/KPIComponents.tsx` falhou | garimpar |
| G10469 | `src/components/analytics/MetricCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/MetricCard.tsx` falhou | garimpar |
| G10470 | `src/components/analytics/PredictiveScoringCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/PredictiveScoringCard.tsx` falhou | garimpar |
| G10471 | `src/components/analytics/ProductMix.tsx` | C | `git cat-file -e origin/main:src/components/analytics/ProductMix.tsx` falhou | garimpar |
| G10472 | `src/components/analytics/QuickStats.tsx` | C | `git cat-file -e origin/main:src/components/analytics/QuickStats.tsx` falhou | garimpar |
| G10473 | `src/components/analytics/RevenueChart.tsx` | C | `git cat-file -e origin/main:src/components/analytics/RevenueChart.tsx` falhou | garimpar |
| G10474 | `src/components/analytics/RevenueIntelligenceCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/RevenueIntelligenceCard.tsx` falhou | garimpar |
| G10475 | `src/components/analytics/SalesForecast.tsx` | C | `git cat-file -e origin/main:src/components/analytics/SalesForecast.tsx` falhou | garimpar |
| G10476 | `src/components/analytics/SalesForecastChart.tsx` | C | `git cat-file -e origin/main:src/components/analytics/SalesForecastChart.tsx` falhou | garimpar |
| G10477 | `src/components/analytics/SalesPerformanceCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/SalesPerformanceCard.tsx` falhou | garimpar |
| G10478 | `src/components/analytics/SalesVelocityCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/SalesVelocityCard.tsx` falhou | garimpar |
| G10479 | `src/components/analytics/TerritoryManagementCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/TerritoryManagementCard.tsx` falhou | garimpar |
| G10480 | `src/components/analytics/TopProductsWidget.tsx` | C | `git cat-file -e origin/main:src/components/analytics/TopProductsWidget.tsx` falhou | garimpar |
| G10481 | `src/components/analytics/WinLossAnalysisCard.tsx` | C | `git cat-file -e origin/main:src/components/analytics/WinLossAnalysisCard.tsx` falhou | garimpar |
| G10482 | `src/components/analytics/index.ts` | C | `git cat-file -e origin/main:src/components/analytics/index.ts` falhou | garimpar |
| G10483 | `src/components/animations/AnimateOnScroll.tsx` | C | `git cat-file -e origin/main:src/components/animations/AnimateOnScroll.tsx` falhou | garimpar |
| G10484 | `src/components/animations/AnimatedCard.tsx` | C | `git cat-file -e origin/main:src/components/animations/AnimatedCard.tsx` falhou | garimpar |
| G10485 | `src/components/animations/CelebrationEffects.tsx` | C | `git cat-file -e origin/main:src/components/animations/CelebrationEffects.tsx` falhou | garimpar |
| G10486 | `src/components/animations/index.ts` | C | `git cat-file -e origin/main:src/components/animations/index.ts` falhou | garimpar |
| G10487 | `src/components/announcements/FeatureAnnouncement.tsx` | C | `git cat-file -e origin/main:src/components/announcements/FeatureAnnouncement.tsx` falhou | garimpar |
| G10488 | `src/components/announcements/index.ts` | C | `git cat-file -e origin/main:src/components/announcements/index.ts` falhou | garimpar |
| G10489 | `src/components/assistant/index.ts` | C | `git cat-file -e origin/main:src/components/assistant/index.ts` falhou | garimpar |
| G10490 | `src/components/atoms/SmartImage.tsx` | C | `git cat-file -e origin/main:src/components/atoms/SmartImage.tsx` falhou | garimpar |
| G10491 | `src/components/atoms/badge.tsx` | C | `git cat-file -e origin/main:src/components/atoms/badge.tsx` falhou | garimpar |
| G10492 | `src/components/atoms/button.tsx` | C | `git cat-file -e origin/main:src/components/atoms/button.tsx` falhou | garimpar |
| G10493 | `src/components/atoms/card.tsx` | C | `git cat-file -e origin/main:src/components/atoms/card.tsx` falhou | garimpar |
| G10494 | `src/components/atoms/index.ts` | C | `git cat-file -e origin/main:src/components/atoms/index.ts` falhou | garimpar |
| G10495 | `src/components/atoms/input.tsx` | C | `git cat-file -e origin/main:src/components/atoms/input.tsx` falhou | garimpar |
| G10496 | `src/components/audit/AuditLog.tsx` | C | `git cat-file -e origin/main:src/components/audit/AuditLog.tsx` falhou | garimpar |
| G10497 | `src/components/audit/index.ts` | C | `git cat-file -e origin/main:src/components/audit/index.ts` falhou | garimpar |
| G10498 | `src/components/auth/PermissionGate.tsx` | C | `git cat-file -e origin/main:src/components/auth/PermissionGate.tsx` falhou | garimpar |
| G10499 | `src/components/auth/index.ts` | C | `git cat-file -e origin/main:src/components/auth/index.ts` falhou | garimpar |
| G10500 | `src/components/automation/AutomationMonitor.tsx` | C | `git cat-file -e origin/main:src/components/automation/AutomationMonitor.tsx` falhou | garimpar |
| G10501 | `src/components/automation/index.ts` | C | `git cat-file -e origin/main:src/components/automation/index.ts` falhou | garimpar |
| G10502 | `src/components/avatar/AvatarComponents.tsx` | C | `git cat-file -e origin/main:src/components/avatar/AvatarComponents.tsx` falhou | garimpar |
| G10503 | `src/components/avatar/SmartAvatar.tsx` | C | `git cat-file -e origin/main:src/components/avatar/SmartAvatar.tsx` falhou | garimpar |
| G10504 | `src/components/avatar/index.ts` | C | `git cat-file -e origin/main:src/components/avatar/index.ts` falhou | garimpar |
| G10505 | `src/components/badges/AnimatedBadge.tsx` | C | `git cat-file -e origin/main:src/components/badges/AnimatedBadge.tsx` falhou | garimpar |
| G10506 | `src/components/badges/index.ts` | C | `git cat-file -e origin/main:src/components/badges/index.ts` falhou | garimpar |
| G10507 | `src/components/bi/index.ts` | C | `git cat-file -e origin/main:src/components/bi/index.ts` falhou | garimpar |
| G10508 | `src/components/bitrix/BitrixSyncHistory.tsx` | C | `git cat-file -e origin/main:src/components/bitrix/BitrixSyncHistory.tsx` falhou | garimpar |
| G10509 | `src/components/cadence/CadenceTimeline.tsx` | C | `git cat-file -e origin/main:src/components/cadence/CadenceTimeline.tsx` falhou | garimpar |
| G10510 | `src/components/cadence/index.ts` | C | `git cat-file -e origin/main:src/components/cadence/index.ts` falhou | garimpar |
| G10511 | `src/components/cadences/DeleteCadenceDialog.tsx` | C | `git cat-file -e origin/main:src/components/cadences/DeleteCadenceDialog.tsx` falhou | garimpar |
| G10512 | `src/components/cadences/index.ts` | C | `git cat-file -e origin/main:src/components/cadences/index.ts` falhou | garimpar |
| G10513 | `src/components/calculators/CalculatorComponents.tsx` | C | `git cat-file -e origin/main:src/components/calculators/CalculatorComponents.tsx` falhou | garimpar |
| G10514 | `src/components/calculators/index.ts` | C | `git cat-file -e origin/main:src/components/calculators/index.ts` falhou | garimpar |
| G10515 | `src/components/calendar/WeekCalendar.tsx` | C | `git cat-file -e origin/main:src/components/calendar/WeekCalendar.tsx` falhou | garimpar |
| G10516 | `src/components/calendar/index.ts` | C | `git cat-file -e origin/main:src/components/calendar/index.ts` falhou | garimpar |
| G10517 | `src/components/cards/StatCard.tsx` | C | `git cat-file -e origin/main:src/components/cards/StatCard.tsx` falhou | garimpar |
| G10518 | `src/components/cards/index.ts` | C | `git cat-file -e origin/main:src/components/cards/index.ts` falhou | garimpar |
| G10519 | `src/components/charts/ChartComponents.tsx` | C | `git cat-file -e origin/main:src/components/charts/ChartComponents.tsx` falhou | garimpar |
| G10520 | `src/components/charts/GaugeChart.tsx` | C | `git cat-file -e origin/main:src/components/charts/GaugeChart.tsx` falhou | garimpar |
| G10521 | `src/components/charts/InteractiveChart.tsx` | C | `git cat-file -e origin/main:src/components/charts/InteractiveChart.tsx` falhou | garimpar |
| G10522 | `src/components/charts/KPICard.tsx` | C | `git cat-file -e origin/main:src/components/charts/KPICard.tsx` falhou | garimpar |
| G10523 | `src/components/charts/LazyChart.tsx` | C | `git cat-file -e origin/main:src/components/charts/LazyChart.tsx` falhou | garimpar |
| G10524 | `src/components/charts/ProgressChart.tsx` | C | `git cat-file -e origin/main:src/components/charts/ProgressChart.tsx` falhou | garimpar |
| G10525 | `src/components/charts/RadialProgress.tsx` | C | `git cat-file -e origin/main:src/components/charts/RadialProgress.tsx` falhou | garimpar |
| G10526 | `src/components/charts/SalesForecastChart.tsx` | C | `git cat-file -e origin/main:src/components/charts/SalesForecastChart.tsx` falhou | garimpar |
| G10527 | `src/components/charts/SparklineChart.tsx` | C | `git cat-file -e origin/main:src/components/charts/SparklineChart.tsx` falhou | garimpar |
| G10528 | `src/components/charts/TrendIndicator.tsx` | C | `git cat-file -e origin/main:src/components/charts/TrendIndicator.tsx` falhou | garimpar |
| G10529 | `src/components/charts/index.ts` | C | `git cat-file -e origin/main:src/components/charts/index.ts` falhou | garimpar |
| G10530 | `src/components/chat/ChatThread.tsx` | C | `git cat-file -e origin/main:src/components/chat/ChatThread.tsx` falhou | garimpar |
| G10531 | `src/components/chat/index.ts` | C | `git cat-file -e origin/main:src/components/chat/index.ts` falhou | garimpar |
| G10532 | `src/components/clients/Client360PredictiveCards.tsx` | C | `git cat-file -e origin/main:src/components/clients/Client360PredictiveCards.tsx` falhou | garimpar |
| G10533 | `src/components/clients/index.ts` | C | `git cat-file -e origin/main:src/components/clients/index.ts` falhou | garimpar |
| G10534 | `src/components/closer/index.ts` | C | `git cat-file -e origin/main:src/components/closer/index.ts` falhou | garimpar |
| G10535 | `src/components/coaching/CoachingCard.tsx` | C | `git cat-file -e origin/main:src/components/coaching/CoachingCard.tsx` falhou | garimpar |
| G10536 | `src/components/coaching/index.ts` | C | `git cat-file -e origin/main:src/components/coaching/index.ts` falhou | garimpar |
| G10537 | `src/components/collaboration/CommentSection.tsx` | C | `git cat-file -e origin/main:src/components/collaboration/CommentSection.tsx` falhou | garimpar |
| G10538 | `src/components/collaboration/MentionInput.tsx` | C | `git cat-file -e origin/main:src/components/collaboration/MentionInput.tsx` falhou | garimpar |
| G10539 | `src/components/collaboration/index.ts` | C | `git cat-file -e origin/main:src/components/collaboration/index.ts` falhou | garimpar |
| G10540 | `src/components/command/index.ts` | C | `git cat-file -e origin/main:src/components/command/index.ts` falhou | garimpar |
| G10541 | `src/components/compliance/LGPDConsentBanner.tsx` | C | `git cat-file -e origin/main:src/components/compliance/LGPDConsentBanner.tsx` falhou | garimpar |
| G10542 | `src/components/confirm/ConfirmDialog.tsx` | C | `git cat-file -e origin/main:src/components/confirm/ConfirmDialog.tsx` falhou | garimpar |
| G10543 | `src/components/confirm/index.ts` | C | `git cat-file -e origin/main:src/components/confirm/index.ts` falhou | garimpar |
| G10544 | `src/components/confirmation/InlineConfirmation.tsx` | C | `git cat-file -e origin/main:src/components/confirmation/InlineConfirmation.tsx` falhou | garimpar |
| G10545 | `src/components/confirmation/index.ts` | C | `git cat-file -e origin/main:src/components/confirmation/index.ts` falhou | garimpar |
| G10546 | `src/components/conversational/SentimentBadge.tsx` | C | `git cat-file -e origin/main:src/components/conversational/SentimentBadge.tsx` falhou | garimpar |
| G10547 | `src/components/copilot/AICopilotFab.tsx` | C | `git cat-file -e origin/main:src/components/copilot/AICopilotFab.tsx` falhou | garimpar |
| G10548 | `src/components/copilot/index.ts` | C | `git cat-file -e origin/main:src/components/copilot/index.ts` falhou | garimpar |
| G10549 | `src/components/customer-success/CustomerSuccess360Hub.test.tsx` | C | `git cat-file -e origin/main:src/components/customer-success/CustomerSuccess360Hub.test.tsx` falhou | garimpar |
| G10550 | `src/components/customer-success/cs360Helpers.test.ts` | C | `git cat-file -e origin/main:src/components/customer-success/cs360Helpers.test.ts` falhou | garimpar |
| G10551 | `src/components/dashboard/ActivityChart.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/ActivityChart.tsx` falhou | garimpar |
| G10552 | `src/components/dashboard/ActivityItem.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/ActivityItem.tsx` falhou | garimpar |
| G10553 | `src/components/dashboard/ActivityWidget.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/ActivityWidget.tsx` falhou | garimpar |
| G10554 | `src/components/dashboard/ClientInfoCard.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/ClientInfoCard.tsx` falhou | garimpar |
| G10555 | `src/components/dashboard/ConversionWidget.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/ConversionWidget.tsx` falhou | garimpar |
| G10556 | `src/components/dashboard/DashboardComponents.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/DashboardComponents.tsx` falhou | garimpar |
| G10557 | `src/components/dashboard/DashboardEmptyState.test.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/DashboardEmptyState.test.tsx` falhou | garimpar |
| G10558 | `src/components/dashboard/EnhancedDashboard.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/EnhancedDashboard.tsx` falhou | garimpar |
| G10559 | `src/components/dashboard/EnhancedStatCard.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/EnhancedStatCard.tsx` falhou | garimpar |
| G10560 | `src/components/dashboard/FABQuickActions.test.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/FABQuickActions.test.tsx` falhou | garimpar |
| G10561 | `src/components/dashboard/FABQuickActions.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/FABQuickActions.tsx` falhou | garimpar |
| G10562 | `src/components/dashboard/GoalProgress.test.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/GoalProgress.test.tsx` falhou | garimpar |
| G10563 | `src/components/dashboard/GoalProgressCard.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/GoalProgressCard.tsx` falhou | garimpar |
| G10564 | `src/components/dashboard/HudAlert.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/HudAlert.tsx` falhou | garimpar |
| G10565 | `src/components/dashboard/LeaderboardWidget.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/LeaderboardWidget.tsx` falhou | garimpar |
| G10566 | `src/components/dashboard/MetricsOverview.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/MetricsOverview.tsx` falhou | garimpar |
| G10567 | `src/components/dashboard/NotificationsWidget.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/NotificationsWidget.tsx` falhou | garimpar |
| G10568 | `src/components/dashboard/OnboardingChecklist.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/OnboardingChecklist.tsx` falhou | garimpar |
| G10569 | `src/components/dashboard/PendingTasksWidget.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/PendingTasksWidget.tsx` falhou | garimpar |
| G10570 | `src/components/dashboard/PersonaDashboard.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/PersonaDashboard.tsx` falhou | garimpar |
| G10571 | `src/components/dashboard/PipelineOverview.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/PipelineOverview.tsx` falhou | garimpar |
| G10572 | `src/components/dashboard/RecentDealsWidget.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/RecentDealsWidget.tsx` falhou | garimpar |
| G10573 | `src/components/dashboard/SalesGoalWidget.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/SalesGoalWidget.tsx` falhou | garimpar |
| G10574 | `src/components/dashboard/StatCardCompact.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/StatCardCompact.tsx` falhou | garimpar |
| G10575 | `src/components/dashboard/TimeRangePicker.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/TimeRangePicker.tsx` falhou | garimpar |
| G10576 | `src/components/dashboard/TopClientsWidget.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/TopClientsWidget.tsx` falhou | garimpar |
| G10577 | `src/components/dashboard/gestor/AlertsDrilldown.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/gestor/AlertsDrilldown.tsx` falhou | garimpar |
| G10578 | `src/components/dashboard/gestor/MetricsDrilldown.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/gestor/MetricsDrilldown.tsx` falhou | garimpar |
| G10579 | `src/components/dashboard/gestor/TeamPerformanceDrilldown.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/gestor/TeamPerformanceDrilldown.tsx` falhou | garimpar |
| G10580 | `src/components/dashboard/gestor/index.ts` | C | `git cat-file -e origin/main:src/components/dashboard/gestor/index.ts` falhou | garimpar |
| G10581 | `src/components/dashboard/index.ts` | C | `git cat-file -e origin/main:src/components/dashboard/index.ts` falhou | garimpar |
| G10582 | `src/components/dashboard/persona/CloserDashboard.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/persona/CloserDashboard.tsx` falhou | garimpar |
| G10583 | `src/components/dashboard/persona/GestorDashboard.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/persona/GestorDashboard.tsx` falhou | garimpar |
| G10584 | `src/components/dashboard/persona/SDRDashboard.tsx` | C | `git cat-file -e origin/main:src/components/dashboard/persona/SDRDashboard.tsx` falhou | garimpar |
| G10585 | `src/components/data/DataTable.tsx` | C | `git cat-file -e origin/main:src/components/data/DataTable.tsx` falhou | garimpar |
| G10586 | `src/components/data/FilterBar.tsx` | C | `git cat-file -e origin/main:src/components/data/FilterBar.tsx` falhou | garimpar |
| G10587 | `src/components/data/Pagination.tsx` | C | `git cat-file -e origin/main:src/components/data/Pagination.tsx` falhou | garimpar |
| G10588 | `src/components/data/SortableHeader.tsx` | C | `git cat-file -e origin/main:src/components/data/SortableHeader.tsx` falhou | garimpar |
| G10589 | `src/components/data/index.ts` | C | `git cat-file -e origin/main:src/components/data/index.ts` falhou | garimpar |
| G10590 | `src/components/debug/CircuitBreakerTrendChart.tsx` | C | `git cat-file -e origin/main:src/components/debug/CircuitBreakerTrendChart.tsx` falhou | garimpar |
| G10591 | `src/components/debug/PerformancePanel.tsx` | C | `git cat-file -e origin/main:src/components/debug/PerformancePanel.tsx` falhou | garimpar |
| G10592 | `src/components/debug/QueryPerformancePanel.tsx` | C | `git cat-file -e origin/main:src/components/debug/QueryPerformancePanel.tsx` falhou | garimpar |
| G10593 | `src/components/debug/index.ts` | C | `git cat-file -e origin/main:src/components/debug/index.ts` falhou | garimpar |
| G10594 | `src/components/effects/AnimatedCoinsIndicator.tsx` | C | `git cat-file -e origin/main:src/components/effects/AnimatedCoinsIndicator.tsx` falhou | garimpar |
| G10595 | `src/components/effects/AnimatedFireIndicator.tsx` | C | `git cat-file -e origin/main:src/components/effects/AnimatedFireIndicator.tsx` falhou | garimpar |
| G10596 | `src/components/effects/AnimatedLevelIndicator.tsx` | C | `git cat-file -e origin/main:src/components/effects/AnimatedLevelIndicator.tsx` falhou | garimpar |
| G10597 | `src/components/effects/AnimatedXPParticles.tsx` | C | `git cat-file -e origin/main:src/components/effects/AnimatedXPParticles.tsx` falhou | garimpar |
| G10598 | `src/components/effects/ComboExplosion.tsx` | C | `git cat-file -e origin/main:src/components/effects/ComboExplosion.tsx` falhou | garimpar |
| G10599 | `src/components/effects/MagneticEffects.tsx` | C | `git cat-file -e origin/main:src/components/effects/MagneticEffects.tsx` falhou | garimpar |
| G10600 | `src/components/effects/index.ts` | C | `git cat-file -e origin/main:src/components/effects/index.ts` falhou | garimpar |
| G10601 | `src/components/empty/EmptyState.tsx` | C | `git cat-file -e origin/main:src/components/empty/EmptyState.tsx` falhou | garimpar |
| G10602 | `src/components/empty/EmptyStates.tsx` | C | `git cat-file -e origin/main:src/components/empty/EmptyStates.tsx` falhou | garimpar |
| G10603 | `src/components/empty/index.ts` | C | `git cat-file -e origin/main:src/components/empty/index.ts` falhou | garimpar |
| G10604 | `src/components/engagement/EmailScore/EmailScoreCard.tsx` | C | `git cat-file -e origin/main:src/components/engagement/EmailScore/EmailScoreCard.tsx` falhou | garimpar |
| G10605 | `src/components/engagement/EngagementScoreCard.tsx` | C | `git cat-file -e origin/main:src/components/engagement/EngagementScoreCard.tsx` falhou | garimpar |
| G10606 | `src/components/engagement/SendTime/SendTimeBadge.tsx` | C | `git cat-file -e origin/main:src/components/engagement/SendTime/SendTimeBadge.tsx` falhou | garimpar |
| G10607 | `src/components/error/ErrorBoundary.tsx` | C | `git cat-file -e origin/main:src/components/error/ErrorBoundary.tsx` falhou | garimpar |
| G10608 | `src/components/error/ErrorDisplay.tsx` | C | `git cat-file -e origin/main:src/components/error/ErrorDisplay.tsx` falhou | garimpar |
| G10609 | `src/components/error/ErrorStates.tsx` | C | `git cat-file -e origin/main:src/components/error/ErrorStates.tsx` falhou | garimpar |
| G10610 | `src/components/error/index.ts` | C | `git cat-file -e origin/main:src/components/error/index.ts` falhou | garimpar |
| G10611 | `src/components/errors/OfflineFallback.tsx` | C | `git cat-file -e origin/main:src/components/errors/OfflineFallback.tsx` falhou | garimpar |
| G10612 | `src/components/errors/PageErrorBoundary.tsx` | C | `git cat-file -e origin/main:src/components/errors/PageErrorBoundary.tsx` falhou | garimpar |
| G10613 | `src/components/errors/ProductionErrorBoundary.tsx` | C | `git cat-file -e origin/main:src/components/errors/ProductionErrorBoundary.tsx` falhou | garimpar |
| G10614 | `src/components/errors/index.ts` | C | `git cat-file -e origin/main:src/components/errors/index.ts` falhou | garimpar |
| G10615 | `src/components/errors/withErrorBoundary.tsx` | C | `git cat-file -e origin/main:src/components/errors/withErrorBoundary.tsx` falhou | garimpar |
| G10616 | `src/components/export/ExportButton.tsx` | C | `git cat-file -e origin/main:src/components/export/ExportButton.tsx` falhou | garimpar |
| G10617 | `src/components/export/index.ts` | C | `git cat-file -e origin/main:src/components/export/index.ts` falhou | garimpar |
| G10618 | `src/components/feedback/AnimatedProgress.tsx` | C | `git cat-file -e origin/main:src/components/feedback/AnimatedProgress.tsx` falhou | garimpar |
| G10619 | `src/components/feedback/ConfirmDialog.tsx` | C | `git cat-file -e origin/main:src/components/feedback/ConfirmDialog.tsx` falhou | garimpar |
| G10620 | `src/components/feedback/EmptyState.tsx` | C | `git cat-file -e origin/main:src/components/feedback/EmptyState.tsx` falhou | garimpar |
| G10621 | `src/components/feedback/EnhancedToast.tsx` | C | `git cat-file -e origin/main:src/components/feedback/EnhancedToast.tsx` falhou | garimpar |
| G10622 | `src/components/feedback/FeedbackComponents.tsx` | C | `git cat-file -e origin/main:src/components/feedback/FeedbackComponents.tsx` falhou | garimpar |
| G10623 | `src/components/feedback/FeedbackWidget.tsx` | C | `git cat-file -e origin/main:src/components/feedback/FeedbackWidget.tsx` falhou | garimpar |
| G10624 | `src/components/feedback/NotificationCenter.tsx` | C | `git cat-file -e origin/main:src/components/feedback/NotificationCenter.tsx` falhou | garimpar |
| G10625 | `src/components/feedback/ProgressIndicator.tsx` | C | `git cat-file -e origin/main:src/components/feedback/ProgressIndicator.tsx` falhou | garimpar |
| G10626 | `src/components/feedback/RatingFeedback.tsx` | C | `git cat-file -e origin/main:src/components/feedback/RatingFeedback.tsx` falhou | garimpar |
| G10627 | `src/components/feedback/SmartNotification.tsx` | C | `git cat-file -e origin/main:src/components/feedback/SmartNotification.tsx` falhou | garimpar |
| G10628 | `src/components/feedback/SuccessAnimation.tsx` | C | `git cat-file -e origin/main:src/components/feedback/SuccessAnimation.tsx` falhou | garimpar |
| G10629 | `src/components/feedback/UndoToast.tsx` | C | `git cat-file -e origin/main:src/components/feedback/UndoToast.tsx` falhou | garimpar |
| G10630 | `src/components/feedback/index.ts` | C | `git cat-file -e origin/main:src/components/feedback/index.ts` falhou | garimpar |
| G10631 | `src/components/files/FileList.tsx` | C | `git cat-file -e origin/main:src/components/files/FileList.tsx` falhou | garimpar |
| G10632 | `src/components/files/index.ts` | C | `git cat-file -e origin/main:src/components/files/index.ts` falhou | garimpar |
| G10633 | `src/components/filters/FilterComponents.tsx` | C | `git cat-file -e origin/main:src/components/filters/FilterComponents.tsx` falhou | garimpar |
| G10634 | `src/components/filters/SmartFilters.tsx` | C | `git cat-file -e origin/main:src/components/filters/SmartFilters.tsx` falhou | garimpar |
| G10635 | `src/components/filters/index.ts` | C | `git cat-file -e origin/main:src/components/filters/index.ts` falhou | garimpar |
| G10636 | `src/components/flows/FeedbackComponents.tsx` | C | `git cat-file -e origin/main:src/components/flows/FeedbackComponents.tsx` falhou | garimpar |
| G10637 | `src/components/flows/OnboardingFlow.tsx` | C | `git cat-file -e origin/main:src/components/flows/OnboardingFlow.tsx` falhou | garimpar |
| G10638 | `src/components/flows/StepIndicator.tsx` | C | `git cat-file -e origin/main:src/components/flows/StepIndicator.tsx` falhou | garimpar |
| G10639 | `src/components/flows/TooltipTour.tsx` | C | `git cat-file -e origin/main:src/components/flows/TooltipTour.tsx` falhou | garimpar |
| G10640 | `src/components/flows/WizardContainer.tsx` | C | `git cat-file -e origin/main:src/components/flows/WizardContainer.tsx` falhou | garimpar |
| G10641 | `src/components/flows/index.ts` | C | `git cat-file -e origin/main:src/components/flows/index.ts` falhou | garimpar |
| G10642 | `src/components/focus/FocusModeSettings.tsx` | C | `git cat-file -e origin/main:src/components/focus/FocusModeSettings.tsx` falhou | garimpar |
| G10643 | `src/components/focus/index.ts` | C | `git cat-file -e origin/main:src/components/focus/index.ts` falhou | garimpar |
| G10644 | `src/components/forms/AutoSaveIndicator.tsx` | C | `git cat-file -e origin/main:src/components/forms/AutoSaveIndicator.tsx` falhou | garimpar |
| G10645 | `src/components/forms/DatePickerField.tsx` | C | `git cat-file -e origin/main:src/components/forms/DatePickerField.tsx` falhou | garimpar |
| G10646 | `src/components/forms/DateRangePicker.tsx` | C | `git cat-file -e origin/main:src/components/forms/DateRangePicker.tsx` falhou | garimpar |
| G10647 | `src/components/forms/DynamicForm.tsx` | C | `git cat-file -e origin/main:src/components/forms/DynamicForm.tsx` falhou | garimpar |
| G10648 | `src/components/forms/FileUpload.tsx` | C | `git cat-file -e origin/main:src/components/forms/FileUpload.tsx` falhou | garimpar |
| G10649 | `src/components/forms/FileUploadZone.tsx` | C | `git cat-file -e origin/main:src/components/forms/FileUploadZone.tsx` falhou | garimpar |
| G10650 | `src/components/forms/FormField.tsx` | C | `git cat-file -e origin/main:src/components/forms/FormField.tsx` falhou | garimpar |
| G10651 | `src/components/forms/FormLayout.tsx` | C | `git cat-file -e origin/main:src/components/forms/FormLayout.tsx` falhou | garimpar |
| G10652 | `src/components/forms/MoneyInput.tsx` | C | `git cat-file -e origin/main:src/components/forms/MoneyInput.tsx` falhou | garimpar |
| G10653 | `src/components/forms/MultiSelect.tsx` | C | `git cat-file -e origin/main:src/components/forms/MultiSelect.tsx` falhou | garimpar |
| G10654 | `src/components/forms/MultiStepForm.tsx` | C | `git cat-file -e origin/main:src/components/forms/MultiStepForm.tsx` falhou | garimpar |
| G10655 | `src/components/forms/ProgressiveForm.tsx` | C | `git cat-file -e origin/main:src/components/forms/ProgressiveForm.tsx` falhou | garimpar |
| G10656 | `src/components/forms/SearchInput.tsx` | C | `git cat-file -e origin/main:src/components/forms/SearchInput.tsx` falhou | garimpar |
| G10657 | `src/components/forms/SelectField.tsx` | C | `git cat-file -e origin/main:src/components/forms/SelectField.tsx` falhou | garimpar |
| G10658 | `src/components/forms/TagInput.tsx` | C | `git cat-file -e origin/main:src/components/forms/TagInput.tsx` falhou | garimpar |
| G10659 | `src/components/forms/index.ts` | C | `git cat-file -e origin/main:src/components/forms/index.ts` falhou | garimpar |
| G10660 | `src/components/gamification/AchievementCard.tsx` | C | `git cat-file -e origin/main:src/components/gamification/AchievementCard.tsx` falhou | garimpar |
| G10661 | `src/components/gamification/BadgeDisplay.tsx` | C | `git cat-file -e origin/main:src/components/gamification/BadgeDisplay.tsx` falhou | garimpar |
| G10662 | `src/components/gamification/BadgesSystem.tsx` | C | `git cat-file -e origin/main:src/components/gamification/BadgesSystem.tsx` falhou | garimpar |
| G10663 | `src/components/gamification/CollaborativeMissionsCard.tsx` | C | `git cat-file -e origin/main:src/components/gamification/CollaborativeMissionsCard.tsx` falhou | garimpar |
| G10664 | `src/components/gamification/CompetitiveLeaderboard.tsx` | C | `git cat-file -e origin/main:src/components/gamification/CompetitiveLeaderboard.tsx` falhou | garimpar |
| G10665 | `src/components/gamification/EnhancedCelebration.tsx` | C | `git cat-file -e origin/main:src/components/gamification/EnhancedCelebration.tsx` falhou | garimpar |
| G10666 | `src/components/gamification/EpicXPToast.tsx` | C | `git cat-file -e origin/main:src/components/gamification/EpicXPToast.tsx` falhou | garimpar |
| G10667 | `src/components/gamification/FlashSalesBanner.tsx` | C | `git cat-file -e origin/main:src/components/gamification/FlashSalesBanner.tsx` falhou | garimpar |
| G10668 | `src/components/gamification/GamificationComparativeChart.tsx` | C | `git cat-file -e origin/main:src/components/gamification/GamificationComparativeChart.tsx` falhou | garimpar |
| G10669 | `src/components/gamification/GamificationExportButton.tsx` | C | `git cat-file -e origin/main:src/components/gamification/GamificationExportButton.tsx` falhou | garimpar |
| G10670 | `src/components/gamification/GamificationProfileModal.tsx` | C | `git cat-file -e origin/main:src/components/gamification/GamificationProfileModal.tsx` falhou | garimpar |
| G10671 | `src/components/gamification/LeaderboardCard.tsx` | C | `git cat-file -e origin/main:src/components/gamification/LeaderboardCard.tsx` falhou | garimpar |
| G10672 | `src/components/gamification/PointsDisplay.tsx` | C | `git cat-file -e origin/main:src/components/gamification/PointsDisplay.tsx` falhou | garimpar |
| G10673 | `src/components/gamification/ProgressRing.tsx` | C | `git cat-file -e origin/main:src/components/gamification/ProgressRing.tsx` falhou | garimpar |
| G10674 | `src/components/gamification/RealtimeXPRanking.tsx` | C | `git cat-file -e origin/main:src/components/gamification/RealtimeXPRanking.tsx` falhou | garimpar |
| G10675 | `src/components/gamification/RewardsMarketplaceCard.tsx` | C | `git cat-file -e origin/main:src/components/gamification/RewardsMarketplaceCard.tsx` falhou | garimpar |
| G10676 | `src/components/gamification/RoleFilteredLeaderboard.tsx` | C | `git cat-file -e origin/main:src/components/gamification/RoleFilteredLeaderboard.tsx` falhou | garimpar |
| G10677 | `src/components/gamification/SalesTestButton.tsx` | C | `git cat-file -e origin/main:src/components/gamification/SalesTestButton.tsx` falhou | garimpar |
| G10678 | `src/components/gamification/SeasonalEventBanner.tsx` | C | `git cat-file -e origin/main:src/components/gamification/SeasonalEventBanner.tsx` falhou | garimpar |
| G10679 | `src/components/gamification/SeasonalTournamentsCard.tsx` | C | `git cat-file -e origin/main:src/components/gamification/SeasonalTournamentsCard.tsx` falhou | garimpar |
| G10680 | `src/components/gamification/StreakCounter.tsx` | C | `git cat-file -e origin/main:src/components/gamification/StreakCounter.tsx` falhou | garimpar |
| G10681 | `src/components/gamification/StreakFlame.tsx` | C | `git cat-file -e origin/main:src/components/gamification/StreakFlame.tsx` falhou | garimpar |
| G10682 | `src/components/gamification/VictoryCelebration.tsx` | C | `git cat-file -e origin/main:src/components/gamification/VictoryCelebration.tsx` falhou | garimpar |
| G10683 | `src/components/gamification/XPBar.tsx` | C | `git cat-file -e origin/main:src/components/gamification/XPBar.tsx` falhou | garimpar |
| G10684 | `src/components/gamification/XPEvolutionChart.tsx` | C | `git cat-file -e origin/main:src/components/gamification/XPEvolutionChart.tsx` falhou | garimpar |
| G10685 | `src/components/gamification/XPMiniWidget.tsx` | C | `git cat-file -e origin/main:src/components/gamification/XPMiniWidget.tsx` falhou | garimpar |
| G10686 | `src/components/gamification/XPRankingRow.tsx` | C | `git cat-file -e origin/main:src/components/gamification/XPRankingRow.tsx` falhou | garimpar |
| G10687 | `src/components/gamification/index.ts` | C | `git cat-file -e origin/main:src/components/gamification/index.ts` falhou | garimpar |
| G10688 | `src/components/goals/GoalTracker.tsx` | C | `git cat-file -e origin/main:src/components/goals/GoalTracker.tsx` falhou | garimpar |
| G10689 | `src/components/goals/index.ts` | C | `git cat-file -e origin/main:src/components/goals/index.ts` falhou | garimpar |
| G10690 | `src/components/heatmap/HeatmapCalendar.tsx` | C | `git cat-file -e origin/main:src/components/heatmap/HeatmapCalendar.tsx` falhou | garimpar |
| G10691 | `src/components/heatmap/index.ts` | C | `git cat-file -e origin/main:src/components/heatmap/index.ts` falhou | garimpar |
| G10692 | `src/components/import/ImportDropzone.tsx` | C | `git cat-file -e origin/main:src/components/import/ImportDropzone.tsx` falhou | garimpar |
| G10693 | `src/components/import/ImportWizard.tsx` | C | `git cat-file -e origin/main:src/components/import/ImportWizard.tsx` falhou | garimpar |
| G10694 | `src/components/import/index.ts` | C | `git cat-file -e origin/main:src/components/import/index.ts` falhou | garimpar |
| G10695 | `src/components/indicators/TrendIndicator.tsx` | C | `git cat-file -e origin/main:src/components/indicators/TrendIndicator.tsx` falhou | garimpar |
| G10696 | `src/components/indicators/index.ts` | C | `git cat-file -e origin/main:src/components/indicators/index.ts` falhou | garimpar |
| G10697 | `src/components/inputs/SmartInputs.tsx` | C | `git cat-file -e origin/main:src/components/inputs/SmartInputs.tsx` falhou | garimpar |
| G10698 | `src/components/inputs/index.ts` | C | `git cat-file -e origin/main:src/components/inputs/index.ts` falhou | garimpar |
| G10699 | `src/components/integrations/AutomationComponents.tsx` | C | `git cat-file -e origin/main:src/components/integrations/AutomationComponents.tsx` falhou | garimpar |
| G10700 | `src/components/integrations/IntegrationCard.tsx` | C | `git cat-file -e origin/main:src/components/integrations/IntegrationCard.tsx` falhou | garimpar |
| G10701 | `src/components/integrations/SyncComponents.tsx` | C | `git cat-file -e origin/main:src/components/integrations/SyncComponents.tsx` falhou | garimpar |
| G10702 | `src/components/integrations/index.ts` | C | `git cat-file -e origin/main:src/components/integrations/index.ts` falhou | garimpar |
| G10703 | `src/components/interactive/InteractiveElements.tsx` | C | `git cat-file -e origin/main:src/components/interactive/InteractiveElements.tsx` falhou | garimpar |
| G10704 | `src/components/interactive/index.ts` | C | `git cat-file -e origin/main:src/components/interactive/index.ts` falhou | garimpar |
| G10705 | `src/components/keyboard/CommandPalette.tsx` | C | `git cat-file -e origin/main:src/components/keyboard/CommandPalette.tsx` falhou | garimpar |
| G10706 | `src/components/keyboard/KeyboardShortcuts.tsx` | C | `git cat-file -e origin/main:src/components/keyboard/KeyboardShortcuts.tsx` falhou | garimpar |
| G10707 | `src/components/keyboard/index.ts` | C | `git cat-file -e origin/main:src/components/keyboard/index.ts` falhou | garimpar |
| G10708 | `src/components/kpi/KPICard.tsx` | C | `git cat-file -e origin/main:src/components/kpi/KPICard.tsx` falhou | garimpar |
| G10709 | `src/components/kpi/index.ts` | C | `git cat-file -e origin/main:src/components/kpi/index.ts` falhou | garimpar |
| G10710 | `src/components/layout/AppSidebar.tsx` | C | `git cat-file -e origin/main:src/components/layout/AppSidebar.tsx` falhou | garimpar |
| G10711 | `src/components/layout/DesktopTopBar.tsx` | C | `git cat-file -e origin/main:src/components/layout/DesktopTopBar.tsx` falhou | garimpar |
| G10712 | `src/components/layout/GlobalSearch.tsx` | C | `git cat-file -e origin/main:src/components/layout/GlobalSearch.tsx` falhou | garimpar |
| G10713 | `src/components/layout/LanguageToggle.tsx` | C | `git cat-file -e origin/main:src/components/layout/LanguageToggle.tsx` falhou | garimpar |
| G10714 | `src/components/layout/LayoutComponents.tsx` | C | `git cat-file -e origin/main:src/components/layout/LayoutComponents.tsx` falhou | garimpar |
| G10715 | `src/components/layout/LayoutRealtimeEffects.tsx` | C | `git cat-file -e origin/main:src/components/layout/LayoutRealtimeEffects.tsx` falhou | garimpar |
| G10716 | `src/components/layout/MainLayout.tsx` | C | `git cat-file -e origin/main:src/components/layout/MainLayout.tsx` falhou | garimpar |
| G10717 | `src/components/layout/NotificationPopover.tsx` | C | `git cat-file -e origin/main:src/components/layout/NotificationPopover.tsx` falhou | garimpar |
| G10718 | `src/components/layout/RoleAwareSidebar.tsx` | C | `git cat-file -e origin/main:src/components/layout/RoleAwareSidebar.tsx` falhou | garimpar |
| G10719 | `src/components/layout/SearchTrigger.tsx` | C | `git cat-file -e origin/main:src/components/layout/SearchTrigger.tsx` falhou | garimpar |
| G10720 | `src/components/layout/SidebarXPBar.tsx` | C | `git cat-file -e origin/main:src/components/layout/SidebarXPBar.tsx` falhou | garimpar |
| G10721 | `src/components/layout/SlideOverPanel.tsx` | C | `git cat-file -e origin/main:src/components/layout/SlideOverPanel.tsx` falhou | garimpar |
| G10722 | `src/components/layout/SystemHealthBadge.tsx` | C | `git cat-file -e origin/main:src/components/layout/SystemHealthBadge.tsx` falhou | garimpar |
| G10723 | `src/components/layout/ThemeToggle.tsx` | C | `git cat-file -e origin/main:src/components/layout/ThemeToggle.tsx` falhou | garimpar |
| G10724 | `src/components/layout/UserRoleBadge.tsx` | C | `git cat-file -e origin/main:src/components/layout/UserRoleBadge.tsx` falhou | garimpar |
| G10725 | `src/components/layout/index.ts` | C | `git cat-file -e origin/main:src/components/layout/index.ts` falhou | garimpar |
| G10726 | `src/components/lazy/LazyComponent.tsx` | C | `git cat-file -e origin/main:src/components/lazy/LazyComponent.tsx` falhou | garimpar |
| G10727 | `src/components/lazy/index.ts` | C | `git cat-file -e origin/main:src/components/lazy/index.ts` falhou | garimpar |
| G10728 | `src/components/leads/LeadsToolbar.tsx` | C | `git cat-file -e origin/main:src/components/leads/LeadsToolbar.tsx` falhou | garimpar |
| G10729 | `src/components/lgpd/ConsentBanner.tsx` | C | `git cat-file -e origin/main:src/components/lgpd/ConsentBanner.tsx` falhou | garimpar |
| G10730 | `src/components/list/EditableList.tsx` | C | `git cat-file -e origin/main:src/components/list/EditableList.tsx` falhou | garimpar |
| G10731 | `src/components/list/index.ts` | C | `git cat-file -e origin/main:src/components/list/index.ts` falhou | garimpar |
| G10732 | `src/components/loading/LoadingComponents.tsx` | C | `git cat-file -e origin/main:src/components/loading/LoadingComponents.tsx` falhou | garimpar |
| G10733 | `src/components/loading/PageSkeleton.tsx` | C | `git cat-file -e origin/main:src/components/loading/PageSkeleton.tsx` falhou | garimpar |
| G10734 | `src/components/loading/index.ts` | C | `git cat-file -e origin/main:src/components/loading/index.ts` falhou | garimpar |
| G10735 | `src/components/map/index.ts` | C | `git cat-file -e origin/main:src/components/map/index.ts` falhou | garimpar |
| G10736 | `src/components/marketing/MarketingComponents.tsx` | C | `git cat-file -e origin/main:src/components/marketing/MarketingComponents.tsx` falhou | garimpar |
| G10737 | `src/components/marketing/index.ts` | C | `git cat-file -e origin/main:src/components/marketing/index.ts` falhou | garimpar |
| G10738 | `src/components/messages/MessageComponents.tsx` | C | `git cat-file -e origin/main:src/components/messages/MessageComponents.tsx` falhou | garimpar |
| G10739 | `src/components/messages/index.ts` | C | `git cat-file -e origin/main:src/components/messages/index.ts` falhou | garimpar |
| G10740 | `src/components/metrics/MetricDisplay.tsx` | C | `git cat-file -e origin/main:src/components/metrics/MetricDisplay.tsx` falhou | garimpar |
| G10741 | `src/components/metrics/index.ts` | C | `git cat-file -e origin/main:src/components/metrics/index.ts` falhou | garimpar |
| G10742 | `src/components/mobile/FloatingActionButton.tsx` | C | `git cat-file -e origin/main:src/components/mobile/FloatingActionButton.tsx` falhou | garimpar |
| G10743 | `src/components/mobile/MobileCardWrapper.tsx` | C | `git cat-file -e origin/main:src/components/mobile/MobileCardWrapper.tsx` falhou | garimpar |
| G10744 | `src/components/mobile/MobileGestures.tsx` | C | `git cat-file -e origin/main:src/components/mobile/MobileGestures.tsx` falhou | garimpar |
| G10745 | `src/components/mobile/PullToRefresh.tsx` | C | `git cat-file -e origin/main:src/components/mobile/PullToRefresh.tsx` falhou | garimpar |
| G10746 | `src/components/mobile/QuickActionsSheet.tsx` | C | `git cat-file -e origin/main:src/components/mobile/QuickActionsSheet.tsx` falhou | garimpar |
| G10747 | `src/components/mobile/ResponsiveDialog.tsx` | C | `git cat-file -e origin/main:src/components/mobile/ResponsiveDialog.tsx` falhou | garimpar |
| G10748 | `src/components/mobile/ResponsiveTable.tsx` | C | `git cat-file -e origin/main:src/components/mobile/ResponsiveTable.tsx` falhou | garimpar |
| G10749 | `src/components/mobile/SwipeableCard.tsx` | C | `git cat-file -e origin/main:src/components/mobile/SwipeableCard.tsx` falhou | garimpar |
| G10750 | `src/components/mobile/TouchFeedback.tsx` | C | `git cat-file -e origin/main:src/components/mobile/TouchFeedback.tsx` falhou | garimpar |
| G10751 | `src/components/mobile/index.ts` | C | `git cat-file -e origin/main:src/components/mobile/index.ts` falhou | garimpar |
| G10752 | `src/components/modal/ModalComponents.tsx` | C | `git cat-file -e origin/main:src/components/modal/ModalComponents.tsx` falhou | garimpar |
| G10753 | `src/components/modal/index.ts` | C | `git cat-file -e origin/main:src/components/modal/index.ts` falhou | garimpar |
| G10754 | `src/components/molecules/NavItem.tsx` | C | `git cat-file -e origin/main:src/components/molecules/NavItem.tsx` falhou | garimpar |
| G10755 | `src/components/molecules/SlideOverPanel.tsx` | C | `git cat-file -e origin/main:src/components/molecules/SlideOverPanel.tsx` falhou | garimpar |
| G10756 | `src/components/molecules/StatCard.tsx` | C | `git cat-file -e origin/main:src/components/molecules/StatCard.tsx` falhou | garimpar |
| G10757 | `src/components/molecules/index.ts` | C | `git cat-file -e origin/main:src/components/molecules/index.ts` falhou | garimpar |
| G10758 | `src/components/navigation/Breadcrumb.tsx` | C | `git cat-file -e origin/main:src/components/navigation/Breadcrumb.tsx` falhou | garimpar |
| G10759 | `src/components/navigation/KeyboardShortcuts.test.tsx` | C | `git cat-file -e origin/main:src/components/navigation/KeyboardShortcuts.test.tsx` falhou | garimpar |
| G10760 | `src/components/navigation/KeyboardShortcuts.tsx` | C | `git cat-file -e origin/main:src/components/navigation/KeyboardShortcuts.tsx` falhou | garimpar |
| G10761 | `src/components/navigation/PageTransition.tsx` | C | `git cat-file -e origin/main:src/components/navigation/PageTransition.tsx` falhou | garimpar |
| G10762 | `src/components/network/OfflineBanner.tsx` | C | `git cat-file -e origin/main:src/components/network/OfflineBanner.tsx` falhou | garimpar |
| G10763 | `src/components/network/OfflineIndicator.tsx` | C | `git cat-file -e origin/main:src/components/network/OfflineIndicator.tsx` falhou | garimpar |
| G10764 | `src/components/network/index.ts` | C | `git cat-file -e origin/main:src/components/network/index.ts` falhou | garimpar |
| G10765 | `src/components/notifications/InAppAlert.tsx` | C | `git cat-file -e origin/main:src/components/notifications/InAppAlert.tsx` falhou | garimpar |
| G10766 | `src/components/notifications/NotificationDropdown.tsx` | C | `git cat-file -e origin/main:src/components/notifications/NotificationDropdown.tsx` falhou | garimpar |
| G10767 | `src/components/notifications/NotificationList.tsx` | C | `git cat-file -e origin/main:src/components/notifications/NotificationList.tsx` falhou | garimpar |
| G10768 | `src/components/notifications/ToastNotification.tsx` | C | `git cat-file -e origin/main:src/components/notifications/ToastNotification.tsx` falhou | garimpar |
| G10769 | `src/components/onboarding/ContextualTooltip.tsx` | C | `git cat-file -e origin/main:src/components/onboarding/ContextualTooltip.tsx` falhou | garimpar |
| G10770 | `src/components/onboarding/FeatureTip.tsx` | C | `git cat-file -e origin/main:src/components/onboarding/FeatureTip.tsx` falhou | garimpar |
| G10771 | `src/components/onboarding/InteractiveTour.tsx` | C | `git cat-file -e origin/main:src/components/onboarding/InteractiveTour.tsx` falhou | garimpar |
| G10772 | `src/components/onboarding/OnboardingFlow.tsx` | C | `git cat-file -e origin/main:src/components/onboarding/OnboardingFlow.tsx` falhou | garimpar |
| G10773 | `src/components/onboarding/OnboardingWizard.tsx` | C | `git cat-file -e origin/main:src/components/onboarding/OnboardingWizard.tsx` falhou | garimpar |
| G10774 | `src/components/onboarding/ProductTour.tsx` | C | `git cat-file -e origin/main:src/components/onboarding/ProductTour.tsx` falhou | garimpar |
| G10775 | `src/components/onboarding/WhatsNewModal.tsx` | C | `git cat-file -e origin/main:src/components/onboarding/WhatsNewModal.tsx` falhou | garimpar |
| G10776 | `src/components/onboarding/index.ts` | C | `git cat-file -e origin/main:src/components/onboarding/index.ts` falhou | garimpar |
| G10777 | `src/components/order-tracking/TrackTimeline.tsx` | C | `git cat-file -e origin/main:src/components/order-tracking/TrackTimeline.tsx` falhou | garimpar |
| G10778 | `src/components/organisms/index.ts` | C | `git cat-file -e origin/main:src/components/organisms/index.ts` falhou | garimpar |
| G10779 | `src/components/pagination/PaginationControls.tsx` | C | `git cat-file -e origin/main:src/components/pagination/PaginationControls.tsx` falhou | garimpar |
| G10780 | `src/components/pagination/index.ts` | C | `git cat-file -e origin/main:src/components/pagination/index.ts` falhou | garimpar |
| G10781 | `src/components/performance/LazyImage.tsx` | C | `git cat-file -e origin/main:src/components/performance/LazyImage.tsx` falhou | garimpar |
| G10782 | `src/components/performance/VirtualizedList.tsx` | C | `git cat-file -e origin/main:src/components/performance/VirtualizedList.tsx` falhou | garimpar |
| G10783 | `src/components/performance/index.ts` | C | `git cat-file -e origin/main:src/components/performance/index.ts` falhou | garimpar |
| G10784 | `src/components/pipeline/AIEmailWriter.tsx` | C | `git cat-file -e origin/main:src/components/pipeline/AIEmailWriter.tsx` falhou | garimpar |
| G10785 | `src/components/pipeline/DealAutoSummary.tsx` | C | `git cat-file -e origin/main:src/components/pipeline/DealAutoSummary.tsx` falhou | garimpar |
| G10786 | `src/components/pipeline/ExplainableWinProbability.tsx` | C | `git cat-file -e origin/main:src/components/pipeline/ExplainableWinProbability.tsx` falhou | garimpar |
| G10787 | `src/components/pipeline/QuickActions.tsx` | C | `git cat-file -e origin/main:src/components/pipeline/QuickActions.tsx` falhou | garimpar |
| G10788 | `src/components/pipeline/SLAIndicator.tsx` | C | `git cat-file -e origin/main:src/components/pipeline/SLAIndicator.tsx` falhou | garimpar |
| G10789 | `src/components/pipeline/StageColumn.tsx` | C | `git cat-file -e origin/main:src/components/pipeline/StageColumn.tsx` falhou | garimpar |
| G10790 | `src/components/pipeline/index.ts` | C | `git cat-file -e origin/main:src/components/pipeline/index.ts` falhou | garimpar |
| G10791 | `src/components/playbooks/DealPlaybookChecklist.tsx` | C | `git cat-file -e origin/main:src/components/playbooks/DealPlaybookChecklist.tsx` falhou | garimpar |
| G10792 | `src/components/playbooks/index.ts` | C | `git cat-file -e origin/main:src/components/playbooks/index.ts` falhou | garimpar |
| G10793 | `src/components/portfolio/index.ts` | C | `git cat-file -e origin/main:src/components/portfolio/index.ts` falhou | garimpar |
| G10794 | `src/components/products/InventoryCard.tsx` | C | `git cat-file -e origin/main:src/components/products/InventoryCard.tsx` falhou | garimpar |
| G10795 | `src/components/products/ProductCard.tsx` | C | `git cat-file -e origin/main:src/components/products/ProductCard.tsx` falhou | garimpar |
| G10796 | `src/components/products/index.ts` | C | `git cat-file -e origin/main:src/components/products/index.ts` falhou | garimpar |
| G10797 | `src/components/profile/ProfilePerformanceCard.tsx` | C | `git cat-file -e origin/main:src/components/profile/ProfilePerformanceCard.tsx` falhou | garimpar |
| G10798 | `src/components/progress/AnimatedProgress.tsx` | C | `git cat-file -e origin/main:src/components/progress/AnimatedProgress.tsx` falhou | garimpar |
| G10799 | `src/components/progress/ProgressComponents.tsx` | C | `git cat-file -e origin/main:src/components/progress/ProgressComponents.tsx` falhou | garimpar |
| G10800 | `src/components/progress/index.ts` | C | `git cat-file -e origin/main:src/components/progress/index.ts` falhou | garimpar |
| G10801 | `src/components/pwa/InstallPrompt.tsx` | C | `git cat-file -e origin/main:src/components/pwa/InstallPrompt.tsx` falhou | garimpar |
| G10802 | `src/components/pwa/OfflineIndicator.tsx` | C | `git cat-file -e origin/main:src/components/pwa/OfflineIndicator.tsx` falhou | garimpar |
| G10803 | `src/components/pwa/PWAComponents.tsx` | C | `git cat-file -e origin/main:src/components/pwa/PWAComponents.tsx` falhou | garimpar |
| G10804 | `src/components/pwa/UpdatePrompt.tsx` | C | `git cat-file -e origin/main:src/components/pwa/UpdatePrompt.tsx` falhou | garimpar |
| G10805 | `src/components/pwa/index.ts` | C | `git cat-file -e origin/main:src/components/pwa/index.ts` falhou | garimpar |
| G10806 | `src/components/quotes/index.ts` | C | `git cat-file -e origin/main:src/components/quotes/index.ts` falhou | garimpar |
| G10807 | `src/components/race/MiniMap.tsx` | C | `git cat-file -e origin/main:src/components/race/MiniMap.tsx` falhou | garimpar |
| G10808 | `src/components/race/ProportionalFireworks.tsx` | C | `git cat-file -e origin/main:src/components/race/ProportionalFireworks.tsx` falhou | garimpar |
| G10809 | `src/components/race/RaceAchievementShareCard.tsx` | C | `git cat-file -e origin/main:src/components/race/RaceAchievementShareCard.tsx` falhou | garimpar |
| G10810 | `src/components/race/RaceSidebarSkeleton.tsx` | C | `git cat-file -e origin/main:src/components/race/RaceSidebarSkeleton.tsx` falhou | garimpar |
| G10811 | `src/components/race/SeasonReplayModal.tsx` | C | `git cat-file -e origin/main:src/components/race/SeasonReplayModal.tsx` falhou | garimpar |
| G10812 | `src/components/race/__tests__/CarPresetCard.test.tsx` | C | `git cat-file -e origin/main:src/components/race/__tests__/CarPresetCard.test.tsx` falhou | garimpar |
| G10813 | `src/components/race/__tests__/CheckeredFlag.test.tsx` | C | `git cat-file -e origin/main:src/components/race/__tests__/CheckeredFlag.test.tsx` falhou | garimpar |
| G10814 | `src/components/race/__tests__/leaderboardSort.test.ts` | C | `git cat-file -e origin/main:src/components/race/__tests__/leaderboardSort.test.ts` falhou | garimpar |
| G10815 | `src/components/race/__tests__/raceColors.test.ts` | C | `git cat-file -e origin/main:src/components/race/__tests__/raceColors.test.ts` falhou | garimpar |
| G10816 | `src/components/race/__tests__/raceFormatters.test.ts` | C | `git cat-file -e origin/main:src/components/race/__tests__/raceFormatters.test.ts` falhou | garimpar |
| G10817 | `src/components/race/track/TrackSky.tsx` | C | `git cat-file -e origin/main:src/components/race/track/TrackSky.tsx` falhou | garimpar |
| G10818 | `src/components/ranking/RankingList.tsx` | C | `git cat-file -e origin/main:src/components/ranking/RankingList.tsx` falhou | garimpar |
| G10819 | `src/components/ranking/index.ts` | C | `git cat-file -e origin/main:src/components/ranking/index.ts` falhou | garimpar |
| G10820 | `src/components/reports/ReportBuilder.tsx` | C | `git cat-file -e origin/main:src/components/reports/ReportBuilder.tsx` falhou | garimpar |
| G10821 | `src/components/reports/index.ts` | C | `git cat-file -e origin/main:src/components/reports/index.ts` falhou | garimpar |
| G10822 | `src/components/revenue-intelligence/calibration/CalibrationFlagDistribution.tsx` | C | `git cat-file -e origin/main:src/components/revenue-intelligence/calibration/CalibrationFlagDistribution.tsx` falhou | garimpar |
| G10823 | `src/components/revenue-intelligence/calibration/CalibrationSummaryCard.tsx` | C | `git cat-file -e origin/main:src/components/revenue-intelligence/calibration/CalibrationSummaryCard.tsx` falhou | garimpar |
| G10824 | `src/components/revenue-intelligence/calibration/CalibratorBucketCurve.tsx` | C | `git cat-file -e origin/main:src/components/revenue-intelligence/calibration/CalibratorBucketCurve.tsx` falhou | garimpar |
| G10825 | `src/components/revenue-intelligence/calibration/CalibratorCurveChart.tsx` | C | `git cat-file -e origin/main:src/components/revenue-intelligence/calibration/CalibratorCurveChart.tsx` falhou | garimpar |
| G10826 | `src/components/revenue-intelligence/calibration/OverconfidentDealsTable.tsx` | C | `git cat-file -e origin/main:src/components/revenue-intelligence/calibration/OverconfidentDealsTable.tsx` falhou | garimpar |
| G10827 | `src/components/revenue-intelligence/calibration/WinProbabilityCalibratorPanel.tsx` | C | `git cat-file -e origin/main:src/components/revenue-intelligence/calibration/WinProbabilityCalibratorPanel.tsx` falhou | garimpar |
| G10828 | `src/components/revenue-intelligence/calibration/calibratorHelpers.ts` | C | `git cat-file -e origin/main:src/components/revenue-intelligence/calibration/calibratorHelpers.ts` falhou | garimpar |
| G10829 | `src/components/sales/DealCopilot.tsx` | C | `git cat-file -e origin/main:src/components/sales/DealCopilot.tsx` falhou | garimpar |
| G10830 | `src/components/sales/DealRiskIndicator.tsx` | C | `git cat-file -e origin/main:src/components/sales/DealRiskIndicator.tsx` falhou | garimpar |
| G10831 | `src/components/sales/ProposalGenerator.tsx` | C | `git cat-file -e origin/main:src/components/sales/ProposalGenerator.tsx` falhou | garimpar |
| G10832 | `src/components/sales/SalesPlaybook.tsx` | C | `git cat-file -e origin/main:src/components/sales/SalesPlaybook.tsx` falhou | garimpar |
| G10833 | `src/components/sales/index.ts` | C | `git cat-file -e origin/main:src/components/sales/index.ts` falhou | garimpar |
| G10834 | `src/components/scroll/ScrollProgress.tsx` | C | `git cat-file -e origin/main:src/components/scroll/ScrollProgress.tsx` falhou | garimpar |
| G10835 | `src/components/scroll/index.ts` | C | `git cat-file -e origin/main:src/components/scroll/index.ts` falhou | garimpar |
| G10836 | `src/components/sdr/index.ts` | C | `git cat-file -e origin/main:src/components/sdr/index.ts` falhou | garimpar |
| G10837 | `src/components/search/GlobalSearch.tsx` | C | `git cat-file -e origin/main:src/components/search/GlobalSearch.tsx` falhou | garimpar |
| G10838 | `src/components/search/KeyboardShortcuts.tsx` | C | `git cat-file -e origin/main:src/components/search/KeyboardShortcuts.tsx` falhou | garimpar |
| G10839 | `src/components/search/index.ts` | C | `git cat-file -e origin/main:src/components/search/index.ts` falhou | garimpar |
| G10840 | `src/components/security/GeoBlockingMap.tsx` | C | `git cat-file -e origin/main:src/components/security/GeoBlockingMap.tsx` falhou | garimpar |
| G10841 | `src/components/security/IPWhitelistPanel.tsx` | C | `git cat-file -e origin/main:src/components/security/IPWhitelistPanel.tsx` falhou | garimpar |
| G10842 | `src/components/security/RoleManager.tsx` | C | `git cat-file -e origin/main:src/components/security/RoleManager.tsx` falhou | garimpar |
| G10843 | `src/components/security/index.ts` | C | `git cat-file -e origin/main:src/components/security/index.ts` falhou | garimpar |
| G10844 | `src/components/select/SmartSelect.tsx` | C | `git cat-file -e origin/main:src/components/select/SmartSelect.tsx` falhou | garimpar |
| G10845 | `src/components/select/index.ts` | C | `git cat-file -e origin/main:src/components/select/index.ts` falhou | garimpar |
| G10846 | `src/components/selection/SelectionComponents.tsx` | C | `git cat-file -e origin/main:src/components/selection/SelectionComponents.tsx` falhou | garimpar |
| G10847 | `src/components/selection/index.ts` | C | `git cat-file -e origin/main:src/components/selection/index.ts` falhou | garimpar |
| G10848 | `src/components/settings/SecurityAlertSoundSettings.tsx` | C | `git cat-file -e origin/main:src/components/settings/SecurityAlertSoundSettings.tsx` falhou | garimpar |
| G10849 | `src/components/settings/SettingsPanel.tsx` | C | `git cat-file -e origin/main:src/components/settings/SettingsPanel.tsx` falhou | garimpar |
| G10850 | `src/components/settings/index.ts` | C | `git cat-file -e origin/main:src/components/settings/index.ts` falhou | garimpar |
| G10851 | `src/components/shared/AdvancedFilters.tsx` | C | `git cat-file -e origin/main:src/components/shared/AdvancedFilters.tsx` falhou | garimpar |
| G10852 | `src/components/shared/AdvancedSearch.tsx` | C | `git cat-file -e origin/main:src/components/shared/AdvancedSearch.tsx` falhou | garimpar |
| G10853 | `src/components/shared/AlertModal.tsx` | C | `git cat-file -e origin/main:src/components/shared/AlertModal.tsx` falhou | garimpar |
| G10854 | `src/components/shared/AnimatedCounter.tsx` | C | `git cat-file -e origin/main:src/components/shared/AnimatedCounter.tsx` falhou | garimpar |
| G10855 | `src/components/shared/Avatar.tsx` | C | `git cat-file -e origin/main:src/components/shared/Avatar.tsx` falhou | garimpar |
| G10856 | `src/components/shared/Badge.tsx` | C | `git cat-file -e origin/main:src/components/shared/Badge.tsx` falhou | garimpar |
| G10857 | `src/components/shared/Breadcrumb.tsx` | C | `git cat-file -e origin/main:src/components/shared/Breadcrumb.tsx` falhou | garimpar |
| G10858 | `src/components/shared/BulkActions.tsx` | C | `git cat-file -e origin/main:src/components/shared/BulkActions.tsx` falhou | garimpar |
| G10859 | `src/components/shared/BulkActionsToolbar.tsx` | C | `git cat-file -e origin/main:src/components/shared/BulkActionsToolbar.tsx` falhou | garimpar |
| G10860 | `src/components/shared/BuscaAvancada.tsx` | C | `git cat-file -e origin/main:src/components/shared/BuscaAvancada.tsx` falhou | garimpar |
| G10861 | `src/components/shared/CSVImporter.tsx` | C | `git cat-file -e origin/main:src/components/shared/CSVImporter.tsx` falhou | garimpar |
| G10862 | `src/components/shared/Chip.tsx` | C | `git cat-file -e origin/main:src/components/shared/Chip.tsx` falhou | garimpar |
| G10863 | `src/components/shared/ColumnVisibility.tsx` | C | `git cat-file -e origin/main:src/components/shared/ColumnVisibility.tsx` falhou | garimpar |
| G10864 | `src/components/shared/ConfirmDialog.tsx` | C | `git cat-file -e origin/main:src/components/shared/ConfirmDialog.tsx` falhou | garimpar |
| G10865 | `src/components/shared/ConfirmModal.tsx` | C | `git cat-file -e origin/main:src/components/shared/ConfirmModal.tsx` falhou | garimpar |
| G10866 | `src/components/shared/ContextMenu.tsx` | C | `git cat-file -e origin/main:src/components/shared/ContextMenu.tsx` falhou | garimpar |
| G10867 | `src/components/shared/DataGrid.tsx` | C | `git cat-file -e origin/main:src/components/shared/DataGrid.tsx` falhou | garimpar |
| G10868 | `src/components/shared/DataList.tsx` | C | `git cat-file -e origin/main:src/components/shared/DataList.tsx` falhou | garimpar |
| G10869 | `src/components/shared/DataTable.tsx` | C | `git cat-file -e origin/main:src/components/shared/DataTable.tsx` falhou | garimpar |
| G10870 | `src/components/shared/Divider.tsx` | C | `git cat-file -e origin/main:src/components/shared/Divider.tsx` falhou | garimpar |
| G10871 | `src/components/shared/Drawer.tsx` | C | `git cat-file -e origin/main:src/components/shared/Drawer.tsx` falhou | garimpar |
| G10872 | `src/components/shared/EmptyStateActivities.tsx` | C | `git cat-file -e origin/main:src/components/shared/EmptyStateActivities.tsx` falhou | garimpar |
| G10873 | `src/components/shared/EmptyStateClients.tsx` | C | `git cat-file -e origin/main:src/components/shared/EmptyStateClients.tsx` falhou | garimpar |
| G10874 | `src/components/shared/EmptyStateNotifications.tsx` | C | `git cat-file -e origin/main:src/components/shared/EmptyStateNotifications.tsx` falhou | garimpar |
| G10875 | `src/components/shared/EmptyStatePipeline.tsx` | C | `git cat-file -e origin/main:src/components/shared/EmptyStatePipeline.tsx` falhou | garimpar |
| G10876 | `src/components/shared/EmptyStateTasks.tsx` | C | `git cat-file -e origin/main:src/components/shared/EmptyStateTasks.tsx` falhou | garimpar |
| G10877 | `src/components/shared/EmptyStateTeams.tsx` | C | `git cat-file -e origin/main:src/components/shared/EmptyStateTeams.tsx` falhou | garimpar |
| G10878 | `src/components/shared/EmptyStatesAdvanced.tsx` | C | `git cat-file -e origin/main:src/components/shared/EmptyStatesAdvanced.tsx` falhou | garimpar |
| G10879 | `src/components/shared/ErrorBoundary.tsx` | C | `git cat-file -e origin/main:src/components/shared/ErrorBoundary.tsx` falhou | garimpar |
| G10880 | `src/components/shared/ErrorBoundaryFallback.tsx` | C | `git cat-file -e origin/main:src/components/shared/ErrorBoundaryFallback.tsx` falhou | garimpar |
| G10881 | `src/components/shared/ExportButton.tsx` | C | `git cat-file -e origin/main:src/components/shared/ExportButton.tsx` falhou | garimpar |
| G10882 | `src/components/shared/FilterableList.tsx` | C | `git cat-file -e origin/main:src/components/shared/FilterableList.tsx` falhou | garimpar |
| G10883 | `src/components/shared/FloatingActionButton.tsx` | C | `git cat-file -e origin/main:src/components/shared/FloatingActionButton.tsx` falhou | garimpar |
| G10884 | `src/components/shared/GroupedList.tsx` | C | `git cat-file -e origin/main:src/components/shared/GroupedList.tsx` falhou | garimpar |
| G10885 | `src/components/shared/HistoryPanel.tsx` | C | `git cat-file -e origin/main:src/components/shared/HistoryPanel.tsx` falhou | garimpar |
| G10886 | `src/components/shared/InfiniteScroll.tsx` | C | `git cat-file -e origin/main:src/components/shared/InfiniteScroll.tsx` falhou | garimpar |
| G10887 | `src/components/shared/LanguageSelector.tsx` | C | `git cat-file -e origin/main:src/components/shared/LanguageSelector.tsx` falhou | garimpar |
| G10888 | `src/components/shared/LoadingOverlay.tsx` | C | `git cat-file -e origin/main:src/components/shared/LoadingOverlay.tsx` falhou | garimpar |
| G10889 | `src/components/shared/LoadingSpinner.tsx` | C | `git cat-file -e origin/main:src/components/shared/LoadingSpinner.tsx` falhou | garimpar |
| G10890 | `src/components/shared/LoadingStates.tsx` | C | `git cat-file -e origin/main:src/components/shared/LoadingStates.tsx` falhou | garimpar |
| G10891 | `src/components/shared/NotificationCenter.tsx` | C | `git cat-file -e origin/main:src/components/shared/NotificationCenter.tsx` falhou | garimpar |
| G10892 | `src/components/shared/OfflineIndicator.tsx` | C | `git cat-file -e origin/main:src/components/shared/OfflineIndicator.tsx` falhou | garimpar |
| G10893 | `src/components/shared/OptimizedImage.tsx` | C | `git cat-file -e origin/main:src/components/shared/OptimizedImage.tsx` falhou | garimpar |
| G10894 | `src/components/shared/PaginatedList.tsx` | C | `git cat-file -e origin/main:src/components/shared/PaginatedList.tsx` falhou | garimpar |
| G10895 | `src/components/shared/Pagination.tsx` | C | `git cat-file -e origin/main:src/components/shared/Pagination.tsx` falhou | garimpar |
| G10896 | `src/components/shared/Popover.tsx` | C | `git cat-file -e origin/main:src/components/shared/Popover.tsx` falhou | garimpar |
| G10897 | `src/components/shared/Progress.tsx` | C | `git cat-file -e origin/main:src/components/shared/Progress.tsx` falhou | garimpar |
| G10898 | `src/components/shared/ProgressBar.tsx` | C | `git cat-file -e origin/main:src/components/shared/ProgressBar.tsx` falhou | garimpar |
| G10899 | `src/components/shared/QuickFilters.tsx` | C | `git cat-file -e origin/main:src/components/shared/QuickFilters.tsx` falhou | garimpar |
| G10900 | `src/components/shared/RadioGroup.tsx` | C | `git cat-file -e origin/main:src/components/shared/RadioGroup.tsx` falhou | garimpar |
| G10901 | `src/components/shared/Rating.tsx` | C | `git cat-file -e origin/main:src/components/shared/Rating.tsx` falhou | garimpar |
| G10902 | `src/components/shared/SavedFiltersDropdown.tsx` | C | `git cat-file -e origin/main:src/components/shared/SavedFiltersDropdown.tsx` falhou | garimpar |
| G10903 | `src/components/shared/SearchHighlight.tsx` | C | `git cat-file -e origin/main:src/components/shared/SearchHighlight.tsx` falhou | garimpar |
| G10904 | `src/components/shared/Sheet.tsx` | C | `git cat-file -e origin/main:src/components/shared/Sheet.tsx` falhou | garimpar |
| G10905 | `src/components/shared/Skeleton.tsx` | C | `git cat-file -e origin/main:src/components/shared/Skeleton.tsx` falhou | garimpar |
| G10906 | `src/components/shared/SkeletonLoaders.tsx` | C | `git cat-file -e origin/main:src/components/shared/SkeletonLoaders.tsx` falhou | garimpar |
| G10907 | `src/components/shared/SortableTable.tsx` | C | `git cat-file -e origin/main:src/components/shared/SortableTable.tsx` falhou | garimpar |
| G10908 | `src/components/shared/Spinner.tsx` | C | `git cat-file -e origin/main:src/components/shared/Spinner.tsx` falhou | garimpar |
| G10909 | `src/components/shared/StatsCard.tsx` | C | `git cat-file -e origin/main:src/components/shared/StatsCard.tsx` falhou | garimpar |
| G10910 | `src/components/shared/Switch.tsx` | C | `git cat-file -e origin/main:src/components/shared/Switch.tsx` falhou | garimpar |
| G10911 | `src/components/shared/TableSkeleton.tsx` | C | `git cat-file -e origin/main:src/components/shared/TableSkeleton.tsx` falhou | garimpar |
| G10912 | `src/components/shared/Tabs.tsx` | C | `git cat-file -e origin/main:src/components/shared/Tabs.tsx` falhou | garimpar |
| G10913 | `src/components/shared/Timeline.tsx` | C | `git cat-file -e origin/main:src/components/shared/Timeline.tsx` falhou | garimpar |
| G10914 | `src/components/shared/Tooltip.tsx` | C | `git cat-file -e origin/main:src/components/shared/Tooltip.tsx` falhou | garimpar |
| G10915 | `src/components/shared/VirtualList.tsx` | C | `git cat-file -e origin/main:src/components/shared/VirtualList.tsx` falhou | garimpar |
| G10916 | `src/components/shared/VirtualScrolling.tsx` | C | `git cat-file -e origin/main:src/components/shared/VirtualScrolling.tsx` falhou | garimpar |
| G10917 | `src/components/shared/VoiceControl.tsx` | C | `git cat-file -e origin/main:src/components/shared/VoiceControl.tsx` falhou | garimpar |
| G10918 | `src/components/shared/illustrations/EmptyStateIllustrations.tsx` | C | `git cat-file -e origin/main:src/components/shared/illustrations/EmptyStateIllustrations.tsx` falhou | garimpar |
| G10919 | `src/components/shared/illustrations/index.ts` | C | `git cat-file -e origin/main:src/components/shared/illustrations/index.ts` falhou | garimpar |
| G10920 | `src/components/shared/index.ts` | C | `git cat-file -e origin/main:src/components/shared/index.ts` falhou | garimpar |
| G10921 | `src/components/skeleton/SmartSkeleton.tsx` | C | `git cat-file -e origin/main:src/components/skeleton/SmartSkeleton.tsx` falhou | garimpar |
| G10922 | `src/components/skeleton/index.ts` | C | `git cat-file -e origin/main:src/components/skeleton/index.ts` falhou | garimpar |
| G10923 | `src/components/skeletons/ComparadorPrecosSkeleton.tsx` | C | `git cat-file -e origin/main:src/components/skeletons/ComparadorPrecosSkeleton.tsx` falhou | garimpar |
| G10924 | `src/components/skeletons/ComponentSkeletons.tsx` | C | `git cat-file -e origin/main:src/components/skeletons/ComponentSkeletons.tsx` falhou | garimpar |
| G10925 | `src/components/skeletons/DashboardSkeletons.tsx` | C | `git cat-file -e origin/main:src/components/skeletons/DashboardSkeletons.tsx` falhou | garimpar |
| G10926 | `src/components/skeletons/FornecedoresSkeleton.tsx` | C | `git cat-file -e origin/main:src/components/skeletons/FornecedoresSkeleton.tsx` falhou | garimpar |
| G10927 | `src/components/skeletons/index.ts` | C | `git cat-file -e origin/main:src/components/skeletons/index.ts` falhou | garimpar |
| G10928 | `src/components/status/StatusComponents.tsx` | C | `git cat-file -e origin/main:src/components/status/StatusComponents.tsx` falhou | garimpar |
| G10929 | `src/components/status/index.ts` | C | `git cat-file -e origin/main:src/components/status/index.ts` falhou | garimpar |
| G10930 | `src/components/stepper/Stepper.tsx` | C | `git cat-file -e origin/main:src/components/stepper/Stepper.tsx` falhou | garimpar |
| G10931 | `src/components/stepper/index.ts` | C | `git cat-file -e origin/main:src/components/stepper/index.ts` falhou | garimpar |
| G10932 | `src/components/suggestions/SmartSuggestions.tsx` | C | `git cat-file -e origin/main:src/components/suggestions/SmartSuggestions.tsx` falhou | garimpar |
| G10933 | `src/components/suggestions/index.ts` | C | `git cat-file -e origin/main:src/components/suggestions/index.ts` falhou | garimpar |
| G10934 | `src/components/table/DataTableToolbar.tsx` | C | `git cat-file -e origin/main:src/components/table/DataTableToolbar.tsx` falhou | garimpar |
| G10935 | `src/components/table/index.ts` | C | `git cat-file -e origin/main:src/components/table/index.ts` falhou | garimpar |
| G10936 | `src/components/tabs/TabComponents.tsx` | C | `git cat-file -e origin/main:src/components/tabs/TabComponents.tsx` falhou | garimpar |
| G10937 | `src/components/tabs/index.ts` | C | `git cat-file -e origin/main:src/components/tabs/index.ts` falhou | garimpar |
| G10938 | `src/components/tasks/TaskCard.tsx` | C | `git cat-file -e origin/main:src/components/tasks/TaskCard.tsx` falhou | garimpar |
| G10939 | `src/components/tasks/TaskListAdvanced.tsx` | C | `git cat-file -e origin/main:src/components/tasks/TaskListAdvanced.tsx` falhou | garimpar |
| G10940 | `src/components/tasks/index.ts` | C | `git cat-file -e origin/main:src/components/tasks/index.ts` falhou | garimpar |
| G10941 | `src/components/teams/MemberList.tsx` | C | `git cat-file -e origin/main:src/components/teams/MemberList.tsx` falhou | garimpar |
| G10942 | `src/components/teams/TeamPerformanceCard.tsx` | C | `git cat-file -e origin/main:src/components/teams/TeamPerformanceCard.tsx` falhou | garimpar |
| G10943 | `src/components/teams/TeamPerformanceDashboard.tsx` | C | `git cat-file -e origin/main:src/components/teams/TeamPerformanceDashboard.tsx` falhou | garimpar |
| G10944 | `src/components/teams/index.ts` | C | `git cat-file -e origin/main:src/components/teams/index.ts` falhou | garimpar |
| G10945 | `src/components/templates/EmailTemplates.tsx` | C | `git cat-file -e origin/main:src/components/templates/EmailTemplates.tsx` falhou | garimpar |
| G10946 | `src/components/templates/index.ts` | C | `git cat-file -e origin/main:src/components/templates/index.ts` falhou | garimpar |
| G10947 | `src/components/text/TextComponents.tsx` | C | `git cat-file -e origin/main:src/components/text/TextComponents.tsx` falhou | garimpar |
| G10948 | `src/components/text/index.ts` | C | `git cat-file -e origin/main:src/components/text/index.ts` falhou | garimpar |
| G10949 | `src/components/theme/ThemeComponents.tsx` | C | `git cat-file -e origin/main:src/components/theme/ThemeComponents.tsx` falhou | garimpar |
| G10950 | `src/components/theme/ThemeToggleWithSystem.tsx` | C | `git cat-file -e origin/main:src/components/theme/ThemeToggleWithSystem.tsx` falhou | garimpar |
| G10951 | `src/components/theme/index.ts` | C | `git cat-file -e origin/main:src/components/theme/index.ts` falhou | garimpar |
| G10952 | `src/components/timeline/Timeline.tsx` | C | `git cat-file -e origin/main:src/components/timeline/Timeline.tsx` falhou | garimpar |
| G10953 | `src/components/timeline/index.ts` | C | `git cat-file -e origin/main:src/components/timeline/index.ts` falhou | garimpar |
| G10954 | `src/components/tooltip/TooltipComponents.tsx` | C | `git cat-file -e origin/main:src/components/tooltip/TooltipComponents.tsx` falhou | garimpar |
| G10955 | `src/components/tooltip/index.ts` | C | `git cat-file -e origin/main:src/components/tooltip/index.ts` falhou | garimpar |
| G10956 | `src/components/tooltips/EducationalTooltips.tsx` | C | `git cat-file -e origin/main:src/components/tooltips/EducationalTooltips.tsx` falhou | garimpar |
| G10957 | `src/components/tooltips/index.ts` | C | `git cat-file -e origin/main:src/components/tooltips/index.ts` falhou | garimpar |
| G10958 | `src/components/transitions/MotionCard.tsx` | C | `git cat-file -e origin/main:src/components/transitions/MotionCard.tsx` falhou | garimpar |
| G10959 | `src/components/transitions/index.ts` | C | `git cat-file -e origin/main:src/components/transitions/index.ts` falhou | garimpar |
| G10960 | `src/components/ui/ErrorBoundary.tsx` | C | `git cat-file -e origin/main:src/components/ui/ErrorBoundary.tsx` falhou | garimpar |
| G10961 | `src/components/ui/Microinteractions.tsx` | C | `git cat-file -e origin/main:src/components/ui/Microinteractions.tsx` falhou | garimpar |
| G10962 | `src/components/ui/accordion.tsx` | C | `git cat-file -e origin/main:src/components/ui/accordion.tsx` falhou | garimpar |
| G10963 | `src/components/ui/animated-input.tsx` | C | `git cat-file -e origin/main:src/components/ui/animated-input.tsx` falhou | garimpar |
| G10964 | `src/components/ui/aspect-ratio.tsx` | C | `git cat-file -e origin/main:src/components/ui/aspect-ratio.tsx` falhou | garimpar |
| G10965 | `src/components/ui/carousel.tsx` | C | `git cat-file -e origin/main:src/components/ui/carousel.tsx` falhou | garimpar |
| G10966 | `src/components/ui/command-palette.tsx` | C | `git cat-file -e origin/main:src/components/ui/command-palette.tsx` falhou | garimpar |
| G10967 | `src/components/ui/context-menu.tsx` | C | `git cat-file -e origin/main:src/components/ui/context-menu.tsx` falhou | garimpar |
| G10968 | `src/components/ui/empty-states/EmptyState.tsx` | C | `git cat-file -e origin/main:src/components/ui/empty-states/EmptyState.tsx` falhou | garimpar |
| G10969 | `src/components/ui/empty-states/LoadingOverlay.tsx` | C | `git cat-file -e origin/main:src/components/ui/empty-states/LoadingOverlay.tsx` falhou | garimpar |
| G10970 | `src/components/ui/empty-states/SkeletonLoader.tsx` | C | `git cat-file -e origin/main:src/components/ui/empty-states/SkeletonLoader.tsx` falhou | garimpar |
| G10971 | `src/components/ui/empty-states/index.ts` | C | `git cat-file -e origin/main:src/components/ui/empty-states/index.ts` falhou | garimpar |
| G10972 | `src/components/ui/enhanced-accordion.tsx` | C | `git cat-file -e origin/main:src/components/ui/enhanced-accordion.tsx` falhou | garimpar |
| G10973 | `src/components/ui/enhanced-select.tsx` | C | `git cat-file -e origin/main:src/components/ui/enhanced-select.tsx` falhou | garimpar |
| G10974 | `src/components/ui/expandable-card.tsx` | C | `git cat-file -e origin/main:src/components/ui/expandable-card.tsx` falhou | garimpar |
| G10975 | `src/components/ui/floating-action-button.tsx` | C | `git cat-file -e origin/main:src/components/ui/floating-action-button.tsx` falhou | garimpar |
| G10976 | `src/components/ui/horizontal-scroll.tsx` | C | `git cat-file -e origin/main:src/components/ui/horizontal-scroll.tsx` falhou | garimpar |
| G10977 | `src/components/ui/hover-card.tsx` | C | `git cat-file -e origin/main:src/components/ui/hover-card.tsx` falhou | garimpar |
| G10978 | `src/components/ui/input-otp.tsx` | C | `git cat-file -e origin/main:src/components/ui/input-otp.tsx` falhou | garimpar |
| G10979 | `src/components/ui/level-up-celebration.tsx` | C | `git cat-file -e origin/main:src/components/ui/level-up-celebration.tsx` falhou | garimpar |
| G10980 | `src/components/ui/menubar.tsx` | C | `git cat-file -e origin/main:src/components/ui/menubar.tsx` falhou | garimpar |
| G10981 | `src/components/ui/micro-interactions/ButtonRipple.tsx` | C | `git cat-file -e origin/main:src/components/ui/micro-interactions/ButtonRipple.tsx` falhou | garimpar |
| G10982 | `src/components/ui/micro-interactions/CountUp.tsx` | C | `git cat-file -e origin/main:src/components/ui/micro-interactions/CountUp.tsx` falhou | garimpar |
| G10983 | `src/components/ui/micro-interactions/HoverCard3D.tsx` | C | `git cat-file -e origin/main:src/components/ui/micro-interactions/HoverCard3D.tsx` falhou | garimpar |
| G10984 | `src/components/ui/micro-interactions/LoadingDots.tsx` | C | `git cat-file -e origin/main:src/components/ui/micro-interactions/LoadingDots.tsx` falhou | garimpar |
| G10985 | `src/components/ui/micro-interactions/ProgressRing.tsx` | C | `git cat-file -e origin/main:src/components/ui/micro-interactions/ProgressRing.tsx` falhou | garimpar |
| G10986 | `src/components/ui/micro-interactions/SuccessPulse.tsx` | C | `git cat-file -e origin/main:src/components/ui/micro-interactions/SuccessPulse.tsx` falhou | garimpar |
| G10987 | `src/components/ui/micro-interactions/index.ts` | C | `git cat-file -e origin/main:src/components/ui/micro-interactions/index.ts` falhou | garimpar |
| G10988 | `src/components/ui/navigation-menu.tsx` | C | `git cat-file -e origin/main:src/components/ui/navigation-menu.tsx` falhou | garimpar |
| G10989 | `src/components/ui/password-input.tsx` | C | `git cat-file -e origin/main:src/components/ui/password-input.tsx` falhou | garimpar |
| G10990 | `src/components/ui/password-strength.tsx` | C | `git cat-file -e origin/main:src/components/ui/password-strength.tsx` falhou | garimpar |
| G10991 | `src/components/ui/premium-empty-state.tsx` | C | `git cat-file -e origin/main:src/components/ui/premium-empty-state.tsx` falhou | garimpar |
| G10992 | `src/components/ui/resizable.tsx` | C | `git cat-file -e origin/main:src/components/ui/resizable.tsx` falhou | garimpar |
| G10993 | `src/components/ui/ripple-button.tsx` | C | `git cat-file -e origin/main:src/components/ui/ripple-button.tsx` falhou | garimpar |
| G10994 | `src/components/ui/sonner.tsx` | C | `git cat-file -e origin/main:src/components/ui/sonner.tsx` falhou | garimpar |
| G10995 | `src/components/ui/stepper.tsx` | C | `git cat-file -e origin/main:src/components/ui/stepper.tsx` falhou | garimpar |
| G10996 | `src/components/ui/swipeable-card.tsx` | C | `git cat-file -e origin/main:src/components/ui/swipeable-card.tsx` falhou | garimpar |
| G10997 | `src/components/ui/touch-carousel.tsx` | C | `git cat-file -e origin/main:src/components/ui/touch-carousel.tsx` falhou | garimpar |
| G10998 | `src/components/ui/use-toast.ts` | C | `git cat-file -e origin/main:src/components/ui/use-toast.ts` falhou | garimpar |
| G10999 | `src/components/upload/FileDropzone.tsx` | C | `git cat-file -e origin/main:src/components/upload/FileDropzone.tsx` falhou | garimpar |
| G11000 | `src/components/upload/index.ts` | C | `git cat-file -e origin/main:src/components/upload/index.ts` falhou | garimpar |
| G11001 | `src/components/vendedores/index.ts` | C | `git cat-file -e origin/main:src/components/vendedores/index.ts` falhou | garimpar |
| G11002 | `src/components/win-loss/WebhookDeliveryItem.tsx` | C | `git cat-file -e origin/main:src/components/win-loss/WebhookDeliveryItem.tsx` falhou | garimpar |
| G11003 | `src/components/win-loss/WebhookReplayHistory.tsx` | C | `git cat-file -e origin/main:src/components/win-loss/WebhookReplayHistory.tsx` falhou | garimpar |
| G11004 | `src/components/win-loss/WinLossSkeletons.tsx` | C | `git cat-file -e origin/main:src/components/win-loss/WinLossSkeletons.tsx` falhou | garimpar |
| G11005 | `src/components/wizard/WizardComponents.tsx` | C | `git cat-file -e origin/main:src/components/wizard/WizardComponents.tsx` falhou | garimpar |
| G11006 | `src/components/wizard/index.ts` | C | `git cat-file -e origin/main:src/components/wizard/index.ts` falhou | garimpar |
| G11007 | `src/components/workflow/WorkflowBuilder.tsx` | C | `git cat-file -e origin/main:src/components/workflow/WorkflowBuilder.tsx` falhou | garimpar |
| G11008 | `src/components/workflow/index.ts` | C | `git cat-file -e origin/main:src/components/workflow/index.ts` falhou | garimpar |
| G11009 | `src/config/index.ts` | C | `git cat-file -e origin/main:src/config/index.ts` falhou | garimpar |
| G11010 | `src/features/voiceAssistant/VoiceAssistant.tsx` | C | `git cat-file -e origin/main:src/features/voiceAssistant/VoiceAssistant.tsx` falhou | garimpar |
| G11011 | `src/hooks/__tests__/useABCAnalysis.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useABCAnalysis.test.ts` falhou | garimpar |
| G11012 | `src/hooks/__tests__/useActivities.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useActivities.test.ts` falhou | garimpar |
| G11013 | `src/hooks/__tests__/useChurnPrediction.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useChurnPrediction.test.ts` falhou | garimpar |
| G11014 | `src/hooks/__tests__/useClients.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useClients.test.ts` falhou | garimpar |
| G11015 | `src/hooks/__tests__/useClosingTime.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useClosingTime.test.ts` falhou | garimpar |
| G11016 | `src/hooks/__tests__/useConversionAnalysis.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useConversionAnalysis.test.ts` falhou | garimpar |
| G11017 | `src/hooks/__tests__/useDashboardKPIs.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useDashboardKPIs.test.ts` falhou | garimpar |
| G11018 | `src/hooks/__tests__/useDealProbability.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useDealProbability.test.ts` falhou | garimpar |
| G11019 | `src/hooks/__tests__/useDealVelocity.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useDealVelocity.test.ts` falhou | garimpar |
| G11020 | `src/hooks/__tests__/useDemandForecast.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useDemandForecast.test.ts` falhou | garimpar |
| G11021 | `src/hooks/__tests__/useDemandForecast.test.tsx` | C | `git cat-file -e origin/main:src/hooks/__tests__/useDemandForecast.test.tsx` falhou | garimpar |
| G11022 | `src/hooks/__tests__/useFunnelData.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useFunnelData.test.ts` falhou | garimpar |
| G11023 | `src/hooks/__tests__/useGamificationData.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useGamificationData.test.ts` falhou | garimpar |
| G11024 | `src/hooks/__tests__/useGamificationData.test.tsx` | C | `git cat-file -e origin/main:src/hooks/__tests__/useGamificationData.test.tsx` falhou | garimpar |
| G11025 | `src/hooks/__tests__/useLeadRouting.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useLeadRouting.test.ts` falhou | garimpar |
| G11026 | `src/hooks/__tests__/useLeadScoring.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useLeadScoring.test.ts` falhou | garimpar |
| G11027 | `src/hooks/__tests__/useNextBestAction.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useNextBestAction.test.ts` falhou | garimpar |
| G11028 | `src/hooks/__tests__/usePerformanceComparison.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/usePerformanceComparison.test.ts` falhou | garimpar |
| G11029 | `src/hooks/__tests__/usePipeline.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/usePipeline.test.ts` falhou | garimpar |
| G11030 | `src/hooks/__tests__/useProducts.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useProducts.test.ts` falhou | garimpar |
| G11031 | `src/hooks/__tests__/useRLSPolicies.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useRLSPolicies.test.ts` falhou | garimpar |
| G11032 | `src/hooks/__tests__/useReportData.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useReportData.test.ts` falhou | garimpar |
| G11033 | `src/hooks/__tests__/useSalesAssistant.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useSalesAssistant.test.ts` falhou | garimpar |
| G11034 | `src/hooks/__tests__/useSalesData.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useSalesData.test.ts` falhou | garimpar |
| G11035 | `src/hooks/__tests__/useSalesForecast.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useSalesForecast.test.ts` falhou | garimpar |
| G11036 | `src/hooks/__tests__/useSalespeople.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useSalespeople.test.ts` falhou | garimpar |
| G11037 | `src/hooks/__tests__/useSalespersonCoaching.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useSalespersonCoaching.test.ts` falhou | garimpar |
| G11038 | `src/hooks/__tests__/useSalespersonXP.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useSalespersonXP.test.ts` falhou | garimpar |
| G11039 | `src/hooks/__tests__/useSuppliers.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useSuppliers.test.ts` falhou | garimpar |
| G11040 | `src/hooks/__tests__/useSuppliers.test.tsx` | C | `git cat-file -e origin/main:src/hooks/__tests__/useSuppliers.test.tsx` falhou | garimpar |
| G11041 | `src/hooks/__tests__/useTasks.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useTasks.test.ts` falhou | garimpar |
| G11042 | `src/hooks/__tests__/useWinLossAnalysis.test.ts` | C | `git cat-file -e origin/main:src/hooks/__tests__/useWinLossAnalysis.test.ts` falhou | garimpar |
| G11043 | `src/hooks/ai/useAICopilot.ts` | C | `git cat-file -e origin/main:src/hooks/ai/useAICopilot.ts` falhou | garimpar |
| G11044 | `src/hooks/bi/useClientAffinity.ts` | C | `git cat-file -e origin/main:src/hooks/bi/useClientAffinity.ts` falhou | garimpar |
| G11045 | `src/hooks/biGestorHelpers.ts` | C | `git cat-file -e origin/main:src/hooks/biGestorHelpers.ts` falhou | garimpar |
| G11046 | `src/hooks/biVendedorHelpers.ts` | C | `git cat-file -e origin/main:src/hooks/biVendedorHelpers.ts` falhou | garimpar |
| G11047 | `src/hooks/cadences/index.ts` | C | `git cat-file -e origin/main:src/hooks/cadences/index.ts` falhou | garimpar |
| G11048 | `src/hooks/deal-intelligence/useDealVelocityBenchmark.ts` | C | `git cat-file -e origin/main:src/hooks/deal-intelligence/useDealVelocityBenchmark.ts` falhou | garimpar |
| G11049 | `src/hooks/index.ts` | C | `git cat-file -e origin/main:src/hooks/index.ts` falhou | garimpar |
| G11050 | `src/hooks/notifications/useAnnounce.ts` | C | `git cat-file -e origin/main:src/hooks/notifications/useAnnounce.ts` falhou | garimpar |
| G11051 | `src/hooks/playbooks/index.ts` | C | `git cat-file -e origin/main:src/hooks/playbooks/index.ts` falhou | garimpar |
| G11052 | `src/hooks/race/__tests__/useSessionDuration.test.ts` | C | `git cat-file -e origin/main:src/hooks/race/__tests__/useSessionDuration.test.ts` falhou | garimpar |
| G11053 | `src/hooks/race/useOverlayVisibility.ts` | C | `git cat-file -e origin/main:src/hooks/race/useOverlayVisibility.ts` falhou | garimpar |
| G11054 | `src/hooks/race/useRacePreferences.ts` | C | `git cat-file -e origin/main:src/hooks/race/useRacePreferences.ts` falhou | garimpar |
| G11055 | `src/hooks/race/useRaceViewModeTransition.ts` | C | `git cat-file -e origin/main:src/hooks/race/useRaceViewModeTransition.ts` falhou | garimpar |
| G11056 | `src/hooks/race/useRivalProximityAudio.ts` | C | `git cat-file -e origin/main:src/hooks/race/useRivalProximityAudio.ts` falhou | garimpar |
| G11057 | `src/hooks/revenue/usePipelineCoverageAnalyzer.ts` | C | `git cat-file -e origin/main:src/hooks/revenue/usePipelineCoverageAnalyzer.ts` falhou | garimpar |
| G11058 | `src/hooks/revenue/useRevenueIntelligence.ts` | C | `git cat-file -e origin/main:src/hooks/revenue/useRevenueIntelligence.ts` falhou | garimpar |
| G11059 | `src/hooks/revenue/useWinProbabilityCalibrator.ts` | C | `git cat-file -e origin/main:src/hooks/revenue/useWinProbabilityCalibrator.ts` falhou | garimpar |
| G11060 | `src/hooks/sales/useGoals.ts` | C | `git cat-file -e origin/main:src/hooks/sales/useGoals.ts` falhou | garimpar |
| G11061 | `src/hooks/sales/useSalesAssistantHelpers.ts` | C | `git cat-file -e origin/main:src/hooks/sales/useSalesAssistantHelpers.ts` falhou | garimpar |
| G11062 | `src/hooks/suppliers/index.ts` | C | `git cat-file -e origin/main:src/hooks/suppliers/index.ts` falhou | garimpar |
| G11063 | `src/hooks/use-mobile.tsx` | C | `git cat-file -e origin/main:src/hooks/use-mobile.tsx` falhou | garimpar |
| G11064 | `src/hooks/use2FA.ts` | C | `git cat-file -e origin/main:src/hooks/use2FA.ts` falhou | garimpar |
| G11065 | `src/hooks/useABCAnalysis.ts` | C | `git cat-file -e origin/main:src/hooks/useABCAnalysis.ts` falhou | garimpar |
| G11066 | `src/hooks/useAICopilot.ts` | C | `git cat-file -e origin/main:src/hooks/useAICopilot.ts` falhou | garimpar |
| G11067 | `src/hooks/useAbortController.ts` | C | `git cat-file -e origin/main:src/hooks/useAbortController.ts` falhou | garimpar |
| G11068 | `src/hooks/useAchievementTrends.ts` | C | `git cat-file -e origin/main:src/hooks/useAchievementTrends.ts` falhou | garimpar |
| G11069 | `src/hooks/useAchievements.ts` | C | `git cat-file -e origin/main:src/hooks/useAchievements.ts` falhou | garimpar |
| G11070 | `src/hooks/useAchievementsByPerson.ts` | C | `git cat-file -e origin/main:src/hooks/useAchievementsByPerson.ts` falhou | garimpar |
| G11071 | `src/hooks/useActivities.ts` | C | `git cat-file -e origin/main:src/hooks/useActivities.ts` falhou | garimpar |
| G11072 | `src/hooks/useActivitiesRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/useActivitiesRefactored.ts` falhou | garimpar |
| G11073 | `src/hooks/useActivitiesStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useActivitiesStrict.ts` falhou | garimpar |
| G11074 | `src/hooks/useActivityGoals.ts` | C | `git cat-file -e origin/main:src/hooks/useActivityGoals.ts` falhou | garimpar |
| G11075 | `src/hooks/useActivityQualityScore.ts` | C | `git cat-file -e origin/main:src/hooks/useActivityQualityScore.ts` falhou | garimpar |
| G11076 | `src/hooks/useAdminStats.ts` | C | `git cat-file -e origin/main:src/hooks/useAdminStats.ts` falhou | garimpar |
| G11077 | `src/hooks/useAgendaEvents.ts` | C | `git cat-file -e origin/main:src/hooks/useAgendaEvents.ts` falhou | garimpar |
| G11078 | `src/hooks/useAlerts.ts` | C | `git cat-file -e origin/main:src/hooks/useAlerts.ts` falhou | garimpar |
| G11079 | `src/hooks/useAnalytics.ts` | C | `git cat-file -e origin/main:src/hooks/useAnalytics.ts` falhou | garimpar |
| G11080 | `src/hooks/useAnnounce.ts` | C | `git cat-file -e origin/main:src/hooks/useAnnounce.ts` falhou | garimpar |
| G11081 | `src/hooks/useApprovalWorkflows.ts` | C | `git cat-file -e origin/main:src/hooks/useApprovalWorkflows.ts` falhou | garimpar |
| G11082 | `src/hooks/useArray.ts` | C | `git cat-file -e origin/main:src/hooks/useArray.ts` falhou | garimpar |
| G11083 | `src/hooks/useAsync.ts` | C | `git cat-file -e origin/main:src/hooks/useAsync.ts` falhou | garimpar |
| G11084 | `src/hooks/useAtRiskDeals.ts` | C | `git cat-file -e origin/main:src/hooks/useAtRiskDeals.ts` falhou | garimpar |
| G11085 | `src/hooks/useAuditLog.ts` | C | `git cat-file -e origin/main:src/hooks/useAuditLog.ts` falhou | garimpar |
| G11086 | `src/hooks/useAuditLogs.ts` | C | `git cat-file -e origin/main:src/hooks/useAuditLogs.ts` falhou | garimpar |
| G11087 | `src/hooks/useAuditTrail.ts` | C | `git cat-file -e origin/main:src/hooks/useAuditTrail.ts` falhou | garimpar |
| G11088 | `src/hooks/useAutoSave.ts` | C | `git cat-file -e origin/main:src/hooks/useAutoSave.ts` falhou | garimpar |
| G11089 | `src/hooks/useAutomationIntelligence.ts` | C | `git cat-file -e origin/main:src/hooks/useAutomationIntelligence.ts` falhou | garimpar |
| G11090 | `src/hooks/useAutomationRules.ts` | C | `git cat-file -e origin/main:src/hooks/useAutomationRules.ts` falhou | garimpar |
| G11091 | `src/hooks/useBICloser.ts` | C | `git cat-file -e origin/main:src/hooks/useBICloser.ts` falhou | garimpar |
| G11092 | `src/hooks/useBICloserTransformers.ts` | C | `git cat-file -e origin/main:src/hooks/useBICloserTransformers.ts` falhou | garimpar |
| G11093 | `src/hooks/useBIFilters.ts` | C | `git cat-file -e origin/main:src/hooks/useBIFilters.ts` falhou | garimpar |
| G11094 | `src/hooks/useBIGestor.ts` | C | `git cat-file -e origin/main:src/hooks/useBIGestor.ts` falhou | garimpar |
| G11095 | `src/hooks/useBISDR.ts` | C | `git cat-file -e origin/main:src/hooks/useBISDR.ts` falhou | garimpar |
| G11096 | `src/hooks/useBISDRTransformers.ts` | C | `git cat-file -e origin/main:src/hooks/useBISDRTransformers.ts` falhou | garimpar |
| G11097 | `src/hooks/useBITopClients.ts` | C | `git cat-file -e origin/main:src/hooks/useBITopClients.ts` falhou | garimpar |
| G11098 | `src/hooks/useBIVendedor.ts` | C | `git cat-file -e origin/main:src/hooks/useBIVendedor.ts` falhou | garimpar |
| G11099 | `src/hooks/useBitrix24.ts` | C | `git cat-file -e origin/main:src/hooks/useBitrix24.ts` falhou | garimpar |
| G11100 | `src/hooks/useBulkActions.ts` | C | `git cat-file -e origin/main:src/hooks/useBulkActions.ts` falhou | garimpar |
| G11101 | `src/hooks/useBulkSelection.ts` | C | `git cat-file -e origin/main:src/hooks/useBulkSelection.ts` falhou | garimpar |
| G11102 | `src/hooks/useBuscaFulltext.ts` | C | `git cat-file -e origin/main:src/hooks/useBuscaFulltext.ts` falhou | garimpar |
| G11103 | `src/hooks/useCRUD.ts` | C | `git cat-file -e origin/main:src/hooks/useCRUD.ts` falhou | garimpar |
| G11104 | `src/hooks/useCallTracking.ts` | C | `git cat-file -e origin/main:src/hooks/useCallTracking.ts` falhou | garimpar |
| G11105 | `src/hooks/useChallengeProgressUpdater.ts` | C | `git cat-file -e origin/main:src/hooks/useChallengeProgressUpdater.ts` falhou | garimpar |
| G11106 | `src/hooks/useChurnPrediction.ts` | C | `git cat-file -e origin/main:src/hooks/useChurnPrediction.ts` falhou | garimpar |
| G11107 | `src/hooks/useClient360.ts` | C | `git cat-file -e origin/main:src/hooks/useClient360.ts` falhou | garimpar |
| G11108 | `src/hooks/useClientPortfolio.ts` | C | `git cat-file -e origin/main:src/hooks/useClientPortfolio.ts` falhou | garimpar |
| G11109 | `src/hooks/useClientPredictions.ts` | C | `git cat-file -e origin/main:src/hooks/useClientPredictions.ts` falhou | garimpar |
| G11110 | `src/hooks/useClients.ts` | C | `git cat-file -e origin/main:src/hooks/useClients.ts` falhou | garimpar |
| G11111 | `src/hooks/useClientsStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useClientsStrict.ts` falhou | garimpar |
| G11112 | `src/hooks/useClipboard.ts` | C | `git cat-file -e origin/main:src/hooks/useClipboard.ts` falhou | garimpar |
| G11113 | `src/hooks/useCollaborativeMissions.ts` | C | `git cat-file -e origin/main:src/hooks/useCollaborativeMissions.ts` falhou | garimpar |
| G11114 | `src/hooks/useCollectibleBadges.ts` | C | `git cat-file -e origin/main:src/hooks/useCollectibleBadges.ts` falhou | garimpar |
| G11115 | `src/hooks/useCompetitiveWinRate.ts` | C | `git cat-file -e origin/main:src/hooks/useCompetitiveWinRate.ts` falhou | garimpar |
| G11116 | `src/hooks/useContactDeals.ts` | C | `git cat-file -e origin/main:src/hooks/useContactDeals.ts` falhou | garimpar |
| G11117 | `src/hooks/useContactsReal.ts` | C | `git cat-file -e origin/main:src/hooks/useContactsReal.ts` falhou | garimpar |
| G11118 | `src/hooks/useConversionAnalysis.ts` | C | `git cat-file -e origin/main:src/hooks/useConversionAnalysis.ts` falhou | garimpar |
| G11119 | `src/hooks/useCopyToClipboard.ts` | C | `git cat-file -e origin/main:src/hooks/useCopyToClipboard.ts` falhou | garimpar |
| G11120 | `src/hooks/useCopyToClipboard.tsx` | C | `git cat-file -e origin/main:src/hooks/useCopyToClipboard.tsx` falhou | garimpar |
| G11121 | `src/hooks/useCounter.ts` | C | `git cat-file -e origin/main:src/hooks/useCounter.ts` falhou | garimpar |
| G11122 | `src/hooks/useCursorPagination.ts` | C | `git cat-file -e origin/main:src/hooks/useCursorPagination.ts` falhou | garimpar |
| G11123 | `src/hooks/useCustomerHealthScore.ts` | C | `git cat-file -e origin/main:src/hooks/useCustomerHealthScore.ts` falhou | garimpar |
| G11124 | `src/hooks/useDailyChallenges.ts` | C | `git cat-file -e origin/main:src/hooks/useDailyChallenges.ts` falhou | garimpar |
| G11125 | `src/hooks/useDailyMissions.ts` | C | `git cat-file -e origin/main:src/hooks/useDailyMissions.ts` falhou | garimpar |
| G11126 | `src/hooks/useDailyStreakAchievements.ts` | C | `git cat-file -e origin/main:src/hooks/useDailyStreakAchievements.ts` falhou | garimpar |
| G11127 | `src/hooks/useDashboardKPIs.ts` | C | `git cat-file -e origin/main:src/hooks/useDashboardKPIs.ts` falhou | garimpar |
| G11128 | `src/hooks/useDashboardKPIsPeriod.ts` | C | `git cat-file -e origin/main:src/hooks/useDashboardKPIsPeriod.ts` falhou | garimpar |
| G11129 | `src/hooks/useDashboardKPIsRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/useDashboardKPIsRefactored.ts` falhou | garimpar |
| G11130 | `src/hooks/useDashboardKPIsStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useDashboardKPIsStrict.ts` falhou | garimpar |
| G11131 | `src/hooks/useDashboardLayout.ts` | C | `git cat-file -e origin/main:src/hooks/useDashboardLayout.ts` falhou | garimpar |
| G11132 | `src/hooks/useDashboardPriorities.ts` | C | `git cat-file -e origin/main:src/hooks/useDashboardPriorities.ts` falhou | garimpar |
| G11133 | `src/hooks/useDashboardRedirect.ts` | C | `git cat-file -e origin/main:src/hooks/useDashboardRedirect.ts` falhou | garimpar |
| G11134 | `src/hooks/useDataExport.ts` | C | `git cat-file -e origin/main:src/hooks/useDataExport.ts` falhou | garimpar |
| G11135 | `src/hooks/useDataImport.ts` | C | `git cat-file -e origin/main:src/hooks/useDataImport.ts` falhou | garimpar |
| G11136 | `src/hooks/useDealVelocity.ts` | C | `git cat-file -e origin/main:src/hooks/useDealVelocity.ts` falhou | garimpar |
| G11137 | `src/hooks/useDealVelocityBenchmark.ts` | C | `git cat-file -e origin/main:src/hooks/useDealVelocityBenchmark.ts` falhou | garimpar |
| G11138 | `src/hooks/useDeals.ts` | C | `git cat-file -e origin/main:src/hooks/useDeals.ts` falhou | garimpar |
| G11139 | `src/hooks/useDealsFullView.ts` | C | `git cat-file -e origin/main:src/hooks/useDealsFullView.ts` falhou | garimpar |
| G11140 | `src/hooks/useDealsReal.ts` | C | `git cat-file -e origin/main:src/hooks/useDealsReal.ts` falhou | garimpar |
| G11141 | `src/hooks/useDealsStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useDealsStrict.ts` falhou | garimpar |
| G11142 | `src/hooks/useDebounce.ts` | C | `git cat-file -e origin/main:src/hooks/useDebounce.ts` falhou | garimpar |
| G11143 | `src/hooks/useDeviceDetection.ts` | C | `git cat-file -e origin/main:src/hooks/useDeviceDetection.ts` falhou | garimpar |
| G11144 | `src/hooks/useDeviceStatus.ts` | C | `git cat-file -e origin/main:src/hooks/useDeviceStatus.ts` falhou | garimpar |
| G11145 | `src/hooks/useDocumentTitle.ts` | C | `git cat-file -e origin/main:src/hooks/useDocumentTitle.ts` falhou | garimpar |
| G11146 | `src/hooks/useDragAndDrop.ts` | C | `git cat-file -e origin/main:src/hooks/useDragAndDrop.ts` falhou | garimpar |
| G11147 | `src/hooks/useDuplicate.ts` | C | `git cat-file -e origin/main:src/hooks/useDuplicate.ts` falhou | garimpar |
| G11148 | `src/hooks/useEnhancedToast.ts` | C | `git cat-file -e origin/main:src/hooks/useEnhancedToast.ts` falhou | garimpar |
| G11149 | `src/hooks/useExportData.ts` | C | `git cat-file -e origin/main:src/hooks/useExportData.ts` falhou | garimpar |
| G11150 | `src/hooks/useFilter.ts` | C | `git cat-file -e origin/main:src/hooks/useFilter.ts` falhou | garimpar |
| G11151 | `src/hooks/useFocusTrap.ts` | C | `git cat-file -e origin/main:src/hooks/useFocusTrap.ts` falhou | garimpar |
| G11152 | `src/hooks/useForecastAccuracy.ts` | C | `git cat-file -e origin/main:src/hooks/useForecastAccuracy.ts` falhou | garimpar |
| G11153 | `src/hooks/useFormHelpers.ts` | C | `git cat-file -e origin/main:src/hooks/useFormHelpers.ts` falhou | garimpar |
| G11154 | `src/hooks/useFormPersist.ts` | C | `git cat-file -e origin/main:src/hooks/useFormPersist.ts` falhou | garimpar |
| G11155 | `src/hooks/useFunnelData.ts` | C | `git cat-file -e origin/main:src/hooks/useFunnelData.ts` falhou | garimpar |
| G11156 | `src/hooks/useFuturisticRanking.ts` | C | `git cat-file -e origin/main:src/hooks/useFuturisticRanking.ts` falhou | garimpar |
| G11157 | `src/hooks/useFuzzySearch.ts` | C | `git cat-file -e origin/main:src/hooks/useFuzzySearch.ts` falhou | garimpar |
| G11158 | `src/hooks/useGamificationData.ts` | C | `git cat-file -e origin/main:src/hooks/useGamificationData.ts` falhou | garimpar |
| G11159 | `src/hooks/useGamificationDataRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/useGamificationDataRefactored.ts` falhou | garimpar |
| G11160 | `src/hooks/useGamificationDataStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useGamificationDataStrict.ts` falhou | garimpar |
| G11161 | `src/hooks/useGamifiedProfile.ts` | C | `git cat-file -e origin/main:src/hooks/useGamifiedProfile.ts` falhou | garimpar |
| G11162 | `src/hooks/useGestures.ts` | C | `git cat-file -e origin/main:src/hooks/useGestures.ts` falhou | garimpar |
| G11163 | `src/hooks/useGoals.ts` | C | `git cat-file -e origin/main:src/hooks/useGoals.ts` falhou | garimpar |
| G11164 | `src/hooks/useGoalsDashboard.ts` | C | `git cat-file -e origin/main:src/hooks/useGoalsDashboard.ts` falhou | garimpar |
| G11165 | `src/hooks/useHapticFeedback.ts` | C | `git cat-file -e origin/main:src/hooks/useHapticFeedback.ts` falhou | garimpar |
| G11166 | `src/hooks/useIdleDetection.ts` | C | `git cat-file -e origin/main:src/hooks/useIdleDetection.ts` falhou | garimpar |
| G11167 | `src/hooks/useImportData.ts` | C | `git cat-file -e origin/main:src/hooks/useImportData.ts` falhou | garimpar |
| G11168 | `src/hooks/useInfiniteScroll.ts` | C | `git cat-file -e origin/main:src/hooks/useInfiniteScroll.ts` falhou | garimpar |
| G11169 | `src/hooks/useInteractions.ts` | C | `git cat-file -e origin/main:src/hooks/useInteractions.ts` falhou | garimpar |
| G11170 | `src/hooks/useIntersection.ts` | C | `git cat-file -e origin/main:src/hooks/useIntersection.ts` falhou | garimpar |
| G11171 | `src/hooks/useIntersectionObserver.ts` | C | `git cat-file -e origin/main:src/hooks/useIntersectionObserver.ts` falhou | garimpar |
| G11172 | `src/hooks/useInterval.ts` | C | `git cat-file -e origin/main:src/hooks/useInterval.ts` falhou | garimpar |
| G11173 | `src/hooks/useInvalidateCache.ts` | C | `git cat-file -e origin/main:src/hooks/useInvalidateCache.ts` falhou | garimpar |
| G11174 | `src/hooks/useKanbanShortcuts.ts` | C | `git cat-file -e origin/main:src/hooks/useKanbanShortcuts.ts` falhou | garimpar |
| G11175 | `src/hooks/useKeyboard.ts` | C | `git cat-file -e origin/main:src/hooks/useKeyboard.ts` falhou | garimpar |
| G11176 | `src/hooks/useKeyboardShortcut.ts` | C | `git cat-file -e origin/main:src/hooks/useKeyboardShortcut.ts` falhou | garimpar |
| G11177 | `src/hooks/useKeyboardShortcuts.ts` | C | `git cat-file -e origin/main:src/hooks/useKeyboardShortcuts.ts` falhou | garimpar |
| G11178 | `src/hooks/useLeadRoutingLegacy.ts` | C | `git cat-file -e origin/main:src/hooks/useLeadRoutingLegacy.ts` falhou | garimpar |
| G11179 | `src/hooks/useLeadSLA.ts` | C | `git cat-file -e origin/main:src/hooks/useLeadSLA.ts` falhou | garimpar |
| G11180 | `src/hooks/useLeadsFullView.ts` | C | `git cat-file -e origin/main:src/hooks/useLeadsFullView.ts` falhou | garimpar |
| G11181 | `src/hooks/useLeagues.ts` | C | `git cat-file -e origin/main:src/hooks/useLeagues.ts` falhou | garimpar |
| G11182 | `src/hooks/useLevelUpCelebration.ts` | C | `git cat-file -e origin/main:src/hooks/useLevelUpCelebration.ts` falhou | garimpar |
| G11183 | `src/hooks/useLocalStorage.ts` | C | `git cat-file -e origin/main:src/hooks/useLocalStorage.ts` falhou | garimpar |
| G11184 | `src/hooks/useMediaQueryHooks.ts` | C | `git cat-file -e origin/main:src/hooks/useMediaQueryHooks.ts` falhou | garimpar |
| G11185 | `src/hooks/useMetrics.ts` | C | `git cat-file -e origin/main:src/hooks/useMetrics.ts` falhou | garimpar |
| G11186 | `src/hooks/useNetworkStatus.ts` | C | `git cat-file -e origin/main:src/hooks/useNetworkStatus.ts` falhou | garimpar |
| G11187 | `src/hooks/useOfflineQueue.ts` | C | `git cat-file -e origin/main:src/hooks/useOfflineQueue.ts` falhou | garimpar |
| G11188 | `src/hooks/useOnClickOutside.ts` | C | `git cat-file -e origin/main:src/hooks/useOnClickOutside.ts` falhou | garimpar |
| G11189 | `src/hooks/useOnboarding.ts` | C | `git cat-file -e origin/main:src/hooks/useOnboarding.ts` falhou | garimpar |
| G11190 | `src/hooks/useOnboardingTour.ts` | C | `git cat-file -e origin/main:src/hooks/useOnboardingTour.ts` falhou | garimpar |
| G11191 | `src/hooks/useOnlineStatus.ts` | C | `git cat-file -e origin/main:src/hooks/useOnlineStatus.ts` falhou | garimpar |
| G11192 | `src/hooks/useOptimisticMutation.ts` | C | `git cat-file -e origin/main:src/hooks/useOptimisticMutation.ts` falhou | garimpar |
| G11193 | `src/hooks/useOptimisticPipelineUpdate.ts` | C | `git cat-file -e origin/main:src/hooks/useOptimisticPipelineUpdate.ts` falhou | garimpar |
| G11194 | `src/hooks/useOptimisticUpdate.ts` | C | `git cat-file -e origin/main:src/hooks/useOptimisticUpdate.ts` falhou | garimpar |
| G11195 | `src/hooks/usePWA.ts` | C | `git cat-file -e origin/main:src/hooks/usePWA.ts` falhou | garimpar |
| G11196 | `src/hooks/usePageAnalytics.ts` | C | `git cat-file -e origin/main:src/hooks/usePageAnalytics.ts` falhou | garimpar |
| G11197 | `src/hooks/usePipelineRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/usePipelineRefactored.ts` falhou | garimpar |
| G11198 | `src/hooks/usePipelineStrict.ts` | C | `git cat-file -e origin/main:src/hooks/usePipelineStrict.ts` falhou | garimpar |
| G11199 | `src/hooks/usePredictiveDealScoring.ts` | C | `git cat-file -e origin/main:src/hooks/usePredictiveDealScoring.ts` falhou | garimpar |
| G11200 | `src/hooks/usePrefetch.ts` | C | `git cat-file -e origin/main:src/hooks/usePrefetch.ts` falhou | garimpar |
| G11201 | `src/hooks/usePrefetchRoute.ts` | C | `git cat-file -e origin/main:src/hooks/usePrefetchRoute.ts` falhou | garimpar |
| G11202 | `src/hooks/usePrevious.ts` | C | `git cat-file -e origin/main:src/hooks/usePrevious.ts` falhou | garimpar |
| G11203 | `src/hooks/usePrizeWheel.ts` | C | `git cat-file -e origin/main:src/hooks/usePrizeWheel.ts` falhou | garimpar |
| G11204 | `src/hooks/useProductTour.ts` | C | `git cat-file -e origin/main:src/hooks/useProductTour.ts` falhou | garimpar |
| G11205 | `src/hooks/useProductsReal.ts` | C | `git cat-file -e origin/main:src/hooks/useProductsReal.ts` falhou | garimpar |
| G11206 | `src/hooks/useProductsRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/useProductsRefactored.ts` falhou | garimpar |
| G11207 | `src/hooks/useProductsStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useProductsStrict.ts` falhou | garimpar |
| G11208 | `src/hooks/useROIDashboard.ts` | C | `git cat-file -e origin/main:src/hooks/useROIDashboard.ts` falhou | garimpar |
| G11209 | `src/hooks/useRankingByRole.ts` | C | `git cat-file -e origin/main:src/hooks/useRankingByRole.ts` falhou | garimpar |
| G11210 | `src/hooks/useRealtime.ts` | C | `git cat-file -e origin/main:src/hooks/useRealtime.ts` falhou | garimpar |
| G11211 | `src/hooks/useRealtimeCelebrations.ts` | C | `git cat-file -e origin/main:src/hooks/useRealtimeCelebrations.ts` falhou | garimpar |
| G11212 | `src/hooks/useRealtimeSync.ts` | C | `git cat-file -e origin/main:src/hooks/useRealtimeSync.ts` falhou | garimpar |
| G11213 | `src/hooks/useRegionalSales.ts` | C | `git cat-file -e origin/main:src/hooks/useRegionalSales.ts` falhou | garimpar |
| G11214 | `src/hooks/useReportDataRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/useReportDataRefactored.ts` falhou | garimpar |
| G11215 | `src/hooks/useReportDataStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useReportDataStrict.ts` falhou | garimpar |
| G11216 | `src/hooks/useRestore.ts` | C | `git cat-file -e origin/main:src/hooks/useRestore.ts` falhou | garimpar |
| G11217 | `src/hooks/useRetry.ts` | C | `git cat-file -e origin/main:src/hooks/useRetry.ts` falhou | garimpar |
| G11218 | `src/hooks/useRetryTestRun.ts` | C | `git cat-file -e origin/main:src/hooks/useRetryTestRun.ts` falhou | garimpar |
| G11219 | `src/hooks/useRevenueIntelligence.ts` | C | `git cat-file -e origin/main:src/hooks/useRevenueIntelligence.ts` falhou | garimpar |
| G11220 | `src/hooks/useRewardsMarketplace.ts` | C | `git cat-file -e origin/main:src/hooks/useRewardsMarketplace.ts` falhou | garimpar |
| G11221 | `src/hooks/useSDRFilteredMetrics.ts` | C | `git cat-file -e origin/main:src/hooks/useSDRFilteredMetrics.ts` falhou | garimpar |
| G11222 | `src/hooks/useSalesAssistant.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesAssistant.ts` falhou | garimpar |
| G11223 | `src/hooks/useSalesAssistantHelpers.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesAssistantHelpers.ts` falhou | garimpar |
| G11224 | `src/hooks/useSalesBattles.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesBattles.ts` falhou | garimpar |
| G11225 | `src/hooks/useSalesChartData.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesChartData.ts` falhou | garimpar |
| G11226 | `src/hooks/useSalesData.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesData.ts` falhou | garimpar |
| G11227 | `src/hooks/useSalesDataRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesDataRefactored.ts` falhou | garimpar |
| G11228 | `src/hooks/useSalesDataStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesDataStrict.ts` falhou | garimpar |
| G11229 | `src/hooks/useSalesEnablement.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesEnablement.ts` falhou | garimpar |
| G11230 | `src/hooks/useSalesForecast.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesForecast.ts` falhou | garimpar |
| G11231 | `src/hooks/useSalesInsights.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesInsights.ts` falhou | garimpar |
| G11232 | `src/hooks/useSalesRealtime.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesRealtime.ts` falhou | garimpar |
| G11233 | `src/hooks/useSalesStreaks.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesStreaks.ts` falhou | garimpar |
| G11234 | `src/hooks/useSalesVelocity.ts` | C | `git cat-file -e origin/main:src/hooks/useSalesVelocity.ts` falhou | garimpar |
| G11235 | `src/hooks/useSalespeople.ts` | C | `git cat-file -e origin/main:src/hooks/useSalespeople.ts` falhou | garimpar |
| G11236 | `src/hooks/useSalespeopleList.ts` | C | `git cat-file -e origin/main:src/hooks/useSalespeopleList.ts` falhou | garimpar |
| G11237 | `src/hooks/useSalespersonActivityReport.ts` | C | `git cat-file -e origin/main:src/hooks/useSalespersonActivityReport.ts` falhou | garimpar |
| G11238 | `src/hooks/useSalespersonCoaching.ts` | C | `git cat-file -e origin/main:src/hooks/useSalespersonCoaching.ts` falhou | garimpar |
| G11239 | `src/hooks/useSalespersonCustomFields.ts` | C | `git cat-file -e origin/main:src/hooks/useSalespersonCustomFields.ts` falhou | garimpar |
| G11240 | `src/hooks/useSalespersonPreferences.ts` | C | `git cat-file -e origin/main:src/hooks/useSalespersonPreferences.ts` falhou | garimpar |
| G11241 | `src/hooks/useSalespersonXP.ts` | C | `git cat-file -e origin/main:src/hooks/useSalespersonXP.ts` falhou | garimpar |
| G11242 | `src/hooks/useScrollPosition.ts` | C | `git cat-file -e origin/main:src/hooks/useScrollPosition.ts` falhou | garimpar |
| G11243 | `src/hooks/useSearch.ts` | C | `git cat-file -e origin/main:src/hooks/useSearch.ts` falhou | garimpar |
| G11244 | `src/hooks/useSeasonalTournaments.ts` | C | `git cat-file -e origin/main:src/hooks/useSeasonalTournaments.ts` falhou | garimpar |
| G11245 | `src/hooks/useSecretsManager.ts` | C | `git cat-file -e origin/main:src/hooks/useSecretsManager.ts` falhou | garimpar |
| G11246 | `src/hooks/useSelection.ts` | C | `git cat-file -e origin/main:src/hooks/useSelection.ts` falhou | garimpar |
| G11247 | `src/hooks/useServiceWorker.ts` | C | `git cat-file -e origin/main:src/hooks/useServiceWorker.ts` falhou | garimpar |
| G11248 | `src/hooks/useSessionManagement.test.tsx` | C | `git cat-file -e origin/main:src/hooks/useSessionManagement.test.tsx` falhou | garimpar |
| G11249 | `src/hooks/useSmartSuggestions.ts` | C | `git cat-file -e origin/main:src/hooks/useSmartSuggestions.ts` falhou | garimpar |
| G11250 | `src/hooks/useSort.ts` | C | `git cat-file -e origin/main:src/hooks/useSort.ts` falhou | garimpar |
| G11251 | `src/hooks/useSorting.ts` | C | `git cat-file -e origin/main:src/hooks/useSorting.ts` falhou | garimpar |
| G11252 | `src/hooks/useSoundEffects.ts` | C | `git cat-file -e origin/main:src/hooks/useSoundEffects.ts` falhou | garimpar |
| G11253 | `src/hooks/useStorage.ts` | C | `git cat-file -e origin/main:src/hooks/useStorage.ts` falhou | garimpar |
| G11254 | `src/hooks/useSupabaseRealtime.ts` | C | `git cat-file -e origin/main:src/hooks/useSupabaseRealtime.ts` falhou | garimpar |
| G11255 | `src/hooks/useSystemTheme.ts` | C | `git cat-file -e origin/main:src/hooks/useSystemTheme.ts` falhou | garimpar |
| G11256 | `src/hooks/useTableData.ts` | C | `git cat-file -e origin/main:src/hooks/useTableData.ts` falhou | garimpar |
| G11257 | `src/hooks/useTableState.ts` | C | `git cat-file -e origin/main:src/hooks/useTableState.ts` falhou | garimpar |
| G11258 | `src/hooks/useTasksRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/useTasksRefactored.ts` falhou | garimpar |
| G11259 | `src/hooks/useTasksStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useTasksStrict.ts` falhou | garimpar |
| G11260 | `src/hooks/useTeamPerformance.ts` | C | `git cat-file -e origin/main:src/hooks/useTeamPerformance.ts` falhou | garimpar |
| G11261 | `src/hooks/useTeamsRefactored.ts` | C | `git cat-file -e origin/main:src/hooks/useTeamsRefactored.ts` falhou | garimpar |
| G11262 | `src/hooks/useTeamsStrict.ts` | C | `git cat-file -e origin/main:src/hooks/useTeamsStrict.ts` falhou | garimpar |
| G11263 | `src/hooks/useTerritoryManagement.ts` | C | `git cat-file -e origin/main:src/hooks/useTerritoryManagement.ts` falhou | garimpar |
| G11264 | `src/hooks/useThrottle.ts` | C | `git cat-file -e origin/main:src/hooks/useThrottle.ts` falhou | garimpar |
| G11265 | `src/hooks/useTimeout.ts` | C | `git cat-file -e origin/main:src/hooks/useTimeout.ts` falhou | garimpar |
| G11266 | `src/hooks/useTimer.ts` | C | `git cat-file -e origin/main:src/hooks/useTimer.ts` falhou | garimpar |
| G11267 | `src/hooks/useTimers.ts` | C | `git cat-file -e origin/main:src/hooks/useTimers.ts` falhou | garimpar |
| G11268 | `src/hooks/useToggle.ts` | C | `git cat-file -e origin/main:src/hooks/useToggle.ts` falhou | garimpar |
| G11269 | `src/hooks/useUndoRedo.ts` | C | `git cat-file -e origin/main:src/hooks/useUndoRedo.ts` falhou | garimpar |
| G11270 | `src/hooks/useUndoable.ts` | C | `git cat-file -e origin/main:src/hooks/useUndoable.ts` falhou | garimpar |
| G11271 | `src/hooks/useUnsavedChanges.ts` | C | `git cat-file -e origin/main:src/hooks/useUnsavedChanges.ts` falhou | garimpar |
| G11272 | `src/hooks/useUsers.ts` | C | `git cat-file -e origin/main:src/hooks/useUsers.ts` falhou | garimpar |
| G11273 | `src/hooks/useVersions.ts` | C | `git cat-file -e origin/main:src/hooks/useVersions.ts` falhou | garimpar |
| G11274 | `src/hooks/useVisualSearch.ts` | C | `git cat-file -e origin/main:src/hooks/useVisualSearch.ts` falhou | garimpar |
| G11275 | `src/hooks/useWebVitals.ts` | C | `git cat-file -e origin/main:src/hooks/useWebVitals.ts` falhou | garimpar |
| G11276 | `src/hooks/useWeeklyChallenges.ts` | C | `git cat-file -e origin/main:src/hooks/useWeeklyChallenges.ts` falhou | garimpar |
| G11277 | `src/hooks/useWeeklyMatchups.ts` | C | `git cat-file -e origin/main:src/hooks/useWeeklyMatchups.ts` falhou | garimpar |
| G11278 | `src/hooks/useWeeklyRanking.ts` | C | `git cat-file -e origin/main:src/hooks/useWeeklyRanking.ts` falhou | garimpar |
| G11279 | `src/hooks/useWinLossAnalysisDetailed.ts` | C | `git cat-file -e origin/main:src/hooks/useWinLossAnalysisDetailed.ts` falhou | garimpar |
| G11280 | `src/hooks/useWindowSize.ts` | C | `git cat-file -e origin/main:src/hooks/useWindowSize.ts` falhou | garimpar |
| G11281 | `src/hooks/useXPActions.ts` | C | `git cat-file -e origin/main:src/hooks/useXPActions.ts` falhou | garimpar |
| G11282 | `src/hooks/win-loss/__tests__/validateReplayIds.test.ts` | C | `git cat-file -e origin/main:src/hooks/win-loss/__tests__/validateReplayIds.test.ts` falhou | garimpar |
| G11283 | `src/improvements/README.md` | C | `git cat-file -e origin/main:src/improvements/README.md` falhou | garimpar |
| G11284 | `src/improvements/components/bundle-2-features.tsx` | C | `git cat-file -e origin/main:src/improvements/components/bundle-2-features.tsx` falhou | garimpar |
| G11285 | `src/improvements/components/empty-states-toast.tsx` | C | `git cat-file -e origin/main:src/improvements/components/empty-states-toast.tsx` falhou | garimpar |
| G11286 | `src/improvements/components/page-skeletons.tsx` | C | `git cat-file -e origin/main:src/improvements/components/page-skeletons.tsx` falhou | garimpar |
| G11287 | `src/improvements/components/ui-bundle-1.tsx` | C | `git cat-file -e origin/main:src/improvements/components/ui-bundle-1.tsx` falhou | garimpar |
| G11288 | `src/improvements/components/ui-ux-optimizations.ts` | C | `git cat-file -e origin/main:src/improvements/components/ui-ux-optimizations.ts` falhou | garimpar |
| G11289 | `src/improvements/components/ui-ux-optimizations.tsx` | C | `git cat-file -e origin/main:src/improvements/components/ui-ux-optimizations.tsx` falhou | garimpar |
| G11290 | `src/improvements/hooks/ai-features-bundle.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/ai-features-bundle.ts` falhou | garimpar |
| G11291 | `src/improvements/hooks/consolidated-hooks.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/consolidated-hooks.ts` falhou | garimpar |
| G11292 | `src/improvements/hooks/prefetch-strategies.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/prefetch-strategies.ts` falhou | garimpar |
| G11293 | `src/improvements/hooks/refactor-batch-2-5.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/refactor-batch-2-5.ts` falhou | garimpar |
| G11294 | `src/improvements/hooks/refactor-useABCAnalysis.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/refactor-useABCAnalysis.ts` falhou | garimpar |
| G11295 | `src/improvements/hooks/refactor-useClosingTime.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/refactor-useClosingTime.ts` falhou | garimpar |
| G11296 | `src/improvements/hooks/refactor-useFunnelData.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/refactor-useFunnelData.ts` falhou | garimpar |
| G11297 | `src/improvements/hooks/refactor-useLeadRouting.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/refactor-useLeadRouting.ts` falhou | garimpar |
| G11298 | `src/improvements/hooks/refactor-usePipeline.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/refactor-usePipeline.ts` falhou | garimpar |
| G11299 | `src/improvements/hooks/security-performance-bundle.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/security-performance-bundle.ts` falhou | garimpar |
| G11300 | `src/improvements/hooks/useSoftDelete.ts` | C | `git cat-file -e origin/main:src/improvements/hooks/useSoftDelete.ts` falhou | garimpar |
| G11301 | `src/improvements/hooks/useSoftDelete.tsx` | C | `git cat-file -e origin/main:src/improvements/hooks/useSoftDelete.tsx` falhou | garimpar |
| G11302 | `src/improvements/lib/advanced-features-bundle.ts` | C | `git cat-file -e origin/main:src/improvements/lib/advanced-features-bundle.ts` falhou | garimpar |
| G11303 | `src/improvements/lib/advanced-features-bundle.tsx` | C | `git cat-file -e origin/main:src/improvements/lib/advanced-features-bundle.tsx` falhou | garimpar |
| G11304 | `src/improvements/lib/analytics-automations-bundle.ts` | C | `git cat-file -e origin/main:src/improvements/lib/analytics-automations-bundle.ts` falhou | garimpar |
| G11305 | `src/improvements/lib/cache-config.ts` | C | `git cat-file -e origin/main:src/improvements/lib/cache-config.ts` falhou | garimpar |
| G11306 | `src/improvements/lib/final-optimizations-bundle.ts` | C | `git cat-file -e origin/main:src/improvements/lib/final-optimizations-bundle.ts` falhou | garimpar |
| G11307 | `src/improvements/tests/batch-tests-2.test.ts` | C | `git cat-file -e origin/main:src/improvements/tests/batch-tests-2.test.ts` falhou | garimpar |
| G11308 | `src/improvements/tests/batch-tests-2.test.tsx` | C | `git cat-file -e origin/main:src/improvements/tests/batch-tests-2.test.tsx` falhou | garimpar |
| G11309 | `src/improvements/tests/batch-tests-3.test.ts` | C | `git cat-file -e origin/main:src/improvements/tests/batch-tests-3.test.ts` falhou | garimpar |
| G11310 | `src/improvements/tests/batch-tests-3.test.tsx` | C | `git cat-file -e origin/main:src/improvements/tests/batch-tests-3.test.tsx` falhou | garimpar |
| G11311 | `src/improvements/tests/useLeadRouting.test.ts` | C | `git cat-file -e origin/main:src/improvements/tests/useLeadRouting.test.ts` falhou | garimpar |
| G11312 | `src/improvements/tests/useLeadRouting.test.tsx` | C | `git cat-file -e origin/main:src/improvements/tests/useLeadRouting.test.tsx` falhou | garimpar |
| G11313 | `src/lib/abTesting.ts` | C | `git cat-file -e origin/main:src/lib/abTesting.ts` falhou | garimpar |
| G11314 | `src/lib/advancedValidation.ts` | C | `git cat-file -e origin/main:src/lib/advancedValidation.ts` falhou | garimpar |
| G11315 | `src/lib/aiVoiceAssistant.ts` | C | `git cat-file -e origin/main:src/lib/aiVoiceAssistant.ts` falhou | garimpar |
| G11316 | `src/lib/alerts.ts` | C | `git cat-file -e origin/main:src/lib/alerts.ts` falhou | garimpar |
| G11317 | `src/lib/analytics/events.ts` | C | `git cat-file -e origin/main:src/lib/analytics/events.ts` falhou | garimpar |
| G11318 | `src/lib/analytics/index.ts` | C | `git cat-file -e origin/main:src/lib/analytics/index.ts` falhou | garimpar |
| G11319 | `src/lib/analyticsTracking.ts` | C | `git cat-file -e origin/main:src/lib/analyticsTracking.ts` falhou | garimpar |
| G11320 | `src/lib/animationVariants.ts` | C | `git cat-file -e origin/main:src/lib/animationVariants.ts` falhou | garimpar |
| G11321 | `src/lib/animations.ts` | C | `git cat-file -e origin/main:src/lib/animations.ts` falhou | garimpar |
| G11322 | `src/lib/apiErrorHandler.ts` | C | `git cat-file -e origin/main:src/lib/apiErrorHandler.ts` falhou | garimpar |
| G11323 | `src/lib/arrayHelpers.ts` | C | `git cat-file -e origin/main:src/lib/arrayHelpers.ts` falhou | garimpar |
| G11324 | `src/lib/bi/mockData.ts` | C | `git cat-file -e origin/main:src/lib/bi/mockData.ts` falhou | garimpar |
| G11325 | `src/lib/bitrix24.ts` | C | `git cat-file -e origin/main:src/lib/bitrix24.ts` falhou | garimpar |
| G11326 | `src/lib/bundleOptimization.ts` | C | `git cat-file -e origin/main:src/lib/bundleOptimization.ts` falhou | garimpar |
| G11327 | `src/lib/bundling/chunks.ts` | C | `git cat-file -e origin/main:src/lib/bundling/chunks.ts` falhou | garimpar |
| G11328 | `src/lib/bundling/index.ts` | C | `git cat-file -e origin/main:src/lib/bundling/index.ts` falhou | garimpar |
| G11329 | `src/lib/cache/index.ts` | C | `git cat-file -e origin/main:src/lib/cache/index.ts` falhou | garimpar |
| G11330 | `src/lib/cache/queryCache.ts` | C | `git cat-file -e origin/main:src/lib/cache/queryCache.ts` falhou | garimpar |
| G11331 | `src/lib/cacheManager.ts` | C | `git cat-file -e origin/main:src/lib/cacheManager.ts` falhou | garimpar |
| G11332 | `src/lib/cacheOptimization.ts` | C | `git cat-file -e origin/main:src/lib/cacheOptimization.ts` falhou | garimpar |
| G11333 | `src/lib/cacheStrategyAdvanced.ts` | C | `git cat-file -e origin/main:src/lib/cacheStrategyAdvanced.ts` falhou | garimpar |
| G11334 | `src/lib/codeSplitting.ts` | C | `git cat-file -e origin/main:src/lib/codeSplitting.ts` falhou | garimpar |
| G11335 | `src/lib/codeSplittingIntegration.tsx` | C | `git cat-file -e origin/main:src/lib/codeSplittingIntegration.tsx` falhou | garimpar |
| G11336 | `src/lib/collaboration.ts` | C | `git cat-file -e origin/main:src/lib/collaboration.ts` falhou | garimpar |
| G11337 | `src/lib/contextual-toast.tsx` | C | `git cat-file -e origin/main:src/lib/contextual-toast.tsx` falhou | garimpar |
| G11338 | `src/lib/crud/index.ts` | C | `git cat-file -e origin/main:src/lib/crud/index.ts` falhou | garimpar |
| G11339 | `src/lib/csrfProtection.ts` | C | `git cat-file -e origin/main:src/lib/csrfProtection.ts` falhou | garimpar |
| G11340 | `src/lib/csvImporter.ts` | C | `git cat-file -e origin/main:src/lib/csvImporter.ts` falhou | garimpar |
| G11341 | `src/lib/currencyUtils.ts` | C | `git cat-file -e origin/main:src/lib/currencyUtils.ts` falhou | garimpar |
| G11342 | `src/lib/dataEncryption.ts` | C | `git cat-file -e origin/main:src/lib/dataEncryption.ts` falhou | garimpar |
| G11343 | `src/lib/dateUtils.ts` | C | `git cat-file -e origin/main:src/lib/dateUtils.ts` falhou | garimpar |
| G11344 | `src/lib/debounce.ts` | C | `git cat-file -e origin/main:src/lib/debounce.ts` falhou | garimpar |
| G11345 | `src/lib/errorTrackingEnhanced.ts` | C | `git cat-file -e origin/main:src/lib/errorTrackingEnhanced.ts` falhou | garimpar |
| G11346 | `src/lib/errors/errorHandler.ts` | C | `git cat-file -e origin/main:src/lib/errors/errorHandler.ts` falhou | garimpar |
| G11347 | `src/lib/errors/index.ts` | C | `git cat-file -e origin/main:src/lib/errors/index.ts` falhou | garimpar |
| G11348 | `src/lib/excelImporter.ts` | C | `git cat-file -e origin/main:src/lib/excelImporter.ts` falhou | garimpar |
| G11349 | `src/lib/exportData.ts` | C | `git cat-file -e origin/main:src/lib/exportData.ts` falhou | garimpar |
| G11350 | `src/lib/exportUtils.ts` | C | `git cat-file -e origin/main:src/lib/exportUtils.ts` falhou | garimpar |
| G11351 | `src/lib/featureFlags.ts` | C | `git cat-file -e origin/main:src/lib/featureFlags.ts` falhou | garimpar |
| G11352 | `src/lib/formatters.ts` | C | `git cat-file -e origin/main:src/lib/formatters.ts` falhou | garimpar |
| G11353 | `src/lib/healthCheck.ts` | C | `git cat-file -e origin/main:src/lib/healthCheck.ts` falhou | garimpar |
| G11354 | `src/lib/i18n.ts` | C | `git cat-file -e origin/main:src/lib/i18n.ts` falhou | garimpar |
| G11355 | `src/lib/i18n/index.ts` | C | `git cat-file -e origin/main:src/lib/i18n/index.ts` falhou | garimpar |
| G11356 | `src/lib/i18n/locales/en-US.json` | C | `git cat-file -e origin/main:src/lib/i18n/locales/en-US.json` falhou | garimpar |
| G11357 | `src/lib/i18n/locales/es-ES.json` | C | `git cat-file -e origin/main:src/lib/i18n/locales/es-ES.json` falhou | garimpar |
| G11358 | `src/lib/i18n/locales/pt-BR.json` | C | `git cat-file -e origin/main:src/lib/i18n/locales/pt-BR.json` falhou | garimpar |
| G11359 | `src/lib/imageOptimization.ts` | C | `git cat-file -e origin/main:src/lib/imageOptimization.ts` falhou | garimpar |
| G11360 | `src/lib/importData.ts` | C | `git cat-file -e origin/main:src/lib/importData.ts` falhou | garimpar |
| G11361 | `src/lib/inputSanitization.ts` | C | `git cat-file -e origin/main:src/lib/inputSanitization.ts` falhou | garimpar |
| G11362 | `src/lib/keyboard.ts` | C | `git cat-file -e origin/main:src/lib/keyboard.ts` falhou | garimpar |
| G11363 | `src/lib/lazyLoad.ts` | C | `git cat-file -e origin/main:src/lib/lazyLoad.ts` falhou | garimpar |
| G11364 | `src/lib/logger.ts` | C | `git cat-file -e origin/main:src/lib/logger.ts` falhou | garimpar |
| G11365 | `src/lib/memoryOptimization.ts` | C | `git cat-file -e origin/main:src/lib/memoryOptimization.ts` falhou | garimpar |
| G11366 | `src/lib/mockDetector.ts` | C | `git cat-file -e origin/main:src/lib/mockDetector.ts` falhou | garimpar |
| G11367 | `src/lib/navigationGuard.test.ts` | C | `git cat-file -e origin/main:src/lib/navigationGuard.test.ts` falhou | garimpar |
| G11368 | `src/lib/notificationSystem.ts` | C | `git cat-file -e origin/main:src/lib/notificationSystem.ts` falhou | garimpar |
| G11369 | `src/lib/offlineSupport.ts` | C | `git cat-file -e origin/main:src/lib/offlineSupport.ts` falhou | garimpar |
| G11370 | `src/lib/passwordPolicy.ts` | C | `git cat-file -e origin/main:src/lib/passwordPolicy.ts` falhou | garimpar |
| G11371 | `src/lib/pdfGenerator.ts` | C | `git cat-file -e origin/main:src/lib/pdfGenerator.ts` falhou | garimpar |
| G11372 | `src/lib/performanceMonitor.ts` | C | `git cat-file -e origin/main:src/lib/performanceMonitor.ts` falhou | garimpar |
| G11373 | `src/lib/performanceOptimizations.ts` | C | `git cat-file -e origin/main:src/lib/performanceOptimizations.ts` falhou | garimpar |
| G11374 | `src/lib/permissions.ts` | C | `git cat-file -e origin/main:src/lib/permissions.ts` falhou | garimpar |
| G11375 | `src/lib/prefetchIntegration.tsx` | C | `git cat-file -e origin/main:src/lib/prefetchIntegration.tsx` falhou | garimpar |
| G11376 | `src/lib/production-guards.ts` | C | `git cat-file -e origin/main:src/lib/production-guards.ts` falhou | garimpar |
| G11377 | `src/lib/race/getCelebrationIntensity.test.ts` | C | `git cat-file -e origin/main:src/lib/race/getCelebrationIntensity.test.ts` falhou | garimpar |
| G11378 | `src/lib/race/getCelebrationIntensity.ts` | C | `git cat-file -e origin/main:src/lib/race/getCelebrationIntensity.ts` falhou | garimpar |
| G11379 | `src/lib/rateLimit.ts` | C | `git cat-file -e origin/main:src/lib/rateLimit.ts` falhou | garimpar |
| G11380 | `src/lib/rateLimitEnhanced.ts` | C | `git cat-file -e origin/main:src/lib/rateLimitEnhanced.ts` falhou | garimpar |
| G11381 | `src/lib/rateLimiter.ts` | C | `git cat-file -e origin/main:src/lib/rateLimiter.ts` falhou | garimpar |
| G11382 | `src/lib/rateLimiting.ts` | C | `git cat-file -e origin/main:src/lib/rateLimiting.ts` falhou | garimpar |
| G11383 | `src/lib/retry.ts` | C | `git cat-file -e origin/main:src/lib/retry.ts` falhou | garimpar |
| G11384 | `src/lib/salesproSchemas.ts` | C | `git cat-file -e origin/main:src/lib/salesproSchemas.ts` falhou | garimpar |
| G11385 | `src/lib/schemas/commercial.test.ts` | C | `git cat-file -e origin/main:src/lib/schemas/commercial.test.ts` falhou | garimpar |
| G11386 | `src/lib/schemas/commercial.ts` | C | `git cat-file -e origin/main:src/lib/schemas/commercial.ts` falhou | garimpar |
| G11387 | `src/lib/searchEngine.ts` | C | `git cat-file -e origin/main:src/lib/searchEngine.ts` falhou | garimpar |
| G11388 | `src/lib/securityHeaders.ts` | C | `git cat-file -e origin/main:src/lib/securityHeaders.ts` falhou | garimpar |
| G11389 | `src/lib/sentry.ts` | C | `git cat-file -e origin/main:src/lib/sentry.ts` falhou | garimpar |
| G11390 | `src/lib/sessionManagement.ts` | C | `git cat-file -e origin/main:src/lib/sessionManagement.ts` falhou | garimpar |
| G11391 | `src/lib/softDelete.ts` | C | `git cat-file -e origin/main:src/lib/softDelete.ts` falhou | garimpar |
| G11392 | `src/lib/stringHelpers.ts` | C | `git cat-file -e origin/main:src/lib/stringHelpers.ts` falhou | garimpar |
| G11393 | `src/lib/textUtils.ts` | C | `git cat-file -e origin/main:src/lib/textUtils.ts` falhou | garimpar |
| G11394 | `src/lib/toastSystem.ts` | C | `git cat-file -e origin/main:src/lib/toastSystem.ts` falhou | garimpar |
| G11395 | `src/lib/useCountUp.ts` | C | `git cat-file -e origin/main:src/lib/useCountUp.ts` falhou | garimpar |
| G11396 | `src/lib/utils/arrays.ts` | C | `git cat-file -e origin/main:src/lib/utils/arrays.ts` falhou | garimpar |
| G11397 | `src/lib/utils/dates.ts` | C | `git cat-file -e origin/main:src/lib/utils/dates.ts` falhou | garimpar |
| G11398 | `src/lib/utils/index.ts` | C | `git cat-file -e origin/main:src/lib/utils/index.ts` falhou | garimpar |
| G11399 | `src/lib/utils/numbers.ts` | C | `git cat-file -e origin/main:src/lib/utils/numbers.ts` falhou | garimpar |
| G11400 | `src/lib/utils/strings.ts` | C | `git cat-file -e origin/main:src/lib/utils/strings.ts` falhou | garimpar |
| G11401 | `src/lib/validationSchemas.ts` | C | `git cat-file -e origin/main:src/lib/validationSchemas.ts` falhou | garimpar |
| G11402 | `src/lib/validations/index.ts` | C | `git cat-file -e origin/main:src/lib/validations/index.ts` falhou | garimpar |
| G11403 | `src/lib/validations/schemas.ts` | C | `git cat-file -e origin/main:src/lib/validations/schemas.ts` falhou | garimpar |
| G11404 | `src/lib/validators.ts` | C | `git cat-file -e origin/main:src/lib/validators.ts` falhou | garimpar |
| G11405 | `src/lib/voiceAssistant.ts` | C | `git cat-file -e origin/main:src/lib/voiceAssistant.ts` falhou | garimpar |
| G11406 | `src/lib/webhooks.ts` | C | `git cat-file -e origin/main:src/lib/webhooks.ts` falhou | garimpar |
| G11407 | `src/pages/AnimacoesDemo.tsx` | C | `git cat-file -e origin/main:src/pages/AnimacoesDemo.tsx` falhou | garimpar |
| G11408 | `src/pages/AuditTrailPage.tsx` | C | `git cat-file -e origin/main:src/pages/AuditTrailPage.tsx` falhou | garimpar |
| G11409 | `src/pages/BI.tsx` | C | `git cat-file -e origin/main:src/pages/BI.tsx` falhou | garimpar |
| G11410 | `src/pages/Bitrix24.tsx` | C | `git cat-file -e origin/main:src/pages/Bitrix24.tsx` falhou | garimpar |
| G11411 | `src/pages/RaceArena.tsx` | C | `git cat-file -e origin/main:src/pages/RaceArena.tsx` falhou | garimpar |
| G11412 | `src/pages/RetryTestStatusPage.tsx` | C | `git cat-file -e origin/main:src/pages/RetryTestStatusPage.tsx` falhou | garimpar |
| G11413 | `src/pages/Security2FA.tsx` | C | `git cat-file -e origin/main:src/pages/Security2FA.tsx` falhou | garimpar |
| G11414 | `src/pages/Settings/AuditTrailPage.tsx` | C | `git cat-file -e origin/main:src/pages/Settings/AuditTrailPage.tsx` falhou | garimpar |
| G11415 | `src/pages/Settings/TwoFactorSetup.tsx` | C | `git cat-file -e origin/main:src/pages/Settings/TwoFactorSetup.tsx` falhou | garimpar |
| G11416 | `src/pages/Settings/index.ts` | C | `git cat-file -e origin/main:src/pages/Settings/index.ts` falhou | garimpar |
| G11417 | `src/pages/TimesPerformance.tsx` | C | `git cat-file -e origin/main:src/pages/TimesPerformance.tsx` falhou | garimpar |
| G11418 | `src/pages/__tests__/DashboardRouting.test.tsx` | C | `git cat-file -e origin/main:src/pages/__tests__/DashboardRouting.test.tsx` falhou | garimpar |
| G11419 | `src/pages/_winloss_scratch.ts` | C | `git cat-file -e origin/main:src/pages/_winloss_scratch.ts` falhou | garimpar |
| G11420 | `src/performance/cacheStrategy.ts` | C | `git cat-file -e origin/main:src/performance/cacheStrategy.ts` falhou | garimpar |
| G11421 | `src/performance/codeSplittingIntegration.ts` | C | `git cat-file -e origin/main:src/performance/codeSplittingIntegration.ts` falhou | garimpar |
| G11422 | `src/performance/performanceOptimizations.ts` | C | `git cat-file -e origin/main:src/performance/performanceOptimizations.ts` falhou | garimpar |
| G11423 | `src/performance/prefetchIntegration.ts` | C | `git cat-file -e origin/main:src/performance/prefetchIntegration.ts` falhou | garimpar |
| G11424 | `src/performance/virtualScrolling.ts` | C | `git cat-file -e origin/main:src/performance/virtualScrolling.ts` falhou | garimpar |
| G11425 | `src/routes/lazy-routes.tsx` | C | `git cat-file -e origin/main:src/routes/lazy-routes.tsx` falhou | garimpar |
| G11426 | `src/services/ErrorMonitoring.ts` | C | `git cat-file -e origin/main:src/services/ErrorMonitoring.ts` falhou | garimpar |
| G11427 | `src/services/activityService.ts` | C | `git cat-file -e origin/main:src/services/activityService.ts` falhou | garimpar |
| G11428 | `src/services/goalsService.test.ts` | C | `git cat-file -e origin/main:src/services/goalsService.test.ts` falhou | garimpar |
| G11429 | `src/services/goalsService.ts` | C | `git cat-file -e origin/main:src/services/goalsService.ts` falhou | garimpar |
| G11430 | `src/services/leaguesService.ts` | C | `git cat-file -e origin/main:src/services/leaguesService.ts` falhou | garimpar |
| G11431 | `src/styles/animations.css` | C | `git cat-file -e origin/main:src/styles/animations.css` falhou | garimpar |
| G11432 | `src/styles/tokens.css` | C | `git cat-file -e origin/main:src/styles/tokens.css` falhou | garimpar |
| G11433 | `src/styles/utilities.css` | C | `git cat-file -e origin/main:src/styles/utilities.css` falhou | garimpar |
| G11434 | `src/test/business/business-logic.test.ts` | C | `git cat-file -e origin/main:src/test/business/business-logic.test.ts` falhou | garimpar |
| G11435 | `src/test/components/AISalesCoachWidget.test.tsx` | C | `git cat-file -e origin/main:src/test/components/AISalesCoachWidget.test.tsx` falhou | garimpar |
| G11436 | `src/test/components/AppSidebar.test.tsx` | C | `git cat-file -e origin/main:src/test/components/AppSidebar.test.tsx` falhou | garimpar |
| G11437 | `src/test/components/Breadcrumbs.test.tsx` | C | `git cat-file -e origin/main:src/test/components/Breadcrumbs.test.tsx` falhou | garimpar |
| G11438 | `src/test/components/Button.test.tsx` | C | `git cat-file -e origin/main:src/test/components/Button.test.tsx` falhou | garimpar |
| G11439 | `src/test/components/Card.test.tsx` | C | `git cat-file -e origin/main:src/test/components/Card.test.tsx` falhou | garimpar |
| G11440 | `src/test/components/DashboardEmptyState.test.tsx` | C | `git cat-file -e origin/main:src/test/components/DashboardEmptyState.test.tsx` falhou | garimpar |
| G11441 | `src/test/components/DashboardEmptyStateIllustrations.test.tsx` | C | `git cat-file -e origin/main:src/test/components/DashboardEmptyStateIllustrations.test.tsx` falhou | garimpar |
| G11442 | `src/test/components/DashboardEmptyStateV2.test.tsx` | C | `git cat-file -e origin/main:src/test/components/DashboardEmptyStateV2.test.tsx` falhou | garimpar |
| G11443 | `src/test/components/DashboardPriorities.test.tsx` | C | `git cat-file -e origin/main:src/test/components/DashboardPriorities.test.tsx` falhou | garimpar |
| G11444 | `src/test/components/DashboardSection.test.tsx` | C | `git cat-file -e origin/main:src/test/components/DashboardSection.test.tsx` falhou | garimpar |
| G11445 | `src/test/components/DesignSystem.test.tsx` | C | `git cat-file -e origin/main:src/test/components/DesignSystem.test.tsx` falhou | garimpar |
| G11446 | `src/test/components/DesktopTopBar.test.tsx` | C | `git cat-file -e origin/main:src/test/components/DesktopTopBar.test.tsx` falhou | garimpar |
| G11447 | `src/test/components/IndexDashboard.test.tsx` | C | `git cat-file -e origin/main:src/test/components/IndexDashboard.test.tsx` falhou | garimpar |
| G11448 | `src/test/components/MainLayout.test.tsx` | C | `git cat-file -e origin/main:src/test/components/MainLayout.test.tsx` falhou | garimpar |
| G11449 | `src/test/components/MainLayoutV2.test.tsx` | C | `git cat-file -e origin/main:src/test/components/MainLayoutV2.test.tsx` falhou | garimpar |
| G11450 | `src/test/components/MiniSparkline.test.tsx` | C | `git cat-file -e origin/main:src/test/components/MiniSparkline.test.tsx` falhou | garimpar |
| G11451 | `src/test/components/MobileNavigation.test.tsx` | C | `git cat-file -e origin/main:src/test/components/MobileNavigation.test.tsx` falhou | garimpar |
| G11452 | `src/test/components/SalesChart.test.tsx` | C | `git cat-file -e origin/main:src/test/components/SalesChart.test.tsx` falhou | garimpar |
| G11453 | `src/test/components/SalesForecast.test.tsx` | C | `git cat-file -e origin/main:src/test/components/SalesForecast.test.tsx` falhou | garimpar |
| G11454 | `src/test/components/ScrollToTop.test.tsx` | C | `git cat-file -e origin/main:src/test/components/ScrollToTop.test.tsx` falhou | garimpar |
| G11455 | `src/test/components/Sonner.test.tsx` | C | `git cat-file -e origin/main:src/test/components/Sonner.test.tsx` falhou | garimpar |
| G11456 | `src/test/components/StatCard.test.tsx` | C | `git cat-file -e origin/main:src/test/components/StatCard.test.tsx` falhou | garimpar |
| G11457 | `src/test/components/StatCardEnhanced.test.tsx` | C | `git cat-file -e origin/main:src/test/components/StatCardEnhanced.test.tsx` falhou | garimpar |
| G11458 | `src/test/components/StatCardSparkline.test.tsx` | C | `git cat-file -e origin/main:src/test/components/StatCardSparkline.test.tsx` falhou | garimpar |
| G11459 | `src/test/components/winloss/AtRiskSortOrder.test.ts` | C | `git cat-file -e origin/main:src/test/components/winloss/AtRiskSortOrder.test.ts` falhou | garimpar |
| G11460 | `src/test/components/winloss/DashboardLayoutEditor.test.tsx` | C | `git cat-file -e origin/main:src/test/components/winloss/DashboardLayoutEditor.test.tsx` falhou | garimpar |
| G11461 | `src/test/components/winloss/RiskCompareModal.test.tsx` | C | `git cat-file -e origin/main:src/test/components/winloss/RiskCompareModal.test.tsx` falhou | garimpar |
| G11462 | `src/test/components/winloss/ScenarioChartKey.test.ts` | C | `git cat-file -e origin/main:src/test/components/winloss/ScenarioChartKey.test.ts` falhou | garimpar |
| G11463 | `src/test/components/winloss/ScenarioForecastAuditPanelPersistence.test.tsx` | C | `git cat-file -e origin/main:src/test/components/winloss/ScenarioForecastAuditPanelPersistence.test.tsx` falhou | garimpar |
| G11464 | `src/test/components/winloss/ScenarioForecastBandModeSwitch.test.tsx` | C | `git cat-file -e origin/main:src/test/components/winloss/ScenarioForecastBandModeSwitch.test.tsx` falhou | garimpar |
| G11465 | `src/test/components/winloss/ScenarioForecastChartKey.test.tsx` | C | `git cat-file -e origin/main:src/test/components/winloss/ScenarioForecastChartKey.test.tsx` falhou | garimpar |
| G11466 | `src/test/components/winloss/ScenarioForecastConfidenceLevel.test.tsx` | C | `git cat-file -e origin/main:src/test/components/winloss/ScenarioForecastConfidenceLevel.test.tsx` falhou | garimpar |
| G11467 | `src/test/components/winloss/ScenarioForecastPersistence.test.tsx` | C | `git cat-file -e origin/main:src/test/components/winloss/ScenarioForecastPersistence.test.tsx` falhou | garimpar |
| G11468 | `src/test/components/winloss/WinLossFiltersResetView.test.tsx` | C | `git cat-file -e origin/main:src/test/components/winloss/WinLossFiltersResetView.test.tsx` falhou | garimpar |
| G11469 | `src/test/constants/constants.test.ts` | C | `git cat-file -e origin/main:src/test/constants/constants.test.ts` falhou | garimpar |
| G11470 | `src/test/factories/factories.test.ts` | C | `git cat-file -e origin/main:src/test/factories/factories.test.ts` falhou | garimpar |
| G11471 | `src/test/hooks/atRiskPresets.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/atRiskPresets.test.ts` falhou | garimpar |
| G11472 | `src/test/hooks/atRiskSeverityFilter.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/atRiskSeverityFilter.test.ts` falhou | garimpar |
| G11473 | `src/test/hooks/atRiskSortBy.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/atRiskSortBy.test.ts` falhou | garimpar |
| G11474 | `src/test/hooks/useAtRiskSettings.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useAtRiskSettings.test.ts` falhou | garimpar |
| G11475 | `src/test/hooks/useBackoffJitter.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useBackoffJitter.test.ts` falhou | garimpar |
| G11476 | `src/test/hooks/useBackoffMaxDelayCap.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useBackoffMaxDelayCap.test.ts` falhou | garimpar |
| G11477 | `src/test/hooks/useCircuitBreaker.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useCircuitBreaker.test.ts` falhou | garimpar |
| G11478 | `src/test/hooks/useCountUp.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useCountUp.test.ts` falhou | garimpar |
| G11479 | `src/test/hooks/useDebouncedValue.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useDebouncedValue.test.ts` falhou | garimpar |
| G11480 | `src/test/hooks/useLoginRateLimiter.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useLoginRateLimiter.test.ts` falhou | garimpar |
| G11481 | `src/test/hooks/useMediaQuery.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useMediaQuery.test.ts` falhou | garimpar |
| G11482 | `src/test/hooks/usePagination.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/usePagination.test.ts` falhou | garimpar |
| G11483 | `src/test/hooks/useQueryPerformance.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useQueryPerformance.test.ts` falhou | garimpar |
| G11484 | `src/test/hooks/useSalesData.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useSalesData.test.ts` falhou | garimpar |
| G11485 | `src/test/hooks/useSyncedSetting.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useSyncedSetting.test.ts` falhou | garimpar |
| G11486 | `src/test/hooks/useUserDashboardLayout.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useUserDashboardLayout.test.ts` falhou | garimpar |
| G11487 | `src/test/hooks/useWinLossScenarios.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useWinLossScenarios.test.ts` falhou | garimpar |
| G11488 | `src/test/hooks/useWinLossViewPrefs.test.ts` | C | `git cat-file -e origin/main:src/test/hooks/useWinLossViewPrefs.test.ts` falhou | garimpar |
| G11489 | `src/test/lib/csvExport.test.ts` | C | `git cat-file -e origin/main:src/test/lib/csvExport.test.ts` falhou | garimpar |
| G11490 | `src/test/lib/excelExporter.test.ts` | C | `git cat-file -e origin/main:src/test/lib/excelExporter.test.ts` falhou | garimpar |
| G11491 | `src/test/lib/gamification.test.ts` | C | `git cat-file -e origin/main:src/test/lib/gamification.test.ts` falhou | garimpar |
| G11492 | `src/test/lib/riskReasons.test.ts` | C | `git cat-file -e origin/main:src/test/lib/riskReasons.test.ts` falhou | garimpar |
| G11493 | `src/test/lib/riskSeverity.test.ts` | C | `git cat-file -e origin/main:src/test/lib/riskSeverity.test.ts` falhou | garimpar |
| G11494 | `src/test/lib/riskSeverityExplain.test.ts` | C | `git cat-file -e origin/main:src/test/lib/riskSeverityExplain.test.ts` falhou | garimpar |
| G11495 | `src/test/lib/utils.test.ts` | C | `git cat-file -e origin/main:src/test/lib/utils.test.ts` falhou | garimpar |
| G11496 | `src/test/modules/abc-analysis.test.ts` | C | `git cat-file -e origin/main:src/test/modules/abc-analysis.test.ts` falhou | garimpar |
| G11497 | `src/test/modules/accessibility-wcag.test.ts` | C | `git cat-file -e origin/main:src/test/modules/accessibility-wcag.test.ts` falhou | garimpar |
| G11498 | `src/test/modules/activities-module.test.ts` | C | `git cat-file -e origin/main:src/test/modules/activities-module.test.ts` falhou | garimpar |
| G11499 | `src/test/modules/ai-copilot-proactive.test.ts` | C | `git cat-file -e origin/main:src/test/modules/ai-copilot-proactive.test.ts` falhou | garimpar |
| G11500 | `src/test/modules/analytics-engine.test.ts` | C | `git cat-file -e origin/main:src/test/modules/analytics-engine.test.ts` falhou | garimpar |
| G11501 | `src/test/modules/auth-flows.test.ts` | C | `git cat-file -e origin/main:src/test/modules/auth-flows.test.ts` falhou | garimpar |
| G11502 | `src/test/modules/automation-engine.test.ts` | C | `git cat-file -e origin/main:src/test/modules/automation-engine.test.ts` falhou | garimpar |
| G11503 | `src/test/modules/bi-dashboards.test.ts` | C | `git cat-file -e origin/main:src/test/modules/bi-dashboards.test.ts` falhou | garimpar |
| G11504 | `src/test/modules/bitrix24-integration.test.ts` | C | `git cat-file -e origin/main:src/test/modules/bitrix24-integration.test.ts` falhou | garimpar |
| G11505 | `src/test/modules/business-calculations.test.ts` | C | `git cat-file -e origin/main:src/test/modules/business-calculations.test.ts` falhou | garimpar |
| G11506 | `src/test/modules/cadence-email-tracking.test.ts` | C | `git cat-file -e origin/main:src/test/modules/cadence-email-tracking.test.ts` falhou | garimpar |
| G11507 | `src/test/modules/cadence-integration.test.ts` | C | `git cat-file -e origin/main:src/test/modules/cadence-integration.test.ts` falhou | garimpar |
| G11508 | `src/test/modules/cadence-mutations.test.ts` | C | `git cat-file -e origin/main:src/test/modules/cadence-mutations.test.ts` falhou | garimpar |
| G11509 | `src/test/modules/cadence-ui-components.test.ts` | C | `git cat-file -e origin/main:src/test/modules/cadence-ui-components.test.ts` falhou | garimpar |
| G11510 | `src/test/modules/cadence-workflow.test.ts` | C | `git cat-file -e origin/main:src/test/modules/cadence-workflow.test.ts` falhou | garimpar |
| G11511 | `src/test/modules/calendar-scheduling.test.ts` | C | `git cat-file -e origin/main:src/test/modules/calendar-scheduling.test.ts` falhou | garimpar |
| G11512 | `src/test/modules/churn-prediction-logic.test.ts` | C | `git cat-file -e origin/main:src/test/modules/churn-prediction-logic.test.ts` falhou | garimpar |
| G11513 | `src/test/modules/client-management.test.ts` | C | `git cat-file -e origin/main:src/test/modules/client-management.test.ts` falhou | garimpar |
| G11514 | `src/test/modules/closing-time.test.ts` | C | `git cat-file -e origin/main:src/test/modules/closing-time.test.ts` falhou | garimpar |
| G11515 | `src/test/modules/coaching-playbooks.test.ts` | C | `git cat-file -e origin/main:src/test/modules/coaching-playbooks.test.ts` falhou | garimpar |
| G11516 | `src/test/modules/commission-goals.test.ts` | C | `git cat-file -e origin/main:src/test/modules/commission-goals.test.ts` falhou | garimpar |
| G11517 | `src/test/modules/competitive-features.test.ts` | C | `git cat-file -e origin/main:src/test/modules/competitive-features.test.ts` falhou | garimpar |
| G11518 | `src/test/modules/constants-validation.test.ts` | C | `git cat-file -e origin/main:src/test/modules/constants-validation.test.ts` falhou | garimpar |
| G11519 | `src/test/modules/data-import-export.test.ts` | C | `git cat-file -e origin/main:src/test/modules/data-import-export.test.ts` falhou | garimpar |
| G11520 | `src/test/modules/data-integrity.test.ts` | C | `git cat-file -e origin/main:src/test/modules/data-integrity.test.ts` falhou | garimpar |
| G11521 | `src/test/modules/data-visualization.test.ts` | C | `git cat-file -e origin/main:src/test/modules/data-visualization.test.ts` falhou | garimpar |
| G11522 | `src/test/modules/date-formatting.test.ts` | C | `git cat-file -e origin/main:src/test/modules/date-formatting.test.ts` falhou | garimpar |
| G11523 | `src/test/modules/deal-card-integration.test.ts` | C | `git cat-file -e origin/main:src/test/modules/deal-card-integration.test.ts` falhou | garimpar |
| G11524 | `src/test/modules/deal-probability.test.ts` | C | `git cat-file -e origin/main:src/test/modules/deal-probability.test.ts` falhou | garimpar |
| G11525 | `src/test/modules/deal-velocity-forecast.test.ts` | C | `git cat-file -e origin/main:src/test/modules/deal-velocity-forecast.test.ts` falhou | garimpar |
| G11526 | `src/test/modules/demand-forecast.test.ts` | C | `git cat-file -e origin/main:src/test/modules/demand-forecast.test.ts` falhou | garimpar |
| G11527 | `src/test/modules/digital-signatures.test.ts` | C | `git cat-file -e origin/main:src/test/modules/digital-signatures.test.ts` falhou | garimpar |
| G11528 | `src/test/modules/edge-cases-boundary.test.ts` | C | `git cat-file -e origin/main:src/test/modules/edge-cases-boundary.test.ts` falhou | garimpar |
| G11529 | `src/test/modules/edge-function-validation.test.ts` | C | `git cat-file -e origin/main:src/test/modules/edge-function-validation.test.ts` falhou | garimpar |
| G11530 | `src/test/modules/email-tracking.test.ts` | C | `git cat-file -e origin/main:src/test/modules/email-tracking.test.ts` falhou | garimpar |
| G11531 | `src/test/modules/error-handling-resilience.test.ts` | C | `git cat-file -e origin/main:src/test/modules/error-handling-resilience.test.ts` falhou | garimpar |
| G11532 | `src/test/modules/evolution-curves.test.ts` | C | `git cat-file -e origin/main:src/test/modules/evolution-curves.test.ts` falhou | garimpar |
| G11533 | `src/test/modules/export-systems.test.ts` | C | `git cat-file -e origin/main:src/test/modules/export-systems.test.ts` falhou | garimpar |
| G11534 | `src/test/modules/focus-mode.test.ts` | C | `git cat-file -e origin/main:src/test/modules/focus-mode.test.ts` falhou | garimpar |
| G11535 | `src/test/modules/follow-up-components.test.ts` | C | `git cat-file -e origin/main:src/test/modules/follow-up-components.test.ts` falhou | garimpar |
| G11536 | `src/test/modules/follow-up-integration.test.ts` | C | `git cat-file -e origin/main:src/test/modules/follow-up-integration.test.ts` falhou | garimpar |
| G11537 | `src/test/modules/follow-up-types.test.ts` | C | `git cat-file -e origin/main:src/test/modules/follow-up-types.test.ts` falhou | garimpar |
| G11538 | `src/test/modules/forecast-analytics.test.ts` | C | `git cat-file -e origin/main:src/test/modules/forecast-analytics.test.ts` falhou | garimpar |
| G11539 | `src/test/modules/form-validation.test.ts` | C | `git cat-file -e origin/main:src/test/modules/form-validation.test.ts` falhou | garimpar |
| G11540 | `src/test/modules/funnel-analysis.test.ts` | C | `git cat-file -e origin/main:src/test/modules/funnel-analysis.test.ts` falhou | garimpar |
| G11541 | `src/test/modules/gamification-components.test.ts` | C | `git cat-file -e origin/main:src/test/modules/gamification-components.test.ts` falhou | garimpar |
| G11542 | `src/test/modules/gamification-integration.test.ts` | C | `git cat-file -e origin/main:src/test/modules/gamification-integration.test.ts` falhou | garimpar |
| G11543 | `src/test/modules/internationalization-formatting.test.ts` | C | `git cat-file -e origin/main:src/test/modules/internationalization-formatting.test.ts` falhou | garimpar |
| G11544 | `src/test/modules/inventory-supply-chain.test.ts` | C | `git cat-file -e origin/main:src/test/modules/inventory-supply-chain.test.ts` falhou | garimpar |
| G11545 | `src/test/modules/kanban-board.test.ts` | C | `git cat-file -e origin/main:src/test/modules/kanban-board.test.ts` falhou | garimpar |
| G11546 | `src/test/modules/lead-scoring-dashboard.test.ts` | C | `git cat-file -e origin/main:src/test/modules/lead-scoring-dashboard.test.ts` falhou | garimpar |
| G11547 | `src/test/modules/lead-scoring-edge-function.test.ts` | C | `git cat-file -e origin/main:src/test/modules/lead-scoring-edge-function.test.ts` falhou | garimpar |
| G11548 | `src/test/modules/lead-scoring-hook-logic.test.ts` | C | `git cat-file -e origin/main:src/test/modules/lead-scoring-hook-logic.test.ts` falhou | garimpar |
| G11549 | `src/test/modules/lead-scoring.test.ts` | C | `git cat-file -e origin/main:src/test/modules/lead-scoring.test.ts` falhou | garimpar |
| G11550 | `src/test/modules/mobile-responsive.test.ts` | C | `git cat-file -e origin/main:src/test/modules/mobile-responsive.test.ts` falhou | garimpar |
| G11551 | `src/test/modules/navigation-advanced.test.ts` | C | `git cat-file -e origin/main:src/test/modules/navigation-advanced.test.ts` falhou | garimpar |
| G11552 | `src/test/modules/next-best-action-advanced.test.ts` | C | `git cat-file -e origin/main:src/test/modules/next-best-action-advanced.test.ts` falhou | garimpar |
| G11553 | `src/test/modules/next-best-action-component.test.ts` | C | `git cat-file -e origin/main:src/test/modules/next-best-action-component.test.ts` falhou | garimpar |
| G11554 | `src/test/modules/next-best-action.test.ts` | C | `git cat-file -e origin/main:src/test/modules/next-best-action.test.ts` falhou | garimpar |
| G11555 | `src/test/modules/notification-preferences.test.ts` | C | `git cat-file -e origin/main:src/test/modules/notification-preferences.test.ts` falhou | garimpar |
| G11556 | `src/test/modules/notification-system.test.ts` | C | `git cat-file -e origin/main:src/test/modules/notification-system.test.ts` falhou | garimpar |
| G11557 | `src/test/modules/onboarding-checklist.test.ts` | C | `git cat-file -e origin/main:src/test/modules/onboarding-checklist.test.ts` falhou | garimpar |
| G11558 | `src/test/modules/onboarding-tour.test.ts` | C | `git cat-file -e origin/main:src/test/modules/onboarding-tour.test.ts` falhou | garimpar |
| G11559 | `src/test/modules/permissions-rbac.test.ts` | C | `git cat-file -e origin/main:src/test/modules/permissions-rbac.test.ts` falhou | garimpar |
| G11560 | `src/test/modules/pipeline-logic.test.ts` | C | `git cat-file -e origin/main:src/test/modules/pipeline-logic.test.ts` falhou | garimpar |
| G11561 | `src/test/modules/pipeline-stages.test.ts` | C | `git cat-file -e origin/main:src/test/modules/pipeline-stages.test.ts` falhou | garimpar |
| G11562 | `src/test/modules/product-analytics-hooks.test.ts` | C | `git cat-file -e origin/main:src/test/modules/product-analytics-hooks.test.ts` falhou | garimpar |
| G11563 | `src/test/modules/product-icp.test.ts` | C | `git cat-file -e origin/main:src/test/modules/product-icp.test.ts` falhou | garimpar |
| G11564 | `src/test/modules/progressive-goals.test.ts` | C | `git cat-file -e origin/main:src/test/modules/progressive-goals.test.ts` falhou | garimpar |
| G11565 | `src/test/modules/pwa-offline-performance.test.ts` | C | `git cat-file -e origin/main:src/test/modules/pwa-offline-performance.test.ts` falhou | garimpar |
| G11566 | `src/test/modules/quote-system.test.ts` | C | `git cat-file -e origin/main:src/test/modules/quote-system.test.ts` falhou | garimpar |
| G11567 | `src/test/modules/realtime-websocket.test.ts` | C | `git cat-file -e origin/main:src/test/modules/realtime-websocket.test.ts` falhou | garimpar |
| G11568 | `src/test/modules/recent-improvements.test.ts` | C | `git cat-file -e origin/main:src/test/modules/recent-improvements.test.ts` falhou | garimpar |
| G11569 | `src/test/modules/reporting-exports.test.ts` | C | `git cat-file -e origin/main:src/test/modules/reporting-exports.test.ts` falhou | garimpar |
| G11570 | `src/test/modules/roi-dashboard.test.ts` | C | `git cat-file -e origin/main:src/test/modules/roi-dashboard.test.ts` falhou | garimpar |
| G11571 | `src/test/modules/routing-navigation-guards.test.ts` | C | `git cat-file -e origin/main:src/test/modules/routing-navigation-guards.test.ts` falhou | garimpar |
| G11572 | `src/test/modules/sale-notification-elite.test.ts` | C | `git cat-file -e origin/main:src/test/modules/sale-notification-elite.test.ts` falhou | garimpar |
| G11573 | `src/test/modules/sales-streaks.test.ts` | C | `git cat-file -e origin/main:src/test/modules/sales-streaks.test.ts` falhou | garimpar |
| G11574 | `src/test/modules/sdr-closer-workflows.test.ts` | C | `git cat-file -e origin/main:src/test/modules/sdr-closer-workflows.test.ts` falhou | garimpar |
| G11575 | `src/test/modules/search-filter-sort.test.ts` | C | `git cat-file -e origin/main:src/test/modules/search-filter-sort.test.ts` falhou | garimpar |
| G11576 | `src/test/modules/security-advanced.test.ts` | C | `git cat-file -e origin/main:src/test/modules/security-advanced.test.ts` falhou | garimpar |
| G11577 | `src/test/modules/session-auth-security.test.ts` | C | `git cat-file -e origin/main:src/test/modules/session-auth-security.test.ts` falhou | garimpar |
| G11578 | `src/test/modules/stagnant-deal-alert.test.ts` | C | `git cat-file -e origin/main:src/test/modules/stagnant-deal-alert.test.ts` falhou | garimpar |
| G11579 | `src/test/modules/supabase-mock.test.ts` | C | `git cat-file -e origin/main:src/test/modules/supabase-mock.test.ts` falhou | garimpar |
| G11580 | `src/test/modules/supplier-pricing.test.ts` | C | `git cat-file -e origin/main:src/test/modules/supplier-pricing.test.ts` falhou | garimpar |
| G11581 | `src/test/modules/task-management.test.ts` | C | `git cat-file -e origin/main:src/test/modules/task-management.test.ts` falhou | garimpar |
| G11582 | `src/test/modules/team-portfolio.test.ts` | C | `git cat-file -e origin/main:src/test/modules/team-portfolio.test.ts` falhou | garimpar |
| G11583 | `src/test/modules/theme-dashboard-custom.test.ts` | C | `git cat-file -e origin/main:src/test/modules/theme-dashboard-custom.test.ts` falhou | garimpar |
| G11584 | `src/test/modules/ui-patterns.test.ts` | C | `git cat-file -e origin/main:src/test/modules/ui-patterns.test.ts` falhou | garimpar |
| G11585 | `src/test/modules/win-loss-analysis.test.ts` | C | `git cat-file -e origin/main:src/test/modules/win-loss-analysis.test.ts` falhou | garimpar |
| G11586 | `src/test/modules/workflow-rules.test.ts` | C | `git cat-file -e origin/main:src/test/modules/workflow-rules.test.ts` falhou | garimpar |
| G11587 | `src/test/navigation/navigation.test.ts` | C | `git cat-file -e origin/main:src/test/navigation/navigation.test.ts` falhou | garimpar |
| G11588 | `src/test/security/security.test.ts` | C | `git cat-file -e origin/main:src/test/security/security.test.ts` falhou | garimpar |
| G11589 | `src/test/test-utils.ts` | C | `git cat-file -e origin/main:src/test/test-utils.ts` falhou | garimpar |
| G11590 | `src/test/test-utils.tsx` | C | `git cat-file -e origin/main:src/test/test-utils.tsx` falhou | garimpar |
| G11591 | `src/test/types/types.test.ts` | C | `git cat-file -e origin/main:src/test/types/types.test.ts` falhou | garimpar |
| G11592 | `src/types/__tests__/winloss-replay-contract.test.ts` | C | `git cat-file -e origin/main:src/types/__tests__/winloss-replay-contract.test.ts` falhou | garimpar |
| G11593 | `src/types/activity.ts` | C | `git cat-file -e origin/main:src/types/activity.ts` falhou | garimpar |
| G11594 | `src/types/commercial.ts` | C | `git cat-file -e origin/main:src/types/commercial.ts` falhou | garimpar |
| G11595 | `src/types/winloss-replay-contract.ts` | C | `git cat-file -e origin/main:src/types/winloss-replay-contract.ts` falhou | garimpar |
| G11596 | `src/ui-ux/animationsIntegration.ts` | C | `git cat-file -e origin/main:src/ui-ux/animationsIntegration.ts` falhou | garimpar |
| G11597 | `src/ui-ux/ariaLabels.ts` | C | `git cat-file -e origin/main:src/ui-ux/ariaLabels.ts` falhou | garimpar |
| G11598 | `src/ui-ux/emptyStatesIntegration.ts` | C | `git cat-file -e origin/main:src/ui-ux/emptyStatesIntegration.ts` falhou | garimpar |
| G11599 | `src/ui-ux/skeletonIntegration.ts` | C | `git cat-file -e origin/main:src/ui-ux/skeletonIntegration.ts` falhou | garimpar |
| G11600 | `src/ui-ux/toastSystem.ts` | C | `git cat-file -e origin/main:src/ui-ux/toastSystem.ts` falhou | garimpar |
| G11601 | `src/utils/fuzzing.test.ts` | C | `git cat-file -e origin/main:src/utils/fuzzing.test.ts` falhou | garimpar |
| G11602 | `src/utils/fuzzing.ts` | C | `git cat-file -e origin/main:src/utils/fuzzing.ts` falhou | garimpar |
| G11603 | `src/utils/gamificationExport.ts` | C | `git cat-file -e origin/main:src/utils/gamificationExport.ts` falhou | garimpar |
| G11604 | `src/utils/performanceExport.ts` | C | `git cat-file -e origin/main:src/utils/performanceExport.ts` falhou | garimpar |
| G11605 | `src/utils/supabase-helpers.ts` | C | `git cat-file -e origin/main:src/utils/supabase-helpers.ts` falhou | garimpar |
| G11606 | `supabase-staging.toml` | C | `git cat-file -e origin/main:supabase-staging.toml` falhou | garimpar |
| G11607 | `supabase/.temp/cli-latest` | C | `git cat-file -e origin/main:supabase/.temp/cli-latest` falhou | garimpar |
| G11608 | `supabase/.temp/gotrue-version` | C | `git cat-file -e origin/main:supabase/.temp/gotrue-version` falhou | garimpar |
| G11609 | `supabase/.temp/linked-project.json` | C | `git cat-file -e origin/main:supabase/.temp/linked-project.json` falhou | garimpar |
| G11610 | `supabase/.temp/pooler-url` | C | `git cat-file -e origin/main:supabase/.temp/pooler-url` falhou | garimpar |
| G11611 | `supabase/.temp/postgres-version` | C | `git cat-file -e origin/main:supabase/.temp/postgres-version` falhou | garimpar |
| G11612 | `supabase/.temp/project-ref` | C | `git cat-file -e origin/main:supabase/.temp/project-ref` falhou | garimpar |
| G11613 | `supabase/.temp/rest-version` | C | `git cat-file -e origin/main:supabase/.temp/rest-version` falhou | garimpar |
| G11614 | `supabase/.temp/storage-migration` | C | `git cat-file -e origin/main:supabase/.temp/storage-migration` falhou | garimpar |
| G11615 | `supabase/.temp/storage-version` | C | `git cat-file -e origin/main:supabase/.temp/storage-version` falhou | garimpar |
| G11616 | `supabase/functions/_shared/contracts.ts` | C | `git cat-file -e origin/main:supabase/functions/_shared/contracts.ts` falhou | garimpar |
| G11617 | `supabase/functions/_shared/telemetry.ts` | C | `git cat-file -e origin/main:supabase/functions/_shared/telemetry.ts` falhou | garimpar |
| G11618 | `supabase/functions/bitrix24-oauth/index.ts` | C | `git cat-file -e origin/main:supabase/functions/bitrix24-oauth/index.ts` falhou | garimpar |
| G11619 | `supabase/functions/bitrix24-oauth/persistencia-tokens.ts` | C | `git cat-file -e origin/main:supabase/functions/bitrix24-oauth/persistencia-tokens.ts` falhou | garimpar |
| G11620 | `supabase/functions/bitrix24-oauth/persistencia_tokens_test.ts` | C | `git cat-file -e origin/main:supabase/functions/bitrix24-oauth/persistencia_tokens_test.ts` falhou | garimpar |
| G11621 | `supabase/functions/bitrix24-sync/config_guard_test.ts` | C | `git cat-file -e origin/main:supabase/functions/bitrix24-sync/config_guard_test.ts` falhou | garimpar |
| G11622 | `supabase/functions/bitrix24-sync/index.ts` | C | `git cat-file -e origin/main:supabase/functions/bitrix24-sync/index.ts` falhou | garimpar |
| G11623 | `supabase/functions/bitrix24-sync/validacao-token.ts` | C | `git cat-file -e origin/main:supabase/functions/bitrix24-sync/validacao-token.ts` falhou | garimpar |
| G11624 | `supabase/functions/bitrix24-sync/validacao_token_test.ts` | C | `git cat-file -e origin/main:supabase/functions/bitrix24-sync/validacao_token_test.ts` falhou | garimpar |
| G11625 | `supabase/functions/calibrate-win-probabilities/index.ts` | C | `git cat-file -e origin/main:supabase/functions/calibrate-win-probabilities/index.ts` falhou | garimpar |
| G11626 | `supabase/functions/create-test-users/index.ts` | C | `git cat-file -e origin/main:supabase/functions/create-test-users/index.ts` falhou | garimpar |
| G11627 | `supabase/functions/migrate-helper/index.ts` | C | `git cat-file -e origin/main:supabase/functions/migrate-helper/index.ts` falhou | garimpar |
| G11628 | `supabase/functions/migrate-helper/security_test.ts` | C | `git cat-file -e origin/main:supabase/functions/migrate-helper/security_test.ts` falhou | garimpar |
| G11629 | `supabase/functions/refresh-stage-baselines/index.ts` | C | `git cat-file -e origin/main:supabase/functions/refresh-stage-baselines/index.ts` falhou | garimpar |
| G11630 | `supabase/functions/send-quote-to-client/pdf_fallback_test.ts` | C | `git cat-file -e origin/main:supabase/functions/send-quote-to-client/pdf_fallback_test.ts` falhou | garimpar |
| G11631 | `supabase/migrations/20250102_audit_log.sql` | C | `git cat-file -e origin/main:supabase/migrations/20250102_audit_log.sql` falhou | garimpar |
| G11632 | `supabase/migrations/20250102_saved_filters.sql` | C | `git cat-file -e origin/main:supabase/migrations/20250102_saved_filters.sql` falhou | garimpar |
| G11633 | `supabase/migrations/20250102_versioning.sql` | C | `git cat-file -e origin/main:supabase/migrations/20250102_versioning.sql` falhou | garimpar |
| G11634 | `supabase/migrations/20251228_add_soft_delete.sql` | C | `git cat-file -e origin/main:supabase/migrations/20251228_add_soft_delete.sql` falhou | garimpar |
| G11635 | `supabase/migrations/20251228_advanced_permissions.sql` | C | `git cat-file -e origin/main:supabase/migrations/20251228_advanced_permissions.sql` falhou | garimpar |
| G11636 | `supabase/migrations/20260104143930_webhooks_system.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260104143930_webhooks_system.sql` falhou | garimpar |
| G11637 | `supabase/migrations/20260104170152_stored_procedures.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260104170152_stored_procedures.sql` falhou | garimpar |
| G11638 | `supabase/migrations/20260104181000_stored_procedures_additional.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260104181000_stored_procedures_additional.sql` falhou | garimpar |
| G11639 | `supabase/migrations/202601050000ad_additional_indexes.sql` | C | `git cat-file -e origin/main:supabase/migrations/202601050000ad_additional_indexes.sql` falhou | garimpar |
| G11640 | `supabase/migrations/202601050000ma_materialized_views.sql` | C | `git cat-file -e origin/main:supabase/migrations/202601050000ma_materialized_views.sql` falhou | garimpar |
| G11641 | `supabase/migrations/202601050000so_soft_delete_integration.sql` | C | `git cat-file -e origin/main:supabase/migrations/202601050000so_soft_delete_integration.sql` falhou | garimpar |
| G11642 | `supabase/migrations/20260105ab_new_ab_tests.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260105ab_new_ab_tests.sql` falhou | garimpar |
| G11643 | `supabase/migrations/20260105fe_new_feature_flags.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260105fe_new_feature_flags.sql` falhou | garimpar |
| G11644 | `supabase/migrations/20260105we_new_webhooks.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260105we_new_webhooks.sql` falhou | garimpar |
| G11645 | `supabase/migrations/20260530_add_missing_fk_indexes.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260530_add_missing_fk_indexes.sql` falhou | garimpar |
| G11646 | `supabase/migrations/20260530_enable_rls_and_remove_env_risk.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260530_enable_rls_and_remove_env_risk.sql` falhou | garimpar |
| G11647 | `supabase/migrations/20260530_idempotent_tables_if_not_exists.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260530_idempotent_tables_if_not_exists.sql` falhou | garimpar |
| G11648 | `supabase/migrations/20260910130000_revoke_supabase_admin_default_truncate.sql` | C | `git cat-file -e origin/main:supabase/migrations/20260910130000_revoke_supabase_admin_default_truncate.sql` falhou | garimpar |
| G11649 | `supabase/migrations/20261001150000_lgpd_consent_and_anonymization.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261001150000_lgpd_consent_and_anonymization.sql` falhou | garimpar |
| G11650 | `supabase/migrations/20261001203000_mfa_native_migration_flag.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261001203000_mfa_native_migration_flag.sql` falhou | garimpar |
| G11651 | `supabase/migrations/20261002000000_slo_burn_rate.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261002000000_slo_burn_rate.sql` falhou | garimpar |
| G11652 | `supabase/migrations/20261002010000_transition_expected_version.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261002010000_transition_expected_version.sql` falhou | garimpar |
| G11653 | `supabase/migrations/20261013170000_gamificacao_server_side.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261013170000_gamificacao_server_side.sql` falhou | garimpar |
| G11654 | `supabase/migrations/20261027140000_match_whatsapp_reply_e_lock_release.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261027140000_match_whatsapp_reply_e_lock_release.sql` falhou | garimpar |
| G11655 | `supabase/migrations/20261202120000_support_tickets_unique_nao_parcial.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261202120000_support_tickets_unique_nao_parcial.sql` falhou | garimpar |
| G11656 | `supabase/migrations/20261211120000_soft_delete_usa_audit_canonico.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261211120000_soft_delete_usa_audit_canonico.sql` falhou | garimpar |
| G11657 | `supabase/migrations/20261214120000_ligas_admin_pode_cadastrar.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261214120000_ligas_admin_pode_cadastrar.sql` falhou | garimpar |
| G11658 | `supabase/migrations/20261214130000_cron_sales_dispatch_fila_finance.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261214130000_cron_sales_dispatch_fila_finance.sql` falhou | garimpar |
| G11659 | `supabase/migrations/20261214130000_premios_da_roleta_configuraveis.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261214130000_premios_da_roleta_configuraveis.sql` falhou | garimpar |
| G11660 | `supabase/migrations/20261215000200_limpa_territorios_de_residuo_de_teste.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261215000200_limpa_territorios_de_residuo_de_teste.sql` falhou | garimpar |
| G11661 | `supabase/migrations/20261215000300_venda_de_orcamento_nasce_com_territorio.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261215000300_venda_de_orcamento_nasce_com_territorio.sql` falhou | garimpar |
| G11662 | `supabase/migrations/20261219630000_relatorio_atividades_agregado_no_banco.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261219630000_relatorio_atividades_agregado_no_banco.sql` falhou | garimpar |
| G11663 | `supabase/migrations/20261219640000_sales_outbox_vendas_antigas_historico.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261219640000_sales_outbox_vendas_antigas_historico.sql` falhou | garimpar |
| G11664 | `supabase/migrations/20261219650000_cron_sales_dispatch_fila_finance.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261219650000_cron_sales_dispatch_fila_finance.sql` falhou | garimpar |
| G11665 | `supabase/migrations/20261230160000_papel_coordenador_comercial.sql` | C | `git cat-file -e origin/main:supabase/migrations/20261230160000_papel_coordenador_comercial.sql` falhou | garimpar |
| G11666 | `supabase/migrations/20270340000000_barramento_kit_0230.sql` | C | `git cat-file -e origin/main:supabase/migrations/20270340000000_barramento_kit_0230.sql` falhou | garimpar |
| G11667 | `supabase/migrations/20270383000000_data_do_evento_ou_sem_evento_no_pedido.sql` | C | `git cat-file -e origin/main:supabase/migrations/20270383000000_data_do_evento_ou_sem_evento_no_pedido.sql` falhou | garimpar |
| G11668 | `supabase/migrations/authz_hardening_contract_test.ts` | C | `git cat-file -e origin/main:supabase/migrations/authz_hardening_contract_test.ts` falhou | garimpar |
| G11669 | `supabase/migrations/canonical_hardening_contract_test.ts` | C | `git cat-file -e origin/main:supabase/migrations/canonical_hardening_contract_test.ts` falhou | garimpar |
| G11670 | `supabase/migrations/race_leaderboard_status_contract_test.ts` | C | `git cat-file -e origin/main:supabase/migrations/race_leaderboard_status_contract_test.ts` falhou | garimpar |
| G11671 | `tests/e2e/auth-journey.test.ts` | C | `git cat-file -e origin/main:tests/e2e/auth-journey.test.ts` falhou | garimpar |
| G11672 | `tests/e2e/business-scenarios.test.ts` | C | `git cat-file -e origin/main:tests/e2e/business-scenarios.test.ts` falhou | garimpar |
| G11673 | `tests/e2e/win-loss/filters.spec.ts` | C | `git cat-file -e origin/main:tests/e2e/win-loss/filters.spec.ts` falhou | garimpar |
| G11674 | `tests/e2e/win-loss/insights-flow.spec.ts` | C | `git cat-file -e origin/main:tests/e2e/win-loss/insights-flow.spec.ts` falhou | garimpar |
| G11675 | `tests/e2e/win-loss/keyboard.spec.ts` | C | `git cat-file -e origin/main:tests/e2e/win-loss/keyboard.spec.ts` falhou | garimpar |
| G11676 | `tests/e2e/win-loss/personalize-layout.spec.ts` | C | `git cat-file -e origin/main:tests/e2e/win-loss/personalize-layout.spec.ts` falhou | garimpar |
| G11677 | `tests/fuzz/chaos.test.ts` | C | `git cat-file -e origin/main:tests/fuzz/chaos.test.ts` falhou | garimpar |
| G11678 | `tests/fuzz/data-fuzz.test.ts` | C | `git cat-file -e origin/main:tests/fuzz/data-fuzz.test.ts` falhou | garimpar |
| G11679 | `tests/integration/fuzz-testing.test.ts` | C | `git cat-file -e origin/main:tests/integration/fuzz-testing.test.ts` falhou | garimpar |
| G11680 | `tests/integration/lead-scoring.test.ts` | C | `git cat-file -e origin/main:tests/integration/lead-scoring.test.ts` falhou | garimpar |
| G11681 | `tests/integration/webhook-resiliency.test.ts` | C | `git cat-file -e origin/main:tests/integration/webhook-resiliency.test.ts` falhou | garimpar |
| G11682 | `tests/integration/webhooks.test.ts` | C | `git cat-file -e origin/main:tests/integration/webhooks.test.ts` falhou | garimpar |
| G11683 | `tests/load/load-test.ts` | C | `git cat-file -e origin/main:tests/load/load-test.ts` falhou | garimpar |
| G11684 | `tsconfig.app.json.bak` | C | `git cat-file -e origin/main:tsconfig.app.json.bak` falhou | garimpar |
| G11685 | `vite.config.analyzer.ts` | C | `git cat-file -e origin/main:vite.config.analyzer.ts` falhou | garimpar |
| G11686 | `vitest.node.config.ts` | C | `git cat-file -e origin/main:vitest.node.config.ts` falhou | garimpar |
| G1999 | `supabase/migrations/20251228_move_extensions_to_schema.sql` | C | `git cat-file -e origin/main:supabase/migrations/20251228_move_extensions_to_schema.sql` falhou | garimpar |
| G051 | demais 148 commits | C | 1733 − os acima = 584 arquivos | garimpar |

**Cuidado comprovado:** 4 arquivos (`RaceEmptyState.tsx`, `CalibrationCurveChart.tsx`, `PageTransition.tsx`,
`useLeadRouting.ts`) pareciam apagados, mas **existem na main** — o "apagamento" vem de `dbb11f59a6`, a foto de
`/mnt/c/.../Temp/champ_main_src`, ramo de foto e não da main. Importações hoje: `RaceEmptyState` 4,
`CalibrationCurveChart` 2, `PageTransition` 131, `useLeadRouting` **0**.

## F4 — testes pulados

2334 arquivos `.ts/.tsx` em `src`; nenhum com `.skip(`/`it.skip`/`describe.skip`. **A** (nada a garimpar).

## F5 — código escrito e não ligado

`src/hooks/useLeadRouting.ts` está na main e **nenhum arquivo o importa** → **C** (ligar ou aposentar),
registrado para a próxima rodada. Os demais três acima estão importados e são **A**.

## F6 — auditoria anterior

`docs/auditoria/atualizacao-2026-12-14/descartes-auditados.md`: 219 PRs fechadas, 73 arquivos ausentes
triados na época. Serve de base para fechar G050–G054: o que a auditoria já classificou como descarte
consciente vira **E**, o resto continua **C**.

## Situação

- F1: 21 linhas, todas com veredito.
- F2: 13 linhas, todas com veredito (G039/G040/G042 = C, falta prova).
- F3: 6 linhas cobrindo os 1244 arquivos por commit de origem.
- F4/F5/F6: fechadas.
