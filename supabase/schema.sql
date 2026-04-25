-- Supabase schema for the fitness center application
-- Run this in the Supabase SQL editor

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    fitness_goal TEXT NOT NULL DEFAULT 'general_fitness',
    membership_type TEXT NOT NULL DEFAULT 'basic' CHECK (membership_type IN ('basic', 'premium', 'vip')),
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS trainers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    experience INTEGER NOT NULL DEFAULT 0,
    bio TEXT,
    image_url TEXT,
    rating NUMERIC(2,1) NOT NULL DEFAULT 5.0,
    certifications TEXT[],
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS membership_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    price NUMERIC(10,2) NOT NULL,
    duration_days INTEGER NOT NULL DEFAULT 30,
    features TEXT[],
    color TEXT NOT NULL DEFAULT '#6366f1',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    trainer_id UUID REFERENCES trainers(id) ON DELETE SET NULL,
    max_participants INTEGER NOT NULL DEFAULT 20,
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    class_type TEXT NOT NULL,
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    trainer_id UUID REFERENCES trainers(id) ON DELETE SET NULL,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, booking_date, start_time)
);

CREATE TABLE IF NOT EXISTS workout_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
    plan_name TEXT NOT NULL,
    plan_type TEXT NOT NULL DEFAULT 'general',
    exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
    diet_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS testimonials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    image_url TEXT,
    content TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, fitness_goal, membership_type, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'fitness_goal', 'general_fitness'),
        COALESCE(NEW.raw_user_meta_data->>'membership_type', 'basic'),
        'member'
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        fitness_goal = EXCLUDED.fitness_goal,
        membership_type = EXCLUDED.membership_type,
        updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS update_bookings_updated_at ON bookings;
CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS update_workout_plans_updated_at ON workout_plans;
CREATE TRIGGER update_workout_plans_updated_at
    BEFORE UPDATE ON workout_plans
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainers ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can manage profiles" ON profiles;
CREATE POLICY "Users and admins can view profiles" ON profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users and admins can update profiles" ON profiles
    FOR UPDATE USING (auth.uid() = id OR public.is_admin())
    WITH CHECK (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users and admins can insert profiles" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id OR public.is_admin());
CREATE POLICY "Admins can delete profiles" ON profiles
    FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "Public trainers are viewable" ON trainers;
DROP POLICY IF EXISTS "Trainers admin manage" ON trainers;
CREATE POLICY "Public trainers are viewable" ON trainers
    FOR SELECT USING (true);
CREATE POLICY "Admins can manage trainers" ON trainers
    FOR ALL USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public membership plans are viewable" ON membership_plans;
DROP POLICY IF EXISTS "Admins can manage plans" ON membership_plans;
CREATE POLICY "Public membership plans are viewable" ON membership_plans
    FOR SELECT USING (true);
CREATE POLICY "Admins can manage plans" ON membership_plans
    FOR ALL USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public classes are viewable" ON classes;
DROP POLICY IF EXISTS "Admins can manage classes" ON classes;
CREATE POLICY "Public classes are viewable" ON classes
    FOR SELECT USING (true);
CREATE POLICY "Admins can manage classes" ON classes
    FOR ALL USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users can view their own bookings" ON bookings;
DROP POLICY IF EXISTS "Users can create their own bookings" ON bookings;
DROP POLICY IF EXISTS "Users can update their own bookings" ON bookings;
DROP POLICY IF EXISTS "Users can delete their own bookings" ON bookings;
DROP POLICY IF EXISTS "Admins can manage bookings" ON bookings;
CREATE POLICY "Users and admins can view bookings" ON bookings
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users and admins can insert bookings" ON bookings
    FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users and admins can update bookings" ON bookings
    FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
    WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users and admins can delete bookings" ON bookings
    FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can manage their own workout plans" ON workout_plans;
DROP POLICY IF EXISTS "Admins can manage workout plans" ON workout_plans;
CREATE POLICY "Users and admins can manage workout plans" ON workout_plans
    FOR ALL USING (auth.uid() = user_id OR public.is_admin())
    WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Public testimonials are viewable" ON testimonials;
DROP POLICY IF EXISTS "Admins can manage testimonials" ON testimonials;
CREATE POLICY "Public testimonials are viewable" ON testimonials
    FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Admins can manage testimonials" ON testimonials
    FOR ALL USING (public.is_admin())
    WITH CHECK (public.is_admin());

INSERT INTO trainers (name, specialty, experience, bio, image_url, certifications) VALUES
('Marcus Chen', 'Strength & Conditioning', 12, 'Former Olympic weightlifter with expertise in powerlifting and functional fitness', 'https://images.unsplash.com/photo-1567013127542-490d75773451', ARRAY['NASM', 'CSCS', 'CrossFit L3']),
('Sarah Mitchell', 'Yoga & Pilates', 8, 'Certified yoga instructor specializing in Vinyasa and restorative practices', 'https://images.unsplash.com/photo-1594381898411-846e7d193867', ARRAY['RYT-500', 'Pilates Certified']),
('David Rodriguez', 'HIIT & Cardio', 6, 'High-energy trainer known for transformative bootcamp sessions', 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b', ARRAY['ACE-CPT', 'TRX Certified']),
('Emma Thompson', 'Nutrition & Wellness', 10, 'Sports nutritionist and wellness coach', 'https://images.unsplash.com/photo-1609899464926-208a5c5d7f8f', ARRAY['RD', 'Precision Nutrition L2'])
ON CONFLICT DO NOTHING;

INSERT INTO membership_plans (name, price, duration_days, features, color) VALUES
('Basic', 29.99, 30, ARRAY['Access to gym floor', 'Locker room access', 'Free fitness assessment', 'Mobile app access'], '#22c55e'),
('Premium', 59.99, 30, ARRAY['Everything in Basic', 'Unlimited classes', 'Personal trainer session (2/month)', 'Nutrition plan', 'Guest passes (2/month)'], '#6366f1'),
('VIP', 99.99, 30, ARRAY['Everything in Premium', 'Unlimited personal training', 'Priority booking', 'Custom nutrition coaching', 'Monthly body composition', 'VIP lounge access'], '#f59e0b')
ON CONFLICT DO NOTHING;

INSERT INTO classes (name, description, trainer_id, class_type, image_url) VALUES
('Power Yoga Flow', 'Dynamic yoga session to build strength and flexibility', NULL, 'yoga', 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b'),
('HIIT Blast', 'High-intensity interval training for maximum calorie burn', NULL, 'hiit', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438'),
('Spin & Burn', 'Indoor cycling with high-energy music', NULL, 'cardio', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48'),
('Strength Foundations', 'Learn proper lifting techniques', NULL, 'strength', 'https://images.unsplash.com/photo-1581009146145-b5ef050c149a')
ON CONFLICT DO NOTHING;

INSERT INTO testimonials (name, content, rating, image_url) VALUES
('Michael R.', 'Best gym experience ever! Lost 20 lbs in 3 months.', 5, 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e'),
('Jennifer L.', 'The trainers are incredibly knowledgeable and motivating.', 5, 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80'),
('Robert K.', 'Premium membership is worth every penny. The classes are amazing!', 5, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d')
ON CONFLICT DO NOTHING;
