-- ============================================================
--  MH' Pickleball Open 2027 — chạy toàn bộ file này 1 lần
--  Supabase > SQL Editor > New query > Run
-- ============================================================

-- ---------- Khách mời ----------
create table if not exists public.guests (
  id             uuid primary key default gen_random_uuid(),
  slug           text unique not null,                 -- link thiệp: /i/<slug>
  display_name   text not null,                        -- tên hiện sau "hey ..."
  note           text,                                 -- ghi chú riêng của admin
  rsvp           text not null default 'pending' check (rsvp in ('pending', 'yes', 'no')),
  has_partner    boolean,                              -- đã có partner chưa
  partner_name   text,                                 -- tên partner muốn bắt cặp
  rsvp_at        timestamptz,
  checkin_token  text unique not null,                 -- mã trong QR check-in
  checked_in_at  timestamptz,
  checked_in_by  text,                                 -- admin nào check-in
  opened_at      timestamptz,
  open_count     int not null default 0,
  created_at     timestamptz not null default now()
);

-- ---------- Đội & trận đấu ----------
create table if not exists public.teams (
  id            uuid primary key default gen_random_uuid(),
  player1_id    uuid references public.guests (id) on delete set null,
  player1_name  text not null,
  player2_id    uuid references public.guests (id) on delete set null,
  player2_name  text not null,
  source        text not null default 'manual' check (source in ('partner', 'random', 'manual')),
  created_at    timestamptz not null default now()
);

create table if not exists public.matches (
  id         uuid primary key default gen_random_uuid(),
  round      int not null,                              -- 1 = vòng đầu
  slot       int not null,                              -- vị trí trong vòng
  team_a     uuid references public.teams (id) on delete set null,
  team_b     uuid references public.teams (id) on delete set null,
  winner     uuid references public.teams (id) on delete set null,
  is_bye     boolean not null default false,            -- đội được đặc cách
  unique (round, slot)
);

-- ---------- Tài khoản admin & phiên đăng nhập ----------
create table if not exists public.admin_users (
  id             uuid primary key default gen_random_uuid(),
  username       text unique not null,
  password_hash  text not null,
  created_at     timestamptz not null default now(),
  last_login_at  timestamptz
);

create table if not exists public.admin_sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.admin_users (id) on delete cascade,
  token_hash    text unique not null,
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  expires_at    timestamptz not null,
  ip            text,
  user_agent    text
);

create table if not exists public.admin_login_attempts (
  id          bigint generated always as identity primary key,
  ip          text not null,
  username    text,
  success     boolean not null,
  created_at  timestamptz not null default now()
);
create index if not exists admin_login_attempts_ip_idx on public.admin_login_attempts (ip, created_at desc);

-- ---------- Bảo mật: khoá toàn bộ với bên ngoài ----------
-- Bật RLS, không tạo policy => anon/publishable key không đọc được gì.
-- Chỉ server (service_role) truy cập.
alter table public.guests               enable row level security;
alter table public.teams                enable row level security;
alter table public.matches              enable row level security;
alter table public.admin_users          enable row level security;
alter table public.admin_sessions       enable row level security;
alter table public.admin_login_attempts enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on
  public.guests, public.teams, public.matches,
  public.admin_users, public.admin_sessions, public.admin_login_attempts
to service_role;
grant usage, select on sequence public.admin_login_attempts_id_seq to service_role;
