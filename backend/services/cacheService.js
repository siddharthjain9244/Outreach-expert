const pool = require('../config/db');
const { getCompanyNews } = require('./newsService');

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Get or create company with cached news
const getOrCreateCompany = async (companyName) => {
  try {
    // Check if company exists
    const [companies] = await pool.query(
      'SELECT id, news_summary, last_updated FROM companies WHERE name = ?',
      [companyName]
    );

    if (companies.length > 0) {
      const company = companies[0];
      const lastUpdated = new Date(company.last_updated);
      const now = new Date();
      const timeDiff = now - lastUpdated;

      // If news is less than 1 week old, use cached news
      if (timeDiff < ONE_WEEK_MS) {
        console.log(`✅ Company found in cache: ${companyName} (news age: ${Math.floor(timeDiff / (24 * 60 * 60 * 1000))} days)`);
        return {
          id: company.id,
          name: companyName,
          news_summary: company.news_summary || '',
          isFromCache: true
        };
      }
    }

    // If company not in cache or news is stale, fetch fresh news
    console.log(`🔄 Fetching fresh news for: ${companyName}`);
    const newsSummary = await getCompanyNews(companyName);

    if (companies.length > 0) {
      // Update existing company
      await pool.query(
        'UPDATE companies SET news_summary = ?, last_updated = NOW() WHERE name = ?',
        [newsSummary, companyName]
      );
      console.log(`✅ Company news updated: ${companyName}`);
      return {
        id: companies[0].id,
        name: companyName,
        news_summary: newsSummary,
        isFromCache: false
      };
    } else {
      // Create new company entry
      const [result] = await pool.query(
        'INSERT INTO companies (name, news_summary) VALUES (?, ?)',
        [companyName, newsSummary]
      );
      console.log(`✅ New company created: ${companyName} (ID: ${result.insertId})`);
      return {
        id: result.insertId,
        name: companyName,
        news_summary: newsSummary,
        isFromCache: false
      };
    }
  } catch (err) {
    console.error(`❌ Error in getOrCreateCompany: ${err.message}`);
    throw err;
  }
};

// Check if job description exists in cache (returns cached data if found)
const checkJobDescriptionCache = async (jobUrl) => {
  try {
    // If no job URL, can't check cache (manual description)
    if (!jobUrl) {
      return null;
    }

    const [existing] = await pool.query(
      'SELECT id, raw_description, refined_description, company_id, company_name, position, location FROM job_descriptions WHERE job_url = ?',
      [jobUrl]
    );

    if (existing.length > 0) {
      const cached = existing[0];
      console.log(`✅ Job description found in cache (URL: ${jobUrl.substring(0, 50)}...)`);
      console.log(`   🏢 Company: "${cached.company_name}"`);
      console.log(`   📋 Cached raw size: ${cached.raw_description.length} chars`);
      console.log(`   📋 Cached refined size: ${cached.refined_description.length} chars`);
      return {
        id: cached.id,
        raw_description: cached.raw_description,
        refined_description: cached.refined_description,
        company_id: cached.company_id,
        company_name: cached.company_name,
        position: cached.position,
        location: cached.location,
        isFromCache: true
      };
    }

    return null;
  } catch (err) {
    console.error(`❌ Error in checkJobDescriptionCache: ${err.message}`);
    throw err;
  }
};

// Create new job description entry (only called after scraping/refactoring)
const createJobDescription = async (jobUrl, rawDescription, refinedDescription, companyId, companyName, position, location) => {
  try {
    // Validate that we have the required data
    if (!rawDescription || !refinedDescription) {
      throw new Error('Raw and refined descriptions are required');
    }

    // Create new job description entry
    const [result] = await pool.query(
      `INSERT INTO job_descriptions
       (job_url, raw_description, refined_description, company_id, company_name, position, location)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [jobUrl || null, rawDescription, refinedDescription, companyId || null, companyName || null, position || null, location || null]
    );

    console.log(`✅ New job description created (ID: ${result.insertId})`);
    console.log(`   🏢 Company: "${companyName}"`);
    console.log(`   📋 Raw size: ${rawDescription.length} chars`);
    console.log(`   📋 Refined size: ${refinedDescription.length} chars`);
    return {
      id: result.insertId,
      isFromCache: false
    };
  } catch (err) {
    console.error(`❌ Error in createJobDescription: ${err.message}`);
    throw err;
  }
};

module.exports = {
  getOrCreateCompany,
  checkJobDescriptionCache,
  createJobDescription
};
