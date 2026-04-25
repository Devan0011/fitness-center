export const fitnessServices = [
    {
        id: 'gym',
        title: 'State-of-the-art Gym',
        description: 'Premium equipment, functional training zones, and recovery space built for serious progress.',
        icon: 'dumbbell',
        features: ['Latest equipment', '24/7 access', 'Personal training'],
        imageQuery: 'luxury gym equipment'
    },
    {
        id: 'yoga',
        title: 'Yoga & Wellness',
        description: 'Guided mobility, breathwork, and calming sessions for strength, balance, and recovery.',
        icon: 'spa',
        features: ['All levels', 'Meditation space', 'Flexible timing'],
        imageQuery: 'yoga studio class'
    },
    {
        id: 'cardio',
        title: 'Cardio Zone',
        description: 'Treadmills, bikes, and interval classes designed for endurance and calorie burn.',
        icon: 'heartbeat',
        features: ['Spin classes', 'Rowing machines', 'HIIT circuits'],
        imageQuery: 'cardio gym workout'
    },
    {
        id: 'strength',
        title: 'Strength Training',
        description: 'Free weights, machines, and periodized programs for muscle growth and power.',
        icon: 'fire-alt',
        features: ['Free weights', 'Machines', 'Training plans'],
        imageQuery: 'strength training gym'
    }
];

export const fallbackTrainers = [
    {
        id: 'marcus-chen',
        name: 'Marcus Chen',
        specialty: 'Strength & Conditioning',
        experience: 12,
        bio: 'Former Olympic weightlifter with expertise in progressive overload and functional training.',
        certifications: ['NASM', 'CSCS', 'CrossFit L3'],
        rating: 5,
        imageQuery: 'fitness trainer portrait'
    },
    {
        id: 'sarah-mitchell',
        name: 'Sarah Mitchell',
        specialty: 'Yoga & Pilates',
        experience: 8,
        bio: 'Certified yoga instructor specializing in mobility, restoration, and mindful movement.',
        certifications: ['RYT-500', 'Pilates Certified'],
        rating: 5,
        imageQuery: 'yoga instructor portrait'
    },
    {
        id: 'david-rodriguez',
        name: 'David Rodriguez',
        specialty: 'HIIT & Cardio',
        experience: 6,
        bio: 'High-energy coach known for transformative bootcamp sessions and heart-rate training.',
        certifications: ['ACE-CPT', 'TRX Certified'],
        rating: 5,
        imageQuery: 'cardio coach portrait'
    },
    {
        id: 'emma-thompson',
        name: 'Emma Thompson',
        specialty: 'Nutrition & Wellness',
        experience: 10,
        bio: 'Sports nutritionist and wellness coach helping members build sustainable habits.',
        certifications: ['RD', 'Precision Nutrition L2'],
        rating: 5,
        imageQuery: 'wellness coach portrait'
    }
];

export const fallbackPlans = [
    {
        id: 'basic',
        name: 'Basic',
        price: 29.99,
        duration_days: 30,
        features: ['Access to gym floor', 'Locker room access', 'Fitness assessment', 'Mobile app access'],
        color: '#22c55e',
        is_active: true
    },
    {
        id: 'premium',
        name: 'Premium',
        price: 59.99,
        duration_days: 30,
        features: ['Everything in Basic', 'Unlimited classes', 'Trainer sessions', 'Nutrition plan'],
        color: '#6366f1',
        is_active: true
    },
    {
        id: 'vip',
        name: 'VIP',
        price: 99.99,
        duration_days: 30,
        features: ['Everything in Premium', 'Priority booking', 'VIP lounge', 'Custom coaching'],
        color: '#f59e0b',
        is_active: true
    }
];

export const fallbackClasses = [
    {
        id: 'class-yoga-flow',
        name: 'Power Yoga Flow',
        class_type: 'yoga',
        description: 'Dynamic yoga session to build strength, control, and flexibility.',
        duration_minutes: 60,
        imageQuery: 'power yoga class'
    },
    {
        id: 'class-hiit-blast',
        name: 'HIIT Blast',
        class_type: 'hiit',
        description: 'High-intensity intervals designed for maximum calorie burn.',
        duration_minutes: 45,
        imageQuery: 'hiit workout class'
    },
    {
        id: 'class-spin-burn',
        name: 'Spin & Burn',
        class_type: 'cardio',
        description: 'Indoor cycling with music-driven intervals and sweat-heavy output.',
        duration_minutes: 50,
        imageQuery: 'spin bike class'
    },
    {
        id: 'class-strength-foundations',
        name: 'Strength Foundations',
        class_type: 'strength',
        description: 'Learn safe lifting patterns and build a resilient baseline.',
        duration_minutes: 75,
        imageQuery: 'strength training class'
    }
];

export const fallbackTestimonials = [
    {
        id: 'michael-r',
        name: 'Michael R.',
        content: 'Best gym experience ever. The trainers, classes, and atmosphere pushed me to stay consistent.',
        rating: 5,
        imageQuery: 'happy fitness member'
    },
    {
        id: 'jennifer-l',
        name: 'Jennifer L.',
        content: 'The team is knowledgeable, supportive, and the dashboard makes my schedule easy to manage.',
        rating: 5,
        imageQuery: 'smiling athlete portrait'
    },
    {
        id: 'robert-k',
        name: 'Robert K.',
        content: 'The premium membership is worth it. Booking is fast, and the classes actually stay organized.',
        rating: 5,
        imageQuery: 'fit male portrait'
    }
];

export const fitnessGoals = [
    { value: 'general_fitness', label: 'General Fitness' },
    { value: 'weight_loss', label: 'Weight Loss' },
    { value: 'muscle_building', label: 'Muscle Building' },
    { value: 'athletic_training', label: 'Athletic Training' },
    { value: 'flexibility', label: 'Flexibility' }
];

export const membershipTypes = [
    { value: 'basic', label: 'Basic' },
    { value: 'premium', label: 'Premium' },
    { value: 'vip', label: 'VIP' }
];

export const workoutPresets = {
    general_fitness: {
        title: 'Balanced Performance',
        focus: 'Full body movement, core control, and steady cardio',
        plan: ['3 x strength sessions', '2 x zone-2 cardio', '10 min mobility daily'],
        diet: ['Protein at every meal', 'Hydrate regularly', 'Plate vegetables first']
    },
    weight_loss: {
        title: 'Fat Loss Sprint',
        focus: 'Calorie burn, high-intensity intervals, and recovery discipline',
        plan: ['4 x HIIT or circuit sessions', '2 x walking/cardio days', 'One rest day'],
        diet: ['Lean protein', 'High-fiber meals', 'Minimize liquid calories']
    },
    muscle_building: {
        title: 'Hypertrophy Split',
        focus: 'Progressive overload and high-quality calories',
        plan: ['Upper/lower split', '6-12 rep ranges', 'Track weekly lifts'],
        diet: ['Calorie surplus', '1.6-2.2g protein/kg', 'Carb timing around training']
    },
    athletic_training: {
        title: 'Athletic Engine',
        focus: 'Power, agility, and explosive conditioning',
        plan: ['Power work twice weekly', 'Agility drills', 'Mobility after sessions'],
        diet: ['Carbs around training', 'Electrolytes', 'Recovery-focused meals']
    },
    flexibility: {
        title: 'Mobility Reset',
        focus: 'Range of motion, breath control, and restoration',
        plan: ['Daily mobility flow', '2-3 yoga sessions', 'Breathwork before bed'],
        diet: ['Anti-inflammatory foods', 'Protein for recovery', 'Prioritize sleep quality']
    }
};
