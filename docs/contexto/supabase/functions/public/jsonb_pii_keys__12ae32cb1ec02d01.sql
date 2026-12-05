CREATE OR REPLACE FUNCTION public.jsonb_pii_keys()
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
AS $function$
  -- Nomes de chave que guardam identificador de titular. Comparação em
  -- minúsculas e por igualdade exata com o nome normalizado da chave.
  SELECT ARRAY[
    'email', 'e_mail', 'mail', 'emailaddress', 'email_address',
    'phone', 'telefone', 'celular', 'whatsapp', 'mobile', 'phonenumber', 'phone_number',
    'ip', 'ip_address', 'ipaddress', 'client_ip', 'remote_ip', 'user_ip',
    'cpf', 'cnpj', 'cpf_cnpj', 'tax_id', 'document', 'documento',
    'full_name', 'nome', 'name', 'contact_name', 'customer_name', 'client_name',
    'first_name', 'last_name', 'nome_completo', 'sobrenome'
  ]::text[];
$function$
