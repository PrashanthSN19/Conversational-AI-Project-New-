/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        domains:['img.freepik.com','lh3.googleusercontent.com','cdn-icons-png.flaticon.com','oqaqnjpovruuqpuohjbp.supabase.co']
    },
    webpack: (config) => {
        config.resolve.alias.canvas = false;
        return config;
    }
};

export default nextConfig;
