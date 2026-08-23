-- whsbtaind schema
-- one table for both kinds; the kind-specific columns are just nullable.

create table if not exists places (
  id          serial primary key,
  kind        text not null check (kind in ('coffee', 'food')),
  name        text not null,
  rating      numeric(3,1) not null check (rating >= 1 and rating <= 10),
  city        text,
  got         text,           -- what i got (drink or dish)
  note        text,
  vibe        text,           -- coffee only
  cuisine     text,           -- food only
  price       text,           -- food only: $ / $$ / $$$
  visited_on  date not null default current_date,
  lat         double precision,
  lon         double precision,
  geo_label   text,           -- what the geocoder matched, so bad pins are obvious
  created_at  timestamptz not null default now()
);

create index if not exists places_kind_idx on places (kind);
create index if not exists places_visited_on_idx on places (visited_on desc);
