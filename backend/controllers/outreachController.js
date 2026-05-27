const pool = require('../config/db');
const { scrapeJob } = require('../services/scrapeService');
const { getCompanyNews } = require('../services/newsService');
const { generateEmail } = require('../services/aiService');
const { refactorJobDescription } = require('../services/extractionService');
const { getOrCreateCompany, checkJobDescriptionCache, createJobDescription } = require('../services/cacheService');

const generateOutreach = async (req, res) => {
  try {
    console.log('\n');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📧 COLD EMAIL GENERATION STARTED');
    console.log('═══════════════════════════════════════════════════════════');

    const userId = req.user.userId;
    const { jobUrl, jobDescription, targetRole } = req.body;

    console.log(`⏱️ Timestamp: ${new Date().toISOString()}`);
    console.log(`👤 User ID: ${userId}`);
    console.log(`💼 Target Role: ${targetRole}`);
    console.log(`🔗 Job URL: ${jobUrl || 'Not provided'}`);
    console.log(`📝 Manual Description: ${jobDescription ? 'Provided' : 'Not provided'}`);

    // Step 1: Validate input
    console.log('\n[STEP 1] Validating input...');
    if (!jobDescription && !jobUrl) {
      console.log('❌ VALIDATION FAILED: Neither job URL nor description provided');
      return res.status(400).json({ error: 'Job URL or description required' });
    }

    if (!targetRole) {
      console.log('❌ VALIDATION FAILED: Target role not provided');
      return res.status(400).json({ error: 'Target role required' });
    }
    console.log('✅ Input validation passed');

    // Step 2: Verify user exists
    console.log('\n[STEP 2] Verifying user exists in database...');
    const [users] = await pool.query('SELECT id FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      console.log('❌ USER NOT FOUND in database');
      return res.status(404).json({ error: 'User not found' });
    }
    console.log(`✅ User verified - ID: ${userId}`);

    let rawJobDescription = jobDescription || '';
    let refinedJobDescription = jobDescription || '';
    let jobDetails = {
      companyName: 'Unknown Company',
      position: targetRole || 'Unknown Position',
      location: 'Unknown Location',
      cleanedDescription: jobDescription || ''
    };

    // Step 3: Check cache FIRST before scraping (OPTIMIZATION ✨)
    console.log('\n[STEP 3] Checking job description cache...');
    let cachedJobDesc = null;

    if (jobUrl) {
      console.log(`🔍 Checking if job URL is cached: ${jobUrl.substring(0, 50)}...`);
      cachedJobDesc = await checkJobDescriptionCache(jobUrl);
    }

    // Step 3.5: Scrape & refactor only if NOT cached
    if (cachedJobDesc) {
      // Use cached descriptions + extracted details
      console.log('\n[STEP 3.5] Using cached job description (skip scraping & refactoring)');
      rawJobDescription = cachedJobDesc.raw_description;
      refinedJobDescription = cachedJobDesc.refined_description;
      jobDetails.cleanedDescription = refinedJobDescription;
      jobDetails.companyName = cachedJobDesc.company_name;
      if (cachedJobDesc.position) jobDetails.position = cachedJobDesc.position;
      if (cachedJobDesc.location) jobDetails.location = cachedJobDesc.location;
      console.log(`✅ Cached raw size: ${rawJobDescription.length} characters`);
      console.log(`✅ Cached refined size: ${refinedJobDescription.length} characters`);
      console.log(`✅ Cached company: "${jobDetails.companyName}"`);
    } else {
      // Not in cache, need to scrape and refactor

      // Step 3.5a: Scrape job URL if provided
      if (jobUrl && !jobDescription) {
        console.log("\n[STEP 3.5a] Scraping job posting from URL...");
        console.log(`🌐 Scraping: ${jobUrl}`);
        try {
          rawJobDescription = await scrapeJob(jobUrl);
          console.log(
            `✅ Job scraping successful - Extracted ${rawJobDescription.length} characters`,
          );
          console.log(
            `📋 First 200 chars: ${rawJobDescription.substring(0, 200)}...`,
          );
        } catch (err) {
          console.log(`❌ Job scraping failed: ${err.message}`);
          return res
            .status(400)
            .json({
              error:
                "Could not scrape job URL. Please provide job description manually.",
            });
        }
      } else {
        console.log(
          "\n[STEP 3.5a] Using manual job description (no scraping needed)",
        );
        rawJobDescription = jobDescription || "";
        console.log(
          `✅ Job description length: ${rawJobDescription.length} characters`,
        );
      }

      // Step 3.5b: Refactor, clean, and extract job details
      console.log(
        "\n[STEP 3.5b] Processing job description (cleaning, structuring, extracting details)...",
      );
      console.log(`📊 Raw input size: ${rawJobDescription.length} characters`);

      if (!cachedJobDesc) {
        refinedJobDescription = rawJobDescription;
        try {
          jobDetails = await refactorJobDescription(rawJobDescription);
          refinedJobDescription = jobDetails.cleanedDescription;
          console.log(`✅ Job processing completed successfully`);
          console.log(
            `📊 Processed size: ${refinedJobDescription.length} characters`,
          );
          console.log(
            `♻️  Reduction: ${Math.round((1 - refinedJobDescription.length / rawJobDescription.length) * 100)}%`,
          );
        } catch (err) {
          console.log(`⚠️  Job processing failed: ${err.message}`);
          console.log(`ℹ️  Using raw description as fallback`);
          refinedJobDescription = rawJobDescription;
          // Continue with original description if processing fails
        }
      }
    }

    const companyName = jobDetails.companyName;

    // Step 4: Verify and log extracted details
    console.log('\n[STEP 4] Extracted job details:');
    console.log(`   🏢 Company: "${companyName}"`);
    console.log(`   💼 Position: "${jobDetails.position}"`);
    console.log(`   📍 Location: "${jobDetails.location}"`);
    console.log(`   ✅ Details extraction complete`);

    // Step 5: Get or create company (with cached news logic)
    console.log('\n[STEP 5] Getting or creating company (with cached news)...');
    console.log(`🔍 Checking cache for: "${companyName}"`);
    const companyData = await getOrCreateCompany(companyName);
    const newsSummary = companyData.news_summary || '';
    console.log(`✅ Company data retrieved (from ${companyData.isFromCache ? 'cache' : 'API'})`);
    console.log(`📰 News summary length: ${newsSummary.length} characters`);
    if (newsSummary) {
      console.log(`📰 First 200 chars: ${newsSummary.substring(0, 200)}...`);
    }

    // Step 6: Fetch parsed profile data from database
    console.log('\n[STEP 6] Fetching structured profile data from database...');
    let resumeContent = '';
    try {
      const [profiles] = await pool.query(
        'SELECT full_name, phone, current_role, current_company, years_of_experience, education, job_history, skills, projects, achievements, links FROM resume_profiles WHERE user_id = ?',
        [userId]
      );

      if (profiles.length === 0) {
        console.log('⚠️  No profile data found - using minimal information');
        resumeContent = `Candidate looking for ${targetRole} role`;
      } else {
        const profile = profiles[0];

        // Parse JSON fields
        const safeJsonParse = (value) => {
          if (!value) return null;
          if (typeof value === 'object') return value;
          try {
            return JSON.parse(value);
          } catch {
            return null;
          }
        };

        const education = safeJsonParse(profile.education) || [];
        const jobHistory = safeJsonParse(profile.job_history) || [];
        const skills = safeJsonParse(profile.skills) || [];
        const projects = safeJsonParse(profile.projects) || [];
        const achievements = safeJsonParse(profile.achievements) || [];
        const links = safeJsonParse(profile.links) || {};

        // Format profile data as resume text
        let formattedProfile = '';

        if (profile.full_name) {
          formattedProfile += `NAME: ${profile.full_name}\n`;
        }

        if (profile.phone) {
          formattedProfile += `PHONE: ${profile.phone}\n`;
        }

        if (links.linkedin || links.github || links.portfolio) {
          formattedProfile += `PROFILE LINKS:\n`;
          if (links.linkedin) formattedProfile += `- LinkedIn: ${links.linkedin}\n`;
          if (links.github) formattedProfile += `- GitHub: ${links.github}\n`;
          if (links.portfolio) formattedProfile += `- Portfolio: ${links.portfolio}\n`;
        }

        if (profile.current_role || profile.current_company) {
          formattedProfile += `CURRENT POSITION: ${profile.current_role || 'N/A'} at ${profile.current_company || 'N/A'}\n`;
        }

        if (profile.years_of_experience) {
          formattedProfile += `EXPERIENCE: ${profile.years_of_experience}\n`;
        }

        if (education.length > 0) {
          formattedProfile += `\nEDUCATION:\n`;
          education.forEach(edu => {
            formattedProfile += `- ${edu.degree || ''} in ${edu.field || ''} from ${edu.institution || 'N/A'} (${edu.startYear || ''} - ${edu.endYear || ''})\n`;
          });
        }

        if (jobHistory.length > 0) {
          formattedProfile += `\nWORK EXPERIENCE:\n`;
          jobHistory.forEach(job => {
            formattedProfile += `- ${job.title || 'N/A'} at ${job.company || 'N/A'} (${job.startDate || ''} to ${job.endDate || 'Present'})\n`;
            if (job.responsibilities) {
              formattedProfile += `  Responsibilities: ${job.responsibilities}\n`;
            }
            if (job.skillsUsed && job.skillsUsed.length > 0) {
              formattedProfile += `  Skills: ${job.skillsUsed.join(', ')}\n`;
            }
          });
        }

        if (skills.length > 0) {
          formattedProfile += `\nSKILLS: ${skills.join(', ')}\n`;
        }

        if (projects.length > 0) {
          formattedProfile += `\nPROJECTS:\n`;
          projects.forEach(project => {
            formattedProfile += `- ${project.title || 'N/A'}: ${project.description || 'N/A'}\n`;
            if (project.technologiesUsed && project.technologiesUsed.length > 0) {
              formattedProfile += `  Technologies: ${project.technologiesUsed.join(', ')}\n`;
            }
          });
        }

        if (achievements.length > 0) {
          formattedProfile += `\nACHIEVEMENTS:\n`;
          achievements.forEach(achievement => {
            formattedProfile += `- ${achievement}\n`;
          });
        }

        resumeContent = formattedProfile;
        console.log(`✅ Profile data fetched and formatted - Size: ${resumeContent.length} characters`);
        console.log(`📋 Profile sections included:`);
        console.log(`   - Name: ${profile.full_name ? '✅' : '❌'}`);
        console.log(`   - Current role: ${profile.current_role ? '✅' : '❌'}`);
        console.log(`   - Education: ${education.length > 0 ? `✅ (${education.length} entries)` : '❌'}`);
        console.log(`   - Work experience: ${jobHistory.length > 0 ? `✅ (${jobHistory.length} jobs)` : '❌'}`);
        console.log(`   - Skills: ${skills.length > 0 ? `✅ (${skills.length} skills)` : '❌'}`);
        console.log(`   - Projects: ${projects.length > 0 ? `✅ (${projects.length} projects)` : '❌'}`);
        console.log(`   - Achievements: ${achievements.length > 0 ? `✅ (${achievements.length} achievements)` : '❌'}`);
      }
    } catch (err) {
      console.error('❌ PROFILE FETCH ERROR:', err.message);
      resumeContent = `Candidate looking for ${targetRole} role`;
    }

    // Step 6: Generate email with AI
    console.log('\n[STEP 6] Generating personalized email with AI...');
    console.log('🤖 Calling AI service with:');
    console.log(`   - Profile data size: ${resumeContent.length} characters`);
    console.log(`   - Job description size: ${refinedJobDescription.length} characters`);
    console.log(`   - Company: "${companyName}"`);
    console.log(`   - Target role: "${targetRole}"`);
    console.log(`   - News summary size: ${newsSummary.length} characters`);

    const { subject, body } = await generateEmail({
      resume: resumeContent,
      jobDescription: refinedJobDescription,
      companyName,
      targetRole,
      newsSummary,
      jobUrl: jobUrl || null
    });

    console.log(`✅ Email generated successfully`);
    console.log(`📧 Subject: "${subject}"`);
    console.log(`📬 Email body length: ${body.length} characters`);
    console.log(`📋 First 300 chars of body: ${body.substring(0, 300)}...`);

    // Step 8: Store job description (only if not already cached)
    console.log('\n[STEP 8] Processing job description storage...');
    let jobDescData;

    if (cachedJobDesc) {
      // Already cached, use the cached ID and company info
      jobDescData = {
        id: cachedJobDesc.id,
        isFromCache: true
      };
      console.log(`✅ Using cached job description (ID: ${jobDescData.id})`);
    } else {
      // New job description, create it with company info
      jobDescData = await createJobDescription(
        jobUrl || null,
        rawJobDescription,
        refinedJobDescription,
        companyData.id,
        companyName,
        jobDetails.position || targetRole,
        jobDetails.location || null
      );
      console.log(`✅ New job description stored (ID: ${jobDescData.id})`);
    }

    // Step 9: Save to database (using cached references)
    console.log('\n[STEP 9] Saving generated email to outreach history...');
    const [result] = await pool.query(
      `INSERT INTO outreach_history
       (user_id, company_id, job_description_id, target_role, email_subject, email_body, status)
       VALUES (?, ?, ?, ?, ?, ?, 'active')`,
      [userId, companyData.id, jobDescData.id, targetRole, subject, body]
    );

    console.log(`✅ Email saved to database`);
    console.log(`🎯 Record ID: ${result.insertId}`);

    // Seed v1 into version history
    await pool.query(
      `INSERT INTO outreach_versions (outreach_id, user_id, version_number, email_subject, email_body)
       VALUES (?, ?, 1, ?, ?)`,
      [result.insertId, userId, subject, body]
    );
    console.log(`✅ Version v1 seeded`);

    // Create generated event
    await pool.query(
      `INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata)
       VALUES (?, ?, 'generated', ?)`,
      [result.insertId, userId, JSON.stringify({ version_number: 1 })]
    );
    console.log(`✅ Event tracked: generated`);

    // Step 10: Success response
    console.log('\n[STEP 10] Sending response to client...');
    const responseData = {
      id: result.insertId,
      emailSubject: subject,
      emailBody: body,
      companyName,
      company_id: companyData.id,
      job_description_id: jobDescData.id,
      createdAt: new Date()
    };

    console.log('✅ Response prepared');
    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('✅ COLD EMAIL GENERATION COMPLETED SUCCESSFULLY');
    console.log('═══════════════════════════════════════════════════════════\n');

    res.json(responseData);
  } catch (err) {
    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('❌ COLD EMAIL GENERATION FAILED');
    console.log('═══════════════════════════════════════════════════════════');
    console.error('❌ Error:', err.message);
    console.error('Stack trace:', err.stack);
    console.log('═══════════════════════════════════════════════════════════\n');
    res.status(500).json({ error: err.message || 'Failed to generate email' });
  }
};

const getOutreachHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const [history] = await pool.query(
      `SELECT
        oh.id,
        c.name as company_name,
        oh.target_role as role,
        oh.email_subject,
        oh.created_at
       FROM outreach_history oh
       JOIN companies c ON oh.company_id = c.id
       WHERE oh.user_id = ? AND oh.status = 'active'
       ORDER BY oh.created_at DESC`,
      [userId]
    );

    res.json(history);
  } catch (err) {
    console.error('Get history error:', err);
    res.status(500).json({ error: err.message });
  }
};

const getOutreachDetail = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const [history] = await pool.query(
      `SELECT
        oh.*,
        c.name as company_name,
        jd.raw_description,
        jd.refined_description,
        jd.job_url,
        jd.position,
        jd.location
       FROM outreach_history oh
       JOIN companies c ON oh.company_id = c.id
       JOIN job_descriptions jd ON oh.job_description_id = jd.id
       WHERE oh.id = ? AND oh.user_id = ? AND oh.status = 'active'`,
      [id, userId]
    );

    if (history.length === 0) {
      return res.status(404).json({ error: 'Outreach not found' });
    }

    res.json(history[0]);
  } catch (err) {
    console.error('Get detail error:', err);
    res.status(500).json({ error: err.message });
  }
};

const deleteOutreach = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    // Verify ownership
    const [outreach] = await pool.query(
      'SELECT id FROM outreach_history WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (outreach.length === 0) {
      return res.status(404).json({ error: 'Outreach not found' });
    }

    // Soft delete by setting status to 'deleted'
    await pool.query(
      'UPDATE outreach_history SET status = ?, updated_at = NOW() WHERE id = ?',
      ['deleted', id]
    );

    res.json({ success: true, message: 'Outreach deleted successfully' });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ error: err.message });
  }
};

const updateOutreach = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { emailSubject, emailBody } = req.body;

    if (!emailSubject || !emailBody) {
      return res.status(400).json({ error: 'emailSubject and emailBody are required' });
    }

    // Verify ownership
    const [outreach] = await pool.query(
      'SELECT id FROM outreach_history WHERE id = ? AND user_id = ? AND status = ?',
      [id, userId, 'active']
    );
    if (outreach.length === 0) {
      return res.status(404).json({ error: 'Outreach not found' });
    }

    // Update main record
    await pool.query(
      'UPDATE outreach_history SET email_subject = ?, email_body = ?, updated_at = NOW() WHERE id = ?',
      [emailSubject.trim(), emailBody.trim(), id]
    );

    // Get next version number
    const [maxResult] = await pool.query(
      'SELECT COALESCE(MAX(version_number), 0) as max_v FROM outreach_versions WHERE outreach_id = ?',
      [id]
    );
    const nextVersion = maxResult[0].max_v + 1;

    // Insert new version
    await pool.query(
      'INSERT INTO outreach_versions (outreach_id, user_id, version_number, email_subject, email_body) VALUES (?, ?, ?, ?, ?)',
      [id, userId, nextVersion, emailSubject.trim(), emailBody.trim()]
    );

    // Create edited event
    await pool.query(
      `INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata)
       VALUES (?, ?, 'edited', ?)`,
      [id, userId, JSON.stringify({ version_number: nextVersion })]
    );

    // Prune to keep only 5 most recent versions
    await pool.query(
      `DELETE FROM outreach_versions
       WHERE outreach_id = ?
       AND id NOT IN (
         SELECT id FROM (
           SELECT id FROM outreach_versions
           WHERE outreach_id = ?
           ORDER BY created_at DESC
           LIMIT 5
         ) AS keep_versions
       )`,
      [id, id]
    );

    console.log(`✅ Email updated - v${nextVersion} saved`);
    res.json({ success: true, updatedAt: new Date() });
  } catch (err) {
    console.error('Update outreach error:', err);
    res.status(500).json({ error: err.message });
  }
};

const getVersions = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    // Verify ownership
    const [outreach] = await pool.query(
      'SELECT id FROM outreach_history WHERE id = ? AND user_id = ? AND status = ?',
      [id, userId, 'active']
    );
    if (outreach.length === 0) {
      return res.status(404).json({ error: 'Outreach not found' });
    }

    const [versions] = await pool.query(
      `SELECT id, version_number, email_subject, email_body, created_at
       FROM outreach_versions
       WHERE outreach_id = ?
       ORDER BY version_number DESC`,
      [id]
    );

    res.json(versions);
  } catch (err) {
    console.error('Get versions error:', err);
    res.status(500).json({ error: err.message });
  }
};

const restoreVersion = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id, versionId } = req.params;

    // Verify ownership
    const [outreach] = await pool.query(
      'SELECT id FROM outreach_history WHERE id = ? AND user_id = ? AND status = ?',
      [id, userId, 'active']
    );
    if (outreach.length === 0) {
      return res.status(404).json({ error: 'Outreach not found' });
    }

    // Verify version belongs to this outreach
    const [version] = await pool.query(
      'SELECT id, email_subject, email_body FROM outreach_versions WHERE id = ? AND outreach_id = ?',
      [versionId, id]
    );
    if (version.length === 0) {
      return res.status(404).json({ error: 'Version not found' });
    }

    const { email_subject, email_body } = version[0];

    // Restore version as current
    await pool.query(
      'UPDATE outreach_history SET email_subject = ?, email_body = ?, updated_at = NOW() WHERE id = ?',
      [email_subject, email_body, id]
    );

    // Create version_restored event
    await pool.query(
      `INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata)
       VALUES (?, ?, 'version_restored', ?)`,
      [id, userId, JSON.stringify({ restored_version_id: versionId })]
    );

    console.log(`✅ Version ${versionId} restored`);
    res.json({ success: true, emailSubject: email_subject, emailBody: email_body });
  } catch (err) {
    console.error('Restore version error:', err);
    res.status(500).json({ error: err.message });
  }
};

const regenerateOutreach = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    console.log('\n');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('🔄 EMAIL REGENERATION STARTED');
    console.log('═══════════════════════════════════════════════════════════');

    // Verify ownership and get current outreach details
    const [outreachList] = await pool.query(
      `SELECT oh.id, oh.email_subject, oh.email_body, oh.user_id, oh.target_role, oh.job_description_id,
              jd.raw_description, jd.refined_description, jd.job_url, c.name as company_name
       FROM outreach_history oh
       JOIN job_descriptions jd ON oh.job_description_id = jd.id
       JOIN companies c ON oh.company_id = c.id
       WHERE oh.id = ? AND oh.user_id = ? AND oh.status = 'active'`,
      [id, userId]
    );

    if (outreachList.length === 0) {
      return res.status(404).json({ error: 'Outreach not found' });
    }

    const outreach = outreachList[0];
    const currentSubject = outreach.email_subject;
    const currentBody = outreach.email_body;

    console.log(`⏱️ Timestamp: ${new Date().toISOString()}`);
    console.log(`👤 User ID: ${userId}`);
    console.log(`📧 Outreach ID: ${id}`);
    console.log(`💼 Target Role: ${outreach.target_role}`);
    console.log(`🏢 Company: ${outreach.company_name}`);

    // Get user profile for regeneration
    console.log('\n[STEP 1] Fetching user profile data...');
    const [profiles] = await pool.query(
      'SELECT full_name, phone, current_role, current_company, years_of_experience, education, job_history, skills, projects, achievements, links FROM resume_profiles WHERE user_id = ?',
      [userId]
    );

    // Get next version number upfront
    const [maxResult] = await pool.query(
      'SELECT COALESCE(MAX(version_number), 0) as max_v FROM outreach_versions WHERE outreach_id = ?',
      [id]
    );
    const nextVersionNum = maxResult[0].max_v + 1;

    let resumeContent = '';
    if (profiles.length > 0) {
      const profile = profiles[0];

      const safeJsonParse = (value) => {
        if (!value) return null;
        if (typeof value === 'object') return value;
        try {
          return JSON.parse(value);
        } catch {
          return null;
        }
      };

      const education = safeJsonParse(profile.education) || [];
      const jobHistory = safeJsonParse(profile.job_history) || [];
      const skills = safeJsonParse(profile.skills) || [];
      const projects = safeJsonParse(profile.projects) || [];
      const achievements = safeJsonParse(profile.achievements) || [];
      const links = safeJsonParse(profile.links) || {};

      let formattedProfile = '';

      if (profile.full_name) {
        formattedProfile += `NAME: ${profile.full_name}\n`;
      }

      if (profile.phone) {
        formattedProfile += `PHONE: ${profile.phone}\n`;
      }

      if (links.linkedin || links.github || links.portfolio) {
        formattedProfile += `PROFILE LINKS:\n`;
        if (links.linkedin) formattedProfile += `- LinkedIn: ${links.linkedin}\n`;
        if (links.github) formattedProfile += `- GitHub: ${links.github}\n`;
        if (links.portfolio) formattedProfile += `- Portfolio: ${links.portfolio}\n`;
      }

      if (profile.current_role || profile.current_company) {
        formattedProfile += `CURRENT POSITION: ${profile.current_role || 'N/A'} at ${profile.current_company || 'N/A'}\n`;
      }

      if (profile.years_of_experience) {
        formattedProfile += `EXPERIENCE: ${profile.years_of_experience}\n`;
      }

      if (education.length > 0) {
        formattedProfile += `\nEDUCATION:\n`;
        education.forEach(edu => {
          formattedProfile += `- ${edu.degree || ''} in ${edu.field || ''} from ${edu.institution || 'N/A'} (${edu.startYear || ''} - ${edu.endYear || ''})\n`;
        });
      }

      if (jobHistory.length > 0) {
        formattedProfile += `\nWORK EXPERIENCE:\n`;
        jobHistory.forEach(job => {
          formattedProfile += `- ${job.title || 'N/A'} at ${job.company || 'N/A'} (${job.startDate || ''} to ${job.endDate || 'Present'})\n`;
          if (job.responsibilities) {
            formattedProfile += `  Responsibilities: ${job.responsibilities}\n`;
          }
          if (job.skillsUsed && job.skillsUsed.length > 0) {
            formattedProfile += `  Skills: ${job.skillsUsed.join(', ')}\n`;
          }
        });
      }

      if (skills.length > 0) {
        formattedProfile += `\nSKILLS: ${skills.join(', ')}\n`;
      }

      if (projects.length > 0) {
        formattedProfile += `\nPROJECTS:\n`;
        projects.forEach(project => {
          formattedProfile += `- ${project.title || 'N/A'}: ${project.description || 'N/A'}\n`;
          if (project.technologiesUsed && project.technologiesUsed.length > 0) {
            formattedProfile += `  Technologies: ${project.technologiesUsed.join(', ')}\n`;
          }
        });
      }

      if (achievements.length > 0) {
        formattedProfile += `\nACHIEVEMENTS:\n`;
        achievements.forEach(achievement => {
          formattedProfile += `- ${achievement}\n`;
        });
      }

      resumeContent = formattedProfile;
      console.log(`✅ Profile data fetched - Size: ${resumeContent.length} characters`);
    } else {
      resumeContent = `Candidate looking for ${outreach.target_role} role`;
      console.log(`⚠️ No profile data found - using minimal information`);
    }

    // Get company news
    console.log('\n[STEP 2] Fetching company news...');
    const companyData = await getOrCreateCompany(outreach.company_name);
    const newsSummary = companyData.news_summary || '';
    console.log(`✅ Company news retrieved (from ${companyData.isFromCache ? 'cache' : 'API'})`);
    console.log(`📰 News summary length: ${newsSummary.length} characters`);

    // Generate new email with same prompt as initial generation
    console.log('\n[STEP 3] Generating personalized email with AI...');
    console.log('🤖 Calling AI service with:');
    console.log(`   - Profile data size: ${resumeContent.length} characters`);
    console.log(`   - Job description size: ${outreach.refined_description.length} characters`);
    console.log(`   - Company: "${outreach.company_name}"`);
    console.log(`   - Target role: "${outreach.target_role}"`);
    console.log(`   - Job URL: ${outreach.job_url || 'Not provided'}`);
    console.log(`   - News summary size: ${newsSummary.length} characters`);

    const { subject, body } = await generateEmail({
      resume: resumeContent,
      jobDescription: outreach.refined_description,
      companyName: outreach.company_name,
      targetRole: outreach.target_role,
      newsSummary,
      jobUrl: outreach.job_url || null
    });

    console.log(`✅ Email generated successfully`);
    console.log(`📧 Subject: "${subject}"`);
    console.log(`📬 Email body length: ${body.length} characters`);

    // Update outreach_history with new content
    console.log('\n[STEP 4] Updating outreach record...');
    await pool.query(
      'UPDATE outreach_history SET email_subject = ?, email_body = ?, updated_at = NOW() WHERE id = ?',
      [subject, body, id]
    );
    console.log(`✅ Outreach record updated`);

    // Save the newly generated email as a new version
    console.log('\n[STEP 5] Saving regenerated email as new version...');
    await pool.query(
      'INSERT INTO outreach_versions (outreach_id, user_id, version_number, email_subject, email_body) VALUES (?, ?, ?, ?, ?)',
      [id, userId, nextVersionNum, subject, body]
    );
    console.log(`✅ Regenerated email saved as Version ${nextVersionNum}`);

    // Create regenerated event
    await pool.query(
      `INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata)
       VALUES (?, ?, 'regenerated', ?)`,
      [id, userId, JSON.stringify({ version_number: nextVersionNum })]
    );

    // Prune to keep only 5 most recent versions
    console.log('\n[STEP 6] Pruning version history...');
    await pool.query(
      `DELETE FROM outreach_versions
       WHERE outreach_id = ?
       AND id NOT IN (
         SELECT id FROM (
           SELECT id FROM outreach_versions
           WHERE outreach_id = ?
           ORDER BY created_at DESC
           LIMIT 5
         ) AS keep_versions
       )`,
      [id, id]
    );
    console.log(`✅ Version history pruned to 5 most recent`);

    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('✅ EMAIL REGENERATION COMPLETED SUCCESSFULLY');
    console.log('═══════════════════════════════════════════════════════════\n');

    res.json({ success: true, emailSubject: subject, emailBody: body });
  } catch (err) {
    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('❌ EMAIL REGENERATION FAILED');
    console.log('═══════════════════════════════════════════════════════════');
    console.error('❌ Error:', err.message);
    console.error('Stack trace:', err.stack);
    console.log('═══════════════════════════════════════════════════════════\n');
    res.status(500).json({ error: err.message });
  }
};

const getOutreachEvents = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    // Verify ownership
    const [outreach] = await pool.query(
      'SELECT id FROM outreach_history WHERE id = ? AND user_id = ? AND status = ?',
      [id, userId, 'active']
    );
    if (outreach.length === 0) {
      return res.status(404).json({ error: 'Outreach not found' });
    }

    const [events] = await pool.query(
      `SELECT id, outreach_id, event_type, metadata, created_at
       FROM outreach_events
       WHERE outreach_id = ?
       ORDER BY created_at ASC`,
      [id]
    );

    res.json(events);
  } catch (err) {
    console.error('Get events error:', err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = { generateOutreach, getOutreachHistory, getOutreachDetail, deleteOutreach, updateOutreach, getVersions, restoreVersion, regenerateOutreach, getOutreachEvents };
