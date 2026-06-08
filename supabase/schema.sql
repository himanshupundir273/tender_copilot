-- Supabase schema for TenderCopilot

create extension if not exists pgcrypto;

-- Single-user profile table for the authenticated owner
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text,
  role text default 'owner',
  created_at timestamptz default now()
);

create type document_category as enum (
  'Company Profile',
  'Financials',
  'Certifications',
  'Product Catalogs',
  'Test Reports',
  'Past Work Orders',
  'Standard Bid Documents',
  'Pricing Intelligence',
  'Railway Standards',
  'Tender Reviews'
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  category document_category not null,
  name text not null,
  description text,
  file_url text,
  metadata jsonb default '{}',
  uploaded_at timestamptz default now()
);
create index if not exists documents_search_idx on documents using gin (to_tsvector('english', coalesce(name,'') || ' ' || coalesce(description,'') || ' ' || coalesce(category,'')));

create type tender_status as enum ('Draft', 'Open', 'Closed', 'Awarded');

create table if not exists tenders (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  reference text,
  summary text,
  pdf_url text,
  company_name text,
  submission_deadline timestamptz,
  estimated_value text,
  status tender_status default 'Draft',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists tender_histories (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid references tenders(id) on delete cascade,
  event text not null,
  event_at timestamptz default now(),
  details text
);
create index if not exists tender_histories_tender_id_idx on tender_histories(tender_id);

create table if not exists analyses (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid references tenders(id) on delete cascade unique,
  summary text,
  eligibility text,
  technical_analysis text,
  commercial_analysis text,
  gap_analysis jsonb default '[]'::jsonb,
  missing_documents jsonb default '[]'::jsonb,
  risk_analysis jsonb default '[]'::jsonb,
  compliance_matrix jsonb default '[]'::jsonb,
  qualification_status text,
  expected_bid_range jsonb default '{}',
  bid_readiness_score int,
  win_probability int,
  generated_at timestamptz default now()
);

create table if not exists competitors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sector text,
  notes text,
  created_at timestamptz default now()
);

create table if not exists historical_tenders (
  id uuid primary key default gen_random_uuid(),
  tender_reference text,
  competitor_name text,
  outcome text,
  bid_value text,
  estimated_value text,
  notes text,
  event_at timestamptz default now()
);
create index if not exists historical_tenders_competitor_name_idx on historical_tenders(competitor_name);

create table if not exists market_pricings (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  range_low numeric,
  range_high numeric,
  confidence int,
  notes text,
  created_at timestamptz default now()
);
create index if not exists market_pricings_category_idx on market_pricings(category);
