create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- First account ever created becomes the store admin; later sign-ups get no admin rights.
create or replace function public.handle_new_user_role()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'user');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_role after insert on auth.users
  for each row execute function public.handle_new_user_role();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  category text not null default 'Kitchen',
  price numeric(10,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Anyone views active products" on public.products for select to anon, authenticated
  using (active = true or public.has_role(auth.uid(), 'admin'));
create policy "Admins insert products" on public.products for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins update products" on public.products for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete products" on public.products for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number integer not null unique default nextval('public.order_number_seq'),
  customer_name text not null,
  email text not null,
  phone text not null,
  address text not null,
  city text not null,
  postal_code text not null default '',
  notes text not null default '',
  payment_method text not null default 'cod' check (payment_method in ('cod','card')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','refunded')),
  status text not null default 'pending' check (status in ('pending','processing','shipped','delivered','cancelled')),
  subtotal numeric(10,2) not null,
  shipping numeric(10,2) not null,
  total numeric(10,2) not null,
  created_at timestamptz not null default now()
);
grant select, update, delete on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Admins view orders" on public.orders for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins update orders" on public.orders for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete orders" on public.orders for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null,
  quantity integer not null check (quantity > 0)
);
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "Admins view order items" on public.order_items for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Order placement: validates input, uses database prices, checks and reduces stock atomically.
create or replace function public.place_order(_customer jsonb, _items jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_name text := btrim(coalesce(_customer->>'name',''));
  v_email text := btrim(coalesce(_customer->>'email',''));
  v_phone text := btrim(coalesce(_customer->>'phone',''));
  v_address text := btrim(coalesce(_customer->>'address',''));
  v_city text := btrim(coalesce(_customer->>'city',''));
  v_postal text := btrim(coalesce(_customer->>'postal_code',''));
  v_notes text := btrim(coalesce(_customer->>'notes',''));
  v_subtotal numeric := 0;
  v_shipping numeric;
  v_order_id uuid;
  v_number integer;
  v_item jsonb;
  v_qty integer;
  v_prod public.products%rowtype;
begin
  if length(v_name) < 2 or length(v_name) > 100 then raise exception 'Please enter your full name'; end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 255 then raise exception 'Please enter a valid email'; end if;
  if v_phone !~ '^[0-9+\-\s()]{7,20}$' then raise exception 'Please enter a valid phone number'; end if;
  if length(v_address) < 5 or length(v_address) > 300 then raise exception 'Please enter your delivery address'; end if;
  if length(v_city) < 2 or length(v_city) > 80 then raise exception 'Please enter your city'; end if;
  if length(v_postal) > 20 or length(v_notes) > 500 then raise exception 'Some fields are too long'; end if;
  if jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) = 0 then raise exception 'Your cart is empty'; end if;
  if jsonb_array_length(_items) > 50 then raise exception 'Too many items'; end if;

  insert into public.orders (customer_name, email, phone, address, city, postal_code, notes, payment_method, subtotal, shipping, total)
  values (v_name, v_email, v_phone, v_address, v_city, v_postal, v_notes, 'cod', 0, 0, 0)
  returning id, order_number into v_order_id, v_number;

  for v_item in select * from jsonb_array_elements(_items) loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'Invalid quantity'; end if;
    select * into v_prod from public.products where id = (v_item->>'product_id')::uuid and active = true for update;
    if not found then raise exception 'A product in your cart is no longer available'; end if;
    if v_prod.stock < v_qty then raise exception 'Only % left of %', v_prod.stock, v_prod.name; end if;
    update public.products set stock = stock - v_qty, updated_at = now() where id = v_prod.id;
    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
    values (v_order_id, v_prod.id, v_prod.name, v_prod.price, v_qty);
    v_subtotal := v_subtotal + v_prod.price * v_qty;
  end loop;

  v_shipping := case when v_subtotal >= 5000 then 0 else 250 end;
  update public.orders set subtotal = v_subtotal, shipping = v_shipping, total = v_subtotal + v_shipping where id = v_order_id;
  return jsonb_build_object('order_number', v_number, 'total', v_subtotal + v_shipping);
end $$;
revoke all on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;

insert into public.products (name, slug, description, category, price, stock, image_url) values
('Stoneware Pour-Over Set', 'stoneware-pour-over-set', 'Hand-glazed ceramic dripper with a matching 600ml carafe. Brews two generous cups with a clean, bright finish.', 'Kitchen', 4200, 18, '/products/pour-over.jpg'),
('Acacia Serving Board', 'acacia-serving-board', 'Solid acacia wood board, 45 x 22 cm, finished with food-safe oil. Ideal for bread, cheese and mezze.', 'Kitchen', 3150, 25, '/products/serving-board.jpg'),
('Linen Table Runner', 'linen-table-runner', 'Stonewashed pure linen in warm oat. 180 cm long with hand-frayed edges that soften with every wash.', 'Dining', 2450, 30, '/products/table-runner.jpg'),
('Speckled Dinner Plates (Set of 4)', 'speckled-dinner-plates', 'Matte speckled stoneware plates, 27 cm. Dishwasher and microwave safe, made to stack neatly.', 'Dining', 5600, 12, '/products/dinner-plates.jpg'),
('Cast Iron Skillet 26cm', 'cast-iron-skillet', 'Pre-seasoned cast iron that holds heat evenly. Works on gas, induction and in the oven.', 'Kitchen', 6800, 9, '/products/skillet.jpg'),
('Soy Wax Candle — Cedar & Fig', 'cedar-fig-candle', 'Hand-poured soy wax in an amber glass jar with a cotton wick. Around 45 hours of slow, even burn.', 'Living', 1950, 40, '/products/candle.jpg'),
('Woven Seagrass Basket', 'woven-seagrass-basket', 'Hand-woven seagrass basket with handles, 35 cm across. Holds throws, plants or laundry.', 'Living', 3600, 15, '/products/basket.jpg'),
('Glass Storage Jars (Set of 3)', 'glass-storage-jars', 'Borosilicate glass jars with bamboo lids and airtight seals. 500ml, 900ml and 1.4L.', 'Kitchen', 2850, 22, '/products/jars.jpg');