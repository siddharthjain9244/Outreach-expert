const axios = require('axios');

const scrapeJob = async (jobUrl) => {
  try {
    console.log('   🔗 Initiating web scrape with Scrape.do API');
    console.log(`   🌐 Target URL: ${jobUrl}`);

    const response = await axios.get('https://api.scrape.do', {
      params: {
        url: jobUrl,
        token: process.env.SCRAPE_DO_API_KEY
      },
      timeout: 15000,
      // Allow self-signed certificates (development only)
      httpsAgent: new (require('https').Agent)({
        rejectUnauthorized: false
      })
    });

    console.log(`   ✅ HTTP Response Status: ${response.status}`);

    if (response.status !== 200) {
      throw new Error('Failed to scrape job');
    }

    const html = response.data;
    console.log(`   📄 Raw HTML received: ${html.length} bytes`);

    console.log('   🧹 Cleaning HTML (removing tags and extra spaces)...');
    const text = html
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    console.log(`   ✅ Cleaned text extracted: ${text.length} characters`);

    if (!text || text.length < 50) {
      throw new Error('No content extracted');
    }

    console.log(`   ✅ Content validation passed (${text.length} chars is sufficient)`);
    return text;
  } catch (err) {
    console.error('   ❌ Scrape error:', err.message);
    throw err;
  }
};

module.exports = { scrapeJob };
