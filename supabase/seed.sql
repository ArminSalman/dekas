-- Development restaurant only. Safe to rerun: existing menu/settings/tokens are preserved.
begin;
insert into public.restaurants(id,name) values('10000000-0000-4000-8000-000000000001','Dekas Demo Restoran') on conflict do nothing;
insert into public.waiters(restaurant_id,id,name,color) values
('10000000-0000-4000-8000-000000000001','ece','Ece Yılmaz','peach'),
('10000000-0000-4000-8000-000000000001','ali','Ali Demir','blue'),
('10000000-0000-4000-8000-000000000001','mehmet','Mehmet Kaya','purple'),
('10000000-0000-4000-8000-000000000001','can','Can Aydın','green') on conflict do nothing;
insert into public.dining_tables(restaurant_id,number,seats,area) select '10000000-0000-4000-8000-000000000001',n,case when (n-1)%3=0 then 2 else 4 end,case when n<=8 then 'İç salon' else 'Teras' end from generate_series(1,12)n on conflict do nothing;
insert into public.products(restaurant_id,id,name,category,price) values
('10000000-0000-4000-8000-000000000001','chicken','Izgara tavuk','Ana yemek',280),
('10000000-0000-4000-8000-000000000001','burger','Klasik burger','Ana yemek',320),
('10000000-0000-4000-8000-000000000001','pasta','Mantarlı makarna','Ana yemek',240),
('10000000-0000-4000-8000-000000000001','salad','Akdeniz salata','Başlangıç',180),
('10000000-0000-4000-8000-000000000001','fries','Patates kızartması','Başlangıç',110),
('10000000-0000-4000-8000-000000000001','ayran','Ayran','İçecek',50),
('10000000-0000-4000-8000-000000000001','tea','Çay','İçecek',40),
('10000000-0000-4000-8000-000000000001','coffee','Türk kahvesi','İçecek',85) on conflict do nothing;
commit;
