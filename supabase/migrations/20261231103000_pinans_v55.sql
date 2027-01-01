-- v55. Extend existing kata RPC and duel question generator without changing prior tables or answers.
begin;
create table if not exists karate_duel.kata55_steps (
 kata integer not null check (kata in (3,4)),
 step_no integer not null check (step_no between 1 and 20),
 technique integer not null,
 side integer not null check (side in (0,1)),
 kiai boolean not null,
 note text not null default '' check (length(note)<=280),
 revision bigint not null,
 primary key(kata,step_no),
 check ((kata=3 and technique in (0,1,4,5,6)) or (kata=4 and technique in (0,6,7,8,9,10,11,12,13,14,15)))
);
alter table karate_duel.kata55_steps enable row level security;
revoke all on karate_duel.kata55_steps from public,anon,authenticated;

CREATE OR REPLACE FUNCTION public.karate_kata46(p_action text, p_args jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare form_id int; uid uuid:=auth.uid();can_edit boolean:=false;nr int; rev bigint; saved bigint;
 monday date:=date_trunc('week',statement_timestamp() at time zone 'Europe/Copenhagen')::date;
begin
 if uid is not null and to_regclass('public.karate_review_admins') is not null then
  select exists(select from public.karate_review_admins a where a.user_id=uid) into can_edit;
 end if;
 if p_action in ('save55','reset55') then
  if not can_edit then raise exception 'Kræver administrator.'; end if;
  form_id:=(p_args->>'kata')::int;
  nr:=(p_args->>'step_no')::int;
  if form_id is null or form_id not in (3,4) or nr is null or nr not between 1 and 20 then raise exception 'Ukendt kata eller trin.'; end if;
  perform pg_advisory_xact_lock(55000+form_id,nr);
  select revision into saved from karate_duel.kata55_steps where kata=form_id and step_no=nr;
  if coalesce(saved,0) is distinct from (p_args->>'revision')::bigint then raise exception 'Genåbn kataen. Trinnet er ændret.'; end if;
  if p_action='reset55' then
   delete from karate_duel.kata55_steps where kata=form_id and step_no=nr;
  else
   rev:=floor(extract(epoch from clock_timestamp())*1000000)::bigint;
   insert into karate_duel.kata55_steps(kata,step_no,technique,side,kiai,note,revision)
   values(form_id,nr,(p_args->>'technique')::int,(p_args->>'side')::int,(p_args->>'kiai')::boolean,coalesce(p_args->>'note',''),rev)
   on conflict(kata,step_no) do update set technique=excluded.technique,side=excluded.side,kiai=excluded.kiai,note=excluded.note,revision=excluded.revision;
  end if;
 elsif p_action in ('save51','reset51') then
  if not can_edit then raise exception 'Kræver administrator.'; end if;
  form_id:=(p_args->>'kata')::int;
  nr:=(p_args->>'step_no')::int;
  if form_id is null or form_id not in (1,2) or nr is null or nr not between 1 and 20 then raise exception 'Ukendt kata eller trin.'; end if;
  perform pg_advisory_xact_lock(51000+form_id,nr);
  select revision into saved from karate_duel.kata51_steps where kata=form_id and step_no=nr;
  if coalesce(saved,0) is distinct from (p_args->>'revision')::bigint then raise exception 'Genåbn kataen. Trinnet er ændret.'; end if;
  if p_action='reset51' then
   delete from karate_duel.kata51_steps where kata=form_id and step_no=nr;
  else
   rev:=floor(extract(epoch from clock_timestamp())*1000000)::bigint;
   insert into karate_duel.kata51_steps(kata,step_no,technique,side,kiai,note,revision)
   values(form_id,nr,(p_args->>'technique')::int,(p_args->>'side')::int,(p_args->>'kiai')::boolean,coalesce(p_args->>'note',''),rev)
   on conflict(kata,step_no) do update set technique=excluded.technique,side=excluded.side,kiai=excluded.kiai,note=excluded.note,revision=excluded.revision;
  end if;
 elsif p_action in ('save','reset') then
  if not can_edit then raise exception 'Kræver administrator.'; end if;
  nr:=(p_args->>'step_no')::int;
  perform pg_advisory_xact_lock(46001,nr);
  select revision into saved from karate_duel.kata46_steps where step_no=nr;
  if coalesce(saved,0) is distinct from (p_args->>'revision')::bigint then raise exception 'Åbn Kata igen. Trinnet er ændret.';end if;
  if p_action='reset' then delete from karate_duel.kata46_steps where step_no=nr;
  else
   rev:=floor(extract(epoch from clock_timestamp())*1000000)::bigint;
   insert into karate_duel.kata46_steps values(nr,(p_args->>'technique')::int,(p_args->>'side')::int,(p_args->>'kiai')::boolean,coalesce(p_args->>'note',''),rev)
   on conflict(step_no) do update set technique=excluded.technique,side=excluded.side,kiai=excluded.kiai,note=excluded.note,revision=excluded.revision;
  end if;
 elsif p_action is distinct from 'info' then raise exception 'Ukendt handling.';end if;
 return jsonb_build_object('admin',can_edit,'kata51',true,'kata55',true,
  'pinan_steps',(select coalesce(jsonb_agg(s order by s.kata,s.step_no),'[]'::jsonb) from karate_duel.kata55_steps s),
  'extra',(select coalesce(jsonb_agg(s order by s.kata,s.step_no),'[]'::jsonb) from karate_duel.kata51_steps s),
  'steps',(select coalesce(jsonb_agg(s order by s.step_no),'[]'::jsonb) from karate_duel.kata46_steps s),
  'board',case when uid is null then '[]'::jsonb else (
    with firsts as (select distinct on(r.owner) r.owner,r.score from karate_duel.runs r
     where r.kind='kata' and r.outcome='done' and r.day>=monday and r.day<monday+7 order by r.owner,r.finished,r.id),
    ranked as (select p.nickname as name,p.account=uid as mine,f.score,rank() over(order by f.score desc) as place
      from firsts f join karate_duel.players p on p.player=f.owner where p.visible)
    select coalesce(jsonb_agg(x order by x.place,x.name),'[]'::jsonb) from ranked x where place<=20 or mine
  ) end);
end;
$function$;
CREATE OR REPLACE FUNCTION karate_duel.make_round(topic_in text, n integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 if topic_in in ('Pinan sono ichi','Pinan sono ni') then
  return (
   with bank as (
    select (v->>'n')::int i,v->>'label' label,v->>'wrong' wrong,(v->>'kiai')::boolean kiai
    from jsonb_array_elements($pinan$[{"kata":"Pinan sono ichi","n":1,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":2,"label":"Migi chudan oi tsuki","wrong":"Hidari chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":3,"label":"Migi gedan barai · Migi tettsui komi kame","wrong":"Hidari gedan barai · Hidari tettsui komi kame","kiai":false},{"kata":"Pinan sono ichi","n":4,"label":"Hidari chudan oi tsuki","wrong":"Migi chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":5,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":6,"label":"Migi jodan uke","wrong":"Hidari jodan uke","kiai":false},{"kata":"Pinan sono ichi","n":7,"label":"Hidari jodan uke","wrong":"Migi jodan uke","kiai":false},{"kata":"Pinan sono ichi","n":8,"label":"Migi jodan uke","wrong":"Hidari jodan uke","kiai":true},{"kata":"Pinan sono ichi","n":9,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":10,"label":"Migi chudan oi tsuki","wrong":"Hidari chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":11,"label":"Migi gedan barai","wrong":"Hidari gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":12,"label":"Hidari chudan oi tsuki","wrong":"Migi chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":13,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":14,"label":"Migi chudan oi tsuki","wrong":"Hidari chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":15,"label":"Hidari chudan oi tsuki","wrong":"Migi chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":16,"label":"Migi chudan oi tsuki","wrong":"Hidari chudan oi tsuki","kiai":true},{"kata":"Pinan sono ichi","n":17,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ichi","n":18,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ichi","n":19,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ichi","n":20,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":1,"label":"Hidari chudan uchi uke · Migi jodan uke","wrong":"Migi chudan uchi uke · Hidari jodan uke","kiai":false},{"kata":"Pinan sono ni","n":2,"label":"Migi tettsui hizo uchi · Hidari chudan jun tsuki","wrong":"Hidari tettsui hizo uchi · Migi chudan jun tsuki","kiai":false},{"kata":"Pinan sono ni","n":3,"label":"Migi chudan uchi uke · Hidari jodan uke","wrong":"Hidari chudan uchi uke · Migi jodan uke","kiai":false},{"kata":"Pinan sono ni","n":4,"label":"Hidari tettsui hizo uchi · Migi chudan jun tsuki","wrong":"Migi tettsui hizo uchi · Hidari chudan jun tsuki","kiai":false},{"kata":"Pinan sono ni","n":5,"label":"Migi jodan yoko geri · Migi jodan uraken yoko uchi · Hidari shuto mawashi uke","wrong":"Hidari jodan yoko geri · Hidari jodan uraken yoko uchi · Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":6,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":7,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":8,"label":"Hidari osae uke · Migi chudan yonhon nukite","wrong":"Migi osae uke · Hidari chudan yonhon nukite","kiai":true},{"kata":"Pinan sono ni","n":9,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":10,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":11,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":12,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":13,"label":"Migi sukui uke · Migi chudan gyaku uchi uke","wrong":"Hidari sukui uke · Hidari chudan gyaku uchi uke","kiai":false},{"kata":"Pinan sono ni","n":14,"label":"Migi jodan mae geri · Hidari chudan gyaku tsuki","wrong":"Hidari jodan mae geri · Migi chudan gyaku tsuki","kiai":false},{"kata":"Pinan sono ni","n":15,"label":"Hidari sukui uke · Hidari jodan mae geri · Migi chudan gyaku tsuki","wrong":"Migi sukui uke · Migi jodan mae geri · Hidari chudan gyaku tsuki","kiai":false},{"kata":"Pinan sono ni","n":16,"label":"Migi morote chudan uchi uke","wrong":"Hidari morote chudan uchi uke","kiai":false},{"kata":"Pinan sono ni","n":17,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ni","n":18,"label":"Hidari jodan yonhon nukite · Migi jodan uke","wrong":"Migi jodan yonhon nukite · Hidari jodan uke","kiai":false},{"kata":"Pinan sono ni","n":19,"label":"Migi gedan barai","wrong":"Hidari gedan barai","kiai":false},{"kata":"Pinan sono ni","n":20,"label":"Migi jodan yonhon nukite · Hidari jodan uke","wrong":"Hidari jodan yonhon nukite · Migi jodan uke","kiai":true}]$pinan$::jsonb) v where v->>'kata'=topic_in
   ), chosen as materialized (select * from bank order by kiai desc,random() limit n)
   select jsonb_agg(jsonb_build_object('jp','§ '||topic_in||' · Trin '||q.i||' · Hvilken teknik og skal der være kiai?','choices',answers.options,'correct',answers.solution) order by random())
   from chosen q cross join lateral (
    select jsonb_agg(label order by pos) options,max(pos) filter(where ok) solution from (
     select row_number() over(order by random())-1 pos,
      (case when real_tech then q.label else q.wrong end)||(case when shout then ' · Kiai' else '' end) label,
      real_tech and shout=q.kiai ok
     from (values (true,true),(true,false),(false,true),(false,false)) t(real_tech,shout)
    ) options_shuffled
   ) answers
  );
 end if;
 if topic_in in ('Taikyoku sono ni','Taikyoku sono san') then
  return (
   with moves as (
    select i,case when i in (1,4,5,7,9,12,13,15,17,20) then 'Hidari ' else 'Migi ' end as arm,
    case when i in(5,13) then 'gedan barai'
         when i in(1,3,9,11,17,19) then case when topic_in='Taikyoku sono san' then 'chudan uchi uke' else 'gedan barai' end
         when topic_in='Taikyoku sono ni' or i in(6,7,8,14,15,16) then 'jodan oi tsuki'
         else 'chudan oi tsuki' end as technique
    from generate_series(1,20) i
   ), chosen as materialized (
    select *,case when technique='jodan oi tsuki' then 'chudan oi tsuki' when technique='chudan oi tsuki' then 'jodan oi tsuki'
      when technique='gedan barai' then 'chudan uchi uke' else 'gedan barai' end as other
    from moves order by (i in (8,16)) desc,random() limit n
   )
   select jsonb_agg(jsonb_build_object('jp','§ '||topic_in||' · Trin '||q.i||' · Hvilken teknik og skal der være kiai?',
    'choices',answers.options,'correct',answers.solution) order by random())
   from chosen q cross join lateral (
    select jsonb_agg(label order by pos) options,max(pos) filter(where ok) solution from (
     select row_number() over(order by random())-1 pos,
      q.arm||(case when real_tech then q.technique else q.other end)||(case when shout then ' · Kiai' else '' end) label,
      real_tech and shout=(q.i in (8,16)) ok
     from (values (true,true),(true,false),(false,true),(false,false)) t(real_tech,shout)
    ) options_shuffled
   ) answers
  );
 end if;
 if topic_in='Taikyoku sono ichi' then
   return (select jsonb_agg(jsonb_build_object('jp','§ '||(z->>'jp'),'choices',z->'choices','correct',z->'key') order by random())
      from jsonb_array_elements(karate_duel.kata46_pack(n,false)) z);
 end if;
 if topic_in='Karateviden' then
   return (select jsonb_agg(jsonb_build_object('jp','§ '||(z->>'jp'),'choices',z->'choices','correct',z->'key'))
       from jsonb_array_elements(karate_duel.learning_pack(-1,n)) z);
 end if;
 return (
 with pool as materialized (
    select t.id,t.jp,case when lower(trim(t.jp))='uraken sayu uchi' then 'Slag med håndryggens knoer til venstre og højre'
        else replace(replace(t.da,'Rundspark','Cirkelspark'),'rundspark','cirkelspark') end as da
    from public.karate_terms t
    where (topic_in='all' or (case when lower(trim(t.jp)) in ('haito','haisho') then 'Kropsdele' else t.category end)=topic_in)
      and trim(t.jp)<>'' and trim(t.da)<>''
 ), picked as materialized (
   select * from pool order by random() limit n
 )
 select jsonb_agg(jsonb_build_object('jp',p.jp,'choices',c.choices,'correct',c.answer) order by random())
 from picked p cross join lateral (
   select jsonb_agg(x.da order by x.pos) as choices, max(x.pos) filter(where x.is_key) as answer
   from (
     select v.*,row_number() over(order by random())-1 as pos
     from (
       select p.da as da,true as is_key
       union all
       (select w.da,false from (select distinct on (lower(trim(d.da))) d.da from pool d
          where lower(trim(d.da))<>lower(trim(p.da)) and lower(trim(d.jp))<>lower(trim(p.jp))) w
          order by random() limit 3)
     ) v
   ) x
 ) c where jsonb_array_length(c.choices)=4);
end;
$function$;

-- All assertions are part of the migration transaction; failures roll back the deployment.
do $verify$
declare topic text; amount integer; pack jsonb; rec jsonb; idx int; q jsonb; expected text; bank jsonb := $bank$[{"kata":"Pinan sono ichi","n":1,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":2,"label":"Migi chudan oi tsuki","wrong":"Hidari chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":3,"label":"Migi gedan barai · Migi tettsui komi kame","wrong":"Hidari gedan barai · Hidari tettsui komi kame","kiai":false},{"kata":"Pinan sono ichi","n":4,"label":"Hidari chudan oi tsuki","wrong":"Migi chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":5,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":6,"label":"Migi jodan uke","wrong":"Hidari jodan uke","kiai":false},{"kata":"Pinan sono ichi","n":7,"label":"Hidari jodan uke","wrong":"Migi jodan uke","kiai":false},{"kata":"Pinan sono ichi","n":8,"label":"Migi jodan uke","wrong":"Hidari jodan uke","kiai":true},{"kata":"Pinan sono ichi","n":9,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":10,"label":"Migi chudan oi tsuki","wrong":"Hidari chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":11,"label":"Migi gedan barai","wrong":"Hidari gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":12,"label":"Hidari chudan oi tsuki","wrong":"Migi chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":13,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ichi","n":14,"label":"Migi chudan oi tsuki","wrong":"Hidari chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":15,"label":"Hidari chudan oi tsuki","wrong":"Migi chudan oi tsuki","kiai":false},{"kata":"Pinan sono ichi","n":16,"label":"Migi chudan oi tsuki","wrong":"Hidari chudan oi tsuki","kiai":true},{"kata":"Pinan sono ichi","n":17,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ichi","n":18,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ichi","n":19,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ichi","n":20,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":1,"label":"Hidari chudan uchi uke · Migi jodan uke","wrong":"Migi chudan uchi uke · Hidari jodan uke","kiai":false},{"kata":"Pinan sono ni","n":2,"label":"Migi tettsui hizo uchi · Hidari chudan jun tsuki","wrong":"Hidari tettsui hizo uchi · Migi chudan jun tsuki","kiai":false},{"kata":"Pinan sono ni","n":3,"label":"Migi chudan uchi uke · Hidari jodan uke","wrong":"Hidari chudan uchi uke · Migi jodan uke","kiai":false},{"kata":"Pinan sono ni","n":4,"label":"Hidari tettsui hizo uchi · Migi chudan jun tsuki","wrong":"Migi tettsui hizo uchi · Hidari chudan jun tsuki","kiai":false},{"kata":"Pinan sono ni","n":5,"label":"Migi jodan yoko geri · Migi jodan uraken yoko uchi · Hidari shuto mawashi uke","wrong":"Hidari jodan yoko geri · Hidari jodan uraken yoko uchi · Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":6,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":7,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":8,"label":"Hidari osae uke · Migi chudan yonhon nukite","wrong":"Migi osae uke · Hidari chudan yonhon nukite","kiai":true},{"kata":"Pinan sono ni","n":9,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":10,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":11,"label":"Migi shuto mawashi uke","wrong":"Hidari shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":12,"label":"Hidari shuto mawashi uke","wrong":"Migi shuto mawashi uke","kiai":false},{"kata":"Pinan sono ni","n":13,"label":"Migi sukui uke · Migi chudan gyaku uchi uke","wrong":"Hidari sukui uke · Hidari chudan gyaku uchi uke","kiai":false},{"kata":"Pinan sono ni","n":14,"label":"Migi jodan mae geri · Hidari chudan gyaku tsuki","wrong":"Hidari jodan mae geri · Migi chudan gyaku tsuki","kiai":false},{"kata":"Pinan sono ni","n":15,"label":"Hidari sukui uke · Hidari jodan mae geri · Migi chudan gyaku tsuki","wrong":"Migi sukui uke · Migi jodan mae geri · Hidari chudan gyaku tsuki","kiai":false},{"kata":"Pinan sono ni","n":16,"label":"Migi morote chudan uchi uke","wrong":"Hidari morote chudan uchi uke","kiai":false},{"kata":"Pinan sono ni","n":17,"label":"Hidari gedan barai","wrong":"Migi gedan barai","kiai":false},{"kata":"Pinan sono ni","n":18,"label":"Hidari jodan yonhon nukite · Migi jodan uke","wrong":"Migi jodan yonhon nukite · Hidari jodan uke","kiai":false},{"kata":"Pinan sono ni","n":19,"label":"Migi gedan barai","wrong":"Hidari gedan barai","kiai":false},{"kata":"Pinan sono ni","n":20,"label":"Migi jodan yonhon nukite · Hidari jodan uke","wrong":"Hidari jodan yonhon nukite · Migi jodan uke","kiai":true}]$bank$::jsonb;
begin
 if not coalesce((public.karate_kata46('info','{}')->>'kata55')::boolean,false) then raise exception 'Pinan info failed'; end if;
 foreach topic in array array['Pinan sono ichi','Pinan sono ni','Taikyoku sono ichi','Taikyoku sono ni','Taikyoku sono san'] loop
  foreach amount in array array[5,10,20] loop
   pack:=karate_duel.make_round(topic,amount);
   if pack is null or jsonb_array_length(pack)<>amount then raise exception 'Kata pack failed: % %',topic,amount;end if;
   for rec in select value from jsonb_array_elements(pack) loop
    idx:=(rec->>'correct')::int;
    if idx is null or idx not between 0 and 3 or jsonb_array_length(rec->'choices')<>4 or (select count(distinct value) from jsonb_array_elements_text(rec->'choices'))<>4 then raise exception 'Invalid question';end if;
    if topic like 'Pinan %' then
     select value into q from jsonb_array_elements(bank) where value->>'kata'=topic and rec->>'jp' like '%Trin '||(value->>'n')||' ·%';
     expected:=q->>'label'||case when (q->>'kiai')::boolean then ' · Kiai' else '' end;
     if expected is null or rec->'choices'->>idx is distinct from expected then raise exception 'Incorrect Pinan key';end if;
    end if;
   end loop;
  end loop;
 end loop;
 if auth.uid() is null then
  begin
   perform public.karate_kata46('save55','{"kata":3,"step_no":1,"technique":0,"side":0,"kiai":false,"note":"","revision":0}');
   raise exception 'Unexpected write access';
  exception when others then
   if sqlerrm <> 'Kræver administrator.' then raise; end if;
  end;
 end if;
end
$verify$;
commit;
