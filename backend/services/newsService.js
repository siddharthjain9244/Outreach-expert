const axios = require('axios');
const https = require('https');

const getCompanyNews = async (companyName) => {
  try {
    console.log('   🔍 Starting company news search');

    if (!companyName || companyName === 'Unknown Company') {
      console.log('   ⚠️  No valid company name - skipping news fetch');
      return '';
    }

    console.log(`   📰 Searching for news articles about: "${companyName}"`);
    const response = await axios.get('https://api.currentsapi.services/v1/search', {
      params: {
        keywords: companyName,
        language: 'en',
        page_number: 1,
        page_size: 10,
        apiKey: process.env.CURRENTS_API_KEY
      },
      timeout: 5000,
      httpsAgent: new https.Agent({
        rejectUnauthorized: false
      })
    });

    console.log(`   ✅ News API response received`);

    if (!response.data.news || response.data.news.length === 0) {
      console.log(`   ℹ️  No news articles found for "${companyName}"`);
      return '';
    }

    console.log(`   📈 Found ${response.data.news.length} articles`);

    const articles = response.data.news.slice(0, 5);
    console.log(`   📋 Using top ${articles.length} articles for context`);

    const bulletPoints = articles.map((article, index) => {
      const title = article.title || '';
      const description = article.description || '';
      const summary = description ? `${title}: ${description.substring(0, 100)}...` : title;
      console.log(`      ${index + 1}. ${title.substring(0, 60)}...`);
      return `- ${summary}`;
    });

    const finalNews = bulletPoints.join('\n');
    console.log(`   ✅ News summary created: ${finalNews.length} characters`);

    return finalNews;
  } catch (err) {
    console.error('   ❌ News fetch error:', err.message);
    console.log('   ℹ️  Continuing without company news');
    return '';
  }
};

module.exports = { getCompanyNews };
