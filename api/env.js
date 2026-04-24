module.exports = function handler(request, response) {
    response.setHeader('Content-Type', 'application/json');
    response.setHeader('Cache-Control', 'no-store');
    response.status(200).json({
        SUPABASE_URL: process.env.SUPABASE_URL || '',
        SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
        UNSPLASH_ACCESS_KEY: process.env.UNSPLASH_ACCESS_KEY || '',
        PEXELS_API_KEY: process.env.PEXELS_API_KEY || '',
        IMAGE_API_KEY: process.env.IMAGE_API_KEY || ''
    });
};
