-- o campo "função" saiu do card; os valores antigos são apagados (a coluna fica, sem uso)
UPDATE "membros" SET "funcao" = '' WHERE "funcao" <> '';
