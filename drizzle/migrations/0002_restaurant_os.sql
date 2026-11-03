comment on table public.products is 'DEPRECATED: replaced by menu_items';
comment on table public.orders is 'DEPRECATED: replaced by food_orders';
comment on table public.order_items is 'DEPRECATED: replaced by food_order_items';
comment on function public.place_order(jsonb, jsonb) is 'DEPRECATED: replaced by place_food_order';
revoke execute on function public.place_order(jsonb, jsonb) from anon, authenticated;

create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.menu_categories to anon;
grant select, insert, update, delete on public.menu_categories to authenticated;
grant all on public.menu_categories to service_role;
alter table public.menu_categories enable row level security;
create policy "Anyone views categories" on public.menu_categories for select to anon, authenticated using (true);
create policy "Admins manage categories" on public.menu_categories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.menu_categories(id) on delete set null,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  prep_minutes integer not null default 15,
  is_veg boolean not null default false,
  available boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.menu_items to anon;
grant select, insert, update, delete on public.menu_items to authenticated;
grant all on public.menu_items to service_role;
alter table public.menu_items enable row level security;
create policy "Anyone views available items" on public.menu_items for select to anon, authenticated using (available or public.has_role(auth.uid(),'admin'));
create policy "Admins manage items" on public.menu_items for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.dining_tables (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  seats integer not null default 4 check (seats > 0),
  area text not null default 'Main hall',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.dining_tables to authenticated;
grant all on public.dining_tables to service_role;
alter table public.dining_tables enable row level security;
create policy "Admins manage tables" on public.dining_tables for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null unique,
  email text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.customers to authenticated;
grant all on public.customers to service_role;
alter table public.customers enable row level security;
create policy "Admins manage customers" on public.customers for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create sequence public.food_order_seq start 2001;
create table public.food_orders (
  id uuid primary key default gen_random_uuid(),
  order_number integer not null unique default nextval('public.food_order_seq'),
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  phone text not null,
  order_type text not null check (order_type in ('dine_in','takeaway','delivery')),
  table_label text not null default '',
  address text not null default '',
  notes text not null default '',
  status text not null default 'new' check (status in ('new','preparing','ready','completed','cancelled')),
  payment_method text not null default 'cash' check (payment_method in ('cash','card')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','refunded')),
  total numeric(10,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.food_orders to authenticated;
grant all on public.food_orders to service_role;
alter table public.food_orders enable row level security;
create policy "Admins manage orders" on public.food_orders for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.food_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.food_orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  item_name text not null,
  unit_price numeric(10,2) not null,
  quantity integer not null check (quantity > 0)
);
grant select, insert, update, delete on public.food_order_items to authenticated;
grant all on public.food_order_items to service_role;
alter table public.food_order_items enable row level security;
create policy "Admins manage order items" on public.food_order_items for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  full_name text not null,
  phone text not null,
  email text not null default '',
  party_size integer not null check (party_size between 1 and 30),
  reserved_at timestamptz not null,
  table_id uuid references public.dining_tables(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','confirmed','seated','completed','cancelled','no_show')),
  notes text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.reservations to authenticated;
grant all on public.reservations to service_role;
alter table public.reservations enable row level security;
create policy "Admins manage reservations" on public.reservations for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role text not null default 'waiter',
  phone text not null default '',
  email text not null default '',
  monthly_salary numeric(10,2) not null default 0,
  hired_on date not null default current_date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.staff to authenticated;
grant all on public.staff to service_role;
alter table public.staff enable row level security;
create policy "Admins manage staff" on public.staff for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  unit text not null default 'kg',
  quantity numeric(10,2) not null default 0 check (quantity >= 0),
  reorder_level numeric(10,2) not null default 0,
  cost_per_unit numeric(10,2) not null default 0,
  supplier text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.inventory_items to authenticated;
grant all on public.inventory_items to service_role;
alter table public.inventory_items enable row level security;
create policy "Admins manage inventory" on public.inventory_items for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create or replace function public.upsert_customer(_name text, _phone text, _email text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into public.customers (full_name, phone, email) values (_name, _phone, coalesce(_email,''))
  on conflict (phone) do update set full_name = excluded.full_name,
    email = case when excluded.email <> '' then excluded.email else customers.email end
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.upsert_customer(text,text,text) from public, anon, authenticated;

create or replace function public.place_food_order(_customer jsonb, _items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(_customer->>'name',''));
  v_phone text := btrim(coalesce(_customer->>'phone',''));
  v_type text := coalesce(_customer->>'order_type','');
  v_table text := btrim(coalesce(_customer->>'table_label',''));
  v_address text := btrim(coalesce(_customer->>'address',''));
  v_notes text := btrim(coalesce(_customer->>'notes',''));
  v_customer uuid; v_order uuid; v_number integer; v_total numeric := 0;
  v_item jsonb; v_qty integer; v_menu public.menu_items%rowtype;
begin
  if length(v_name) < 2 or length(v_name) > 100 then raise exception 'Please enter your name'; end if;
  if v_phone !~ '^[0-9+\-\s()]{7,20}$' then raise exception 'Please enter a valid phone number'; end if;
  if v_type not in ('dine_in','takeaway','delivery') then raise exception 'Please choose an order type'; end if;
  if v_type = 'dine_in' and (length(v_table) < 1 or length(v_table) > 20) then raise exception 'Please enter your table number'; end if;
  if v_type = 'delivery' and (length(v_address) < 5 or length(v_address) > 300) then raise exception 'Please enter your delivery address'; end if;
  if length(v_notes) > 500 then raise exception 'Notes are too long'; end if;
  if jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) = 0 then raise exception 'Your order is empty'; end if;
  if jsonb_array_length(_items) > 50 then raise exception 'Too many items'; end if;

  v_customer := public.upsert_customer(v_name, v_phone, '');
  insert into public.food_orders (customer_id, customer_name, phone, order_type, table_label, address, notes)
  values (v_customer, v_name, v_phone, v_type, case when v_type='dine_in' then v_table else '' end, case when v_type='delivery' then v_address else '' end, v_notes)
  returning id, order_number into v_order, v_number;

  for v_item in select * from jsonb_array_elements(_items) loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 50 then raise exception 'Invalid quantity'; end if;
    select * into v_menu from public.menu_items where id = (v_item->>'menu_item_id')::uuid and available;
    if not found then raise exception 'An item in your order is no longer available'; end if;
    insert into public.food_order_items (order_id, menu_item_id, item_name, unit_price, quantity) values (v_order, v_menu.id, v_menu.name, v_menu.price, v_qty);
    v_total := v_total + v_menu.price * v_qty;
  end loop;
  update public.food_orders set total = v_total where id = v_order;
  return jsonb_build_object('order_number', v_number, 'total', v_total);
end $$;
revoke all on function public.place_food_order(jsonb,jsonb) from public;
grant execute on function public.place_food_order(jsonb,jsonb) to anon, authenticated;

create or replace function public.create_reservation(_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(_data->>'name',''));
  v_phone text := btrim(coalesce(_data->>'phone',''));
  v_email text := btrim(coalesce(_data->>'email',''));
  v_notes text := btrim(coalesce(_data->>'notes',''));
  v_size integer := (_data->>'party_size')::integer;
  v_at timestamptz := (_data->>'reserved_at')::timestamptz;
  v_customer uuid; v_id uuid;
begin
  if length(v_name) < 2 or length(v_name) > 100 then raise exception 'Please enter your name'; end if;
  if v_phone !~ '^[0-9+\-\s()]{7,20}$' then raise exception 'Please enter a valid phone number'; end if;
  if v_email <> '' and (v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 255) then raise exception 'Please enter a valid email'; end if;
  if v_size is null or v_size < 1 or v_size > 30 then raise exception 'Party size must be between 1 and 30'; end if;
  if v_at is null or v_at < now() then raise exception 'Please choose a future date and time'; end if;
  if v_at > now() + interval '90 days' then raise exception 'Reservations open up to 90 days ahead'; end if;
  if length(v_notes) > 500 then raise exception 'Notes are too long'; end if;
  v_customer := public.upsert_customer(v_name, v_phone, v_email);
  insert into public.reservations (customer_id, full_name, phone, email, party_size, reserved_at, notes)
  values (v_customer, v_name, v_phone, v_email, v_size, v_at, v_notes) returning id into v_id;
  return jsonb_build_object('reference', upper(left(v_id::text, 8)));
end $$;
revoke all on function public.create_reservation(jsonb) from public;
grant execute on function public.create_reservation(jsonb) to anon, authenticated;

create or replace function public.track_order(_order_number integer, _phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('order_number', order_number, 'status', status, 'order_type', order_type, 'total', total, 'payment_status', payment_status, 'created_at', created_at)
  from public.food_orders where order_number = _order_number and regexp_replace(phone,'\D','','g') = regexp_replace(coalesce(_phone,''),'\D','','g') limit 1
$$;
revoke all on function public.track_order(integer,text) from public;
grant execute on function public.track_order(integer,text) to anon, authenticated;

insert into public.menu_categories (name, sort_order) values ('Starters',1),('Mains',2),('BBQ & Grill',3),('Breads & Rice',4),('Desserts',5),('Drinks',6);

insert into public.menu_items (category_id, name, description, price, prep_minutes, is_veg) values
((select id from menu_categories where name='Starters'),'Chicken Corn Soup','Classic thick soup with shredded chicken, sweet corn and egg ribbons.',450,10,false),
((select id from menu_categories where name='Starters'),'Dahi Bhallay','Lentil dumplings in spiced yoghurt with tamarind chutney.',380,8,true),
((select id from menu_categories where name='Starters'),'Crispy Fish Bites','Lahori-style battered fish with mint raita.',890,15,false),
((select id from menu_categories where name='Mains'),'Chicken Karahi (Half)','Slow-cooked in tomatoes, ginger and green chillies, finished in a wok.',1450,25,false),
((select id from menu_categories where name='Mains'),'Mutton Nihari','Overnight-braised mutton shank with bone marrow, ginger and lemon.',1650,10,false),
((select id from menu_categories where name='Mains'),'Daal Makhani','Black lentils simmered overnight with butter and cream.',750,10,true),
((select id from menu_categories where name='Mains'),'Palak Paneer','Fresh spinach with cubes of house-made cottage cheese.',850,15,true),
((select id from menu_categories where name='BBQ & Grill'),'Chicken Tikka (2 pcs)','Charcoal-grilled leg quarters in house tikka marinade.',690,20,false),
((select id from menu_categories where name='BBQ & Grill'),'Beef Seekh Kabab (4 pcs)','Minced beef with herbs, grilled on skewers over coal.',820,18,false),
((select id from menu_categories where name='BBQ & Grill'),'Malai Boti','Creamy, mildly spiced chicken cubes off the grill.',950,20,false),
((select id from menu_categories where name='Breads & Rice'),'Garlic Naan','Tandoor-baked naan brushed with garlic butter.',150,6,true),
((select id from menu_categories where name='Breads & Rice'),'Chicken Biryani','Fragrant basmati layered with spiced chicken and fried onions.',780,12,false),
((select id from menu_categories where name='Breads & Rice'),'Roghni Naan','Soft sesame-topped naan.',120,6,true),
((select id from menu_categories where name='Desserts'),'Gulab Jamun (2 pcs)','Warm milk dumplings in rose-cardamom syrup.',320,5,true),
((select id from menu_categories where name='Desserts'),'Kheer','Slow-cooked rice pudding with pistachio and almonds.',350,5,true),
((select id from menu_categories where name='Drinks'),'Mint Margarita','Fresh mint, lemon and soda, blended with ice.',390,4,true),
((select id from menu_categories where name='Drinks'),'Doodh Patti Chai','Strong tea brewed in milk with cardamom.',180,5,true),
((select id from menu_categories where name='Drinks'),'Mineral Water (1.5L)','Chilled bottled water.',150,1,true);

insert into public.dining_tables (label, seats, area) values
('T1',2,'Main hall'),('T2',2,'Main hall'),('T3',4,'Main hall'),('T4',4,'Main hall'),('T5',6,'Main hall'),('T6',4,'Terrace'),('T7',4,'Terrace'),('T8',8,'Family hall'),('T9',10,'Family hall'),('T10',2,'Terrace');

insert into public.staff (full_name, role, phone, email, monthly_salary, hired_on) values
('Imran Qureshi','Manager','0300 4412287','imran.q@restaurantos.pk',180000,'2021-03-01'),
('Bilal Ahmed','Head Chef','0321 5567810','bilal.a@restaurantos.pk',150000,'2021-04-15'),
('Shahid Mehmood','Tandoor Chef','0333 2219034','',85000,'2022-01-10'),
('Nadia Farooq','Cashier','0345 7781123','nadia.f@restaurantos.pk',65000,'2022-06-01'),
('Usman Tariq','Waiter','0301 9934455','',45000,'2023-02-20'),
('Hamza Siddiqui','Waiter','0312 6670921','',45000,'2023-08-05'),
('Ali Raza','Delivery Rider','0302 1188765','',42000,'2024-01-12'),
('Sana Iqbal','Host','0322 4458890','sana.i@restaurantos.pk',55000,'2024-05-03');

insert into public.inventory_items (name, unit, quantity, reorder_level, cost_per_unit, supplier) values
('Chicken (boneless)','kg',38,20,980,'K&N''s Wholesale'),
('Mutton','kg',12,15,2400,'Akbari Mandi Meats'),
('Beef mince','kg',18,10,1500,'Akbari Mandi Meats'),
('Basmati rice','kg',85,40,420,'Guard Rice Distributors'),
('Wheat flour (maida)','kg',60,30,140,'Sunridge Foods'),
('Yoghurt','kg',9,12,260,'Nurpur Dairy'),
('Cooking oil','litre',45,25,560,'Dalda Foods'),
('Tomatoes','kg',22,15,180,'Sabzi Mandi'),
('Onions','kg',30,20,120,'Sabzi Mandi'),
('Fresh mint','bunch',14,20,40,'Sabzi Mandi'),
('Paneer','kg',6,5,1600,'Nurpur Dairy'),
('Charcoal','kg',70,40,90,'Local supplier');

insert into public.customers (full_name, phone, email, notes) values
('Ayesha Khan','0300 1234567','ayesha.khan@gmail.com','Prefers terrace seating'),
('Faisal Malik','0321 9876543','','Regular — Friday family dinners'),
('Mehwish Ali','0333 4567890','mehwish.ali@outlook.com',''),
('Kamran Sheikh','0345 1122334','','Allergic to nuts'),
('Zainab Hussain','0312 5566778','zainab.h@gmail.com',''),
('Omar Javed','0301 8899001','','');

-- Demo orders spread over the last 7 days
do $$
declare
  r record; v_order uuid; v_total numeric; i integer; v_item record; n integer;
  types text[] := array['dine_in','takeaway','delivery'];
begin
  for i in 0..23 loop
    select * into r from public.customers order by random() limit 1;
    insert into public.food_orders (customer_id, customer_name, phone, order_type, table_label, address, status, payment_status, payment_method, created_at)
    values (r.id, r.full_name, r.phone, types[1 + (i % 3)],
      case when i % 3 = 0 then 'T' || (1 + i % 10) else '' end,
      case when i % 3 = 2 then 'House ' || (10 + i) || ', Block ' || chr(65 + i % 6) || ', Gulshan-e-Iqbal, Karachi' else '' end,
      case when i < 3 then 'new' when i < 5 then 'preparing' when i < 6 then 'ready' when i = 6 then 'cancelled' else 'completed' end,
      case when i < 7 then 'unpaid' else 'paid' end,
      case when i % 4 = 0 then 'card' else 'cash' end,
      case when i < 6 then now() - (i * interval '12 minutes') else now() - ((i / 3) * interval '1 day') - (i * interval '37 minutes') end)
    returning id into v_order;
    v_total := 0;
    for v_item in select * from public.menu_items order by random() limit (2 + i % 3) loop
      n := 1 + (i + length(v_item.name)) % 3;
      insert into public.food_order_items (order_id, menu_item_id, item_name, unit_price, quantity) values (v_order, v_item.id, v_item.name, v_item.price, n);
      v_total := v_total + v_item.price * n;
    end loop;
    update public.food_orders set total = v_total where id = v_order;
  end loop;
end $$;

insert into public.reservations (customer_id, full_name, phone, email, party_size, reserved_at, table_id, status, notes) values
((select id from customers where phone='0300 1234567'),'Ayesha Khan','0300 1234567','ayesha.khan@gmail.com',4,date_trunc('day', now()) + interval '1 day 20 hours',(select id from dining_tables where label='T6'),'confirmed','Birthday — small cake please'),
((select id from customers where phone='0321 9876543'),'Faisal Malik','0321 9876543','',8,date_trunc('day', now()) + interval '2 days 21 hours',(select id from dining_tables where label='T8'),'confirmed',''),
((select id from customers where phone='0333 4567890'),'Mehwish Ali','0333 4567890','mehwish.ali@outlook.com',2,date_trunc('day', now()) + interval '1 day 19 hours 30 minutes',null,'pending',''),
((select id from customers where phone='0345 1122334'),'Kamran Sheikh','0345 1122334','',5,date_trunc('day', now()) + interval '3 days 20 hours 30 minutes',null,'pending','Nut allergy');