-- 1. 프로필 테이블 (유저 정보 및 사용량 추적)
CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users NOT NULL PRIMARY KEY,
  email text NOT NULL,
  full_name text,
  avatar_url text,
  free_generations_left int DEFAULT 3,
  is_premium boolean DEFAULT false,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 2. 요금제 테이블
CREATE TABLE public.plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text,
  price int NOT NULL,
  interval text DEFAULT 'month' -- 'month' or 'year'
);

-- 초기 요금제 데이터 삽입
INSERT INTO public.plans (id, name, description, price)
VALUES 
  ('free', 'Free Plan', '3 free generations', 0),
  ('premium', 'Premium Plan', 'Unlimited generations & high quality', 100);

-- 3. 구독 테이블 (정기 결제 핵심)
CREATE TABLE public.subscriptions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  plan_id text REFERENCES public.plans(id) NOT NULL,
  status text NOT NULL, -- 'active', 'canceled', 'past_due', 'unpaid'
  billing_key text, -- 토스페이먼츠 정기 결제용 빌링키
  current_period_start timestamp with time zone NOT NULL,
  current_period_end timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- RLS (Row Level Security) 설정
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- 누구나 요금제는 볼 수 있음
CREATE POLICY "Plans are viewable by everyone" ON public.plans FOR SELECT USING (true);

-- 자기 프로필만 보고 수정 가능
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- 자기 구독 정보만 확인 가능
CREATE POLICY "Users can view own subscription" ON public.subscriptions FOR SELECT USING (auth.uid() = user_id);
