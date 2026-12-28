CREATE OR REPLACE FUNCTION private.pedido_retorno_origem(p_tipo text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  SELECT CASE
    WHEN p_tipo = 'compra.emitida' THEN '^(promo_)?supply(_v[0-9]+)?$'
    WHEN p_tipo IN ('triagem.ok', 'pedido.completo', 'devolucao.recebida') THEN '^estoki(_v[0-9]+)?$'
    WHEN p_tipo IN ('os.fechada', 'layout.entregue') THEN '^(promo_)?design(_v[0-9]+)?$'
    WHEN p_tipo IN ('gravacao.concluida', 'manuseio.concluido') THEN '^fast(_gravacoes)?(_v[0-9]+)?$'
    WHEN p_tipo = 'primeira_peca.registrada' THEN '^(fast(_gravacoes)?|(promo_)?supply)(_v[0-9]+)?$'
    WHEN p_tipo = 'primeira_peca.decidida' THEN '^(fast(_gravacoes)?|(promo_)?(supply|design|champions))(_v[0-9]+)?$'
    WHEN p_tipo IN ('nf.autorizada', 'titulo.pago', 'pagamento.efetuado', 'credito.decidido') THEN '^(promo_)?finance(_v[0-9]+)?$'
    WHEN p_tipo IN ('despacho.data_confirmada', 'frete_final.apurado', 'pedido.despachado', 'pedido.entregue') THEN '^loggi(_flow)?(_v[0-9]+)?$'
    WHEN p_tipo = 'corrida.status' THEN '^lalamove(_v[0-9]+)?$'
  END
$function$
