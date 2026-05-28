/** @type {import('next').NextConfig} */
const nextConfig = {
  rewrites: async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: `${apiUrl}/api/:path*`
        }
      ]
    };
  }
};

module.exports = nextConfig;
