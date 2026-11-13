-- Delai de la publication (migration 0048) : seul service_role recoit 120 s ;
-- les roles du navigateur gardent leur delai.

select 'TEST 318 service_role publie avec 120 s, les eleves et les visiteurs gardent le leur' as test,
       (exists (select 1 from pg_db_role_setting s join pg_roles r on r.oid = s.setrole
                where r.rolname = 'service_role' and 'statement_timeout=120s' = any (s.setconfig))
        and not exists (select 1 from pg_db_role_setting s join pg_roles r on r.oid = s.setrole
                        where r.rolname in ('authenticated', 'anon')
                          and 'statement_timeout=120s' = any (s.setconfig))) as ok;

select 'TEST FIN 35 le fichier est alle jusqu au bout' as test, true as ok;
