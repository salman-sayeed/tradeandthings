-- Districts and areas (CHECKOUT.md section 4): the full dataset is present and shoppers can read it.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(7);

select is((select count(*)::int from districts), 64, 'all 64 districts');
select is((select count(*)::int from districts d where not exists (select 1 from areas a where a.district_id = d.id)), 0,
  'every district has areas');
select is((select count(*)::int from areas a join districts d on d.id = a.district_id where d.name = 'Dhaka'), 55,
  'Dhaka: 5 upazilas and 50 city thanas');
select ok((select bool_and(exists (select 1 from areas a join districts d on d.id = a.district_id
                                   where d.name = 'Dhaka' and a.name = t))
           from unnest(array['Dhanmondi','Gulshan','Mirpur','Motijheel','Uttara East','Tejgaon Industrial Area','Savar']) t),
  'Dhaka city thanas and upazilas are included');
select ok(not exists (select 1 from areas where name ~ ',|Police'), 'no dataset leftovers in names');

set local role anon;
select is((select count(*)::int from districts), 64, 'shoppers read districts');
select ok((select count(*) from areas) > 500, 'shoppers read areas');
reset role;

select * from finish();
rollback;
