const axios = require('axios');

// const generateEmail2 = async ({ resume, jobDescription, companyName, targetRole, newsSummary }) => {
//   try {
//     console.log('   🤖 Building AI prompt for email generation');
//     console.log('   📋 Prompt composition:');
//     console.log(`      - Resume data: ${resume ? resume.length + ' chars' : 'None'}`);
//     console.log(`      - Target role: "${targetRole}"`);
//     console.log(`      - Job description: ${jobDescription ? jobDescription.length + ' chars' : 'None'}`);
//     console.log(`      - Company news: ${newsSummary ? newsSummary.length + ' chars' : 'None'}`);

//     const prompt = `You are an expert cold email writer for tech job seekers. Generate a personalized, concise recruiter cold email.

// Resume:
// ${resume || 'No resume provided'}

// Target Role: ${targetRole || 'Not specified'}

// Job Description:
// ${jobDescription || 'No job description provided'}

// Recent Company News:
// ${newsSummary || 'No recent news available'}

// Instructions:
// 1. Write a professional cold email (150-200 words)
// 2. Reference the role and company
// 3. Naturally incorporate 1-2 company news items if available
// 4. Be concise, natural, and personalized
// 5. Respond ONLY with JSON in this exact format:
// {
//   "subject": "Your email subject here",
//   "body": "Your email body here"
// }`;

//     console.log('   ⏳ Sending request to OpenAI API (gpt-4o-mini model)');

//     const response = await axios.post(
//       'https://api.openai.com/v1/chat/completions',
//       {
//         model: 'gpt-4o-mini',
//         messages: [
//           { role: 'system', content: 'You are a professional cold email writer. Always respond with valid JSON only.' },
//           { role: 'user', content: prompt }
//         ],
//         temperature: 0.7
//       },
//       {
//         headers: {
//           'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
//           'Content-Type': 'application/json'
//         },
//         timeout: 30000
//       }
//     );

//     console.log('   ✅ OpenAI API response received');
//     console.log(`   📊 API Response Status: ${response.status}`);
//     console.log(`   🔢 Tokens used - Prompt: ${response.data.usage.prompt_tokens}, Completion: ${response.data.usage.completion_tokens}, Total: ${response.data.usage.total_tokens}`);

//     const content = response.data.choices[0].message.content;
//     console.log(`   📝 Raw response content length: ${content.length} characters`);
//     console.log(`   📋 First 150 chars: ${content.substring(0, 150)}...`);

//     console.log('   🧹 Parsing JSON from response...');
//     const jsonMatch = content.match(/\{[\s\S]*\}/);

//     if (!jsonMatch) {
//       console.log('   ❌ No JSON found in response');
//       throw new Error('Invalid JSON response from OpenAI');
//     }

//     console.log('   ✅ JSON extracted from response');

//     const parsed = JSON.parse(jsonMatch[0]);
//     console.log('   ✅ JSON parsing successful');

//     const subject = parsed.subject || 'Collaboration Opportunity';
//     const body = parsed.body || 'Email generation failed';

//     console.log(`   📧 Email Subject: "${subject}"`);
//     console.log(`   📬 Email Body Length: ${body.length} characters`);
//     console.log(`   ✅ Email generation successful`);

//     return {
//       subject,
//       body
//     };
//   } catch (err) {
//     console.error('   ❌ AI GENERATION ERROR:', err.message);
//     console.error('   Stack:', err.stack);
//     throw new Error('Failed to generate email: ' + err.message);
//   }
// };

// const axios = require('axios');

const generateEmail1 = async ({
  resume,
  jobDescription,
  companyName,
  targetRole,
  newsSummary,
  jobUrl
}) => {
  try {
    console.log('   🤖 Building AI prompt for email generation');
    console.log('   📋 Prompt composition:');
    console.log(`      - Resume data: ${resume ? resume.length + ' chars' : 'None'}`);
    console.log(`      - Company: "${companyName || 'Not specified'}"`);
    console.log(`      - Target role: "${targetRole || 'Not specified'}"`);
    console.log(`      - Job URL: ${jobUrl ? jobUrl.substring(0, 50) + '...' : 'Not provided'}`);
    console.log(`      - Job description: ${jobDescription ? jobDescription.length + ' chars' : 'None'}`);
    console.log(`      - Company news: ${newsSummary ? newsSummary.length + ' chars' : 'None'}`);

    const prompt = `
You are an expert job outreach assistant helping software engineers write highly personalized cold emails to recruiters, hiring managers, and engineering leaders.

Write a cold outreach email that is:
- concise
- natural
- professional
- personalized
- non-generic
- likely to get recruiter response

CANDIDATE PROFILE:
${resume || 'No resume provided'}

TARGET ROLE:
${targetRole || 'Not specified'}

TARGET COMPANY:
${companyName || 'Not specified'}

JOB URL (For Reference):
${jobUrl || 'No job URL provided'}

JOB DESCRIPTION:
${jobDescription || 'No job description provided'}

RECENT COMPANY NEWS:
${newsSummary || 'No recent news available'}

EMAIL REQUIREMENTS:

1. Generate:
- concise email subject 
- professional outreach body

2. Subject line: 
- maximum 8 words 
- recruiter friendly 
- role-focused

Good examples:
- Interested in Backend Engineer Role
- Application for ${targetRole || 'Open Role'}
- Backend Engineer | 3+ YOE

3. Email body should be 160-200 words maximum.

4. Email structure:
- greeting
- short self introduction
- strongest relevant experience/skills that match the job posting
- reference to the specific job/role (mention the job URL or position title naturally)
- why company/role is interesting
- mention 1 company news item if relevant
- polite CTA with job URL reference
- professional signoff with contact details
  - Include full name
  - Include phone number if available
  - Include LinkedIn URL if available (as clickable link or full URL)

5. Job URL Reference (IMPORTANT):
${jobUrl ? `- Job posting URL: ${jobUrl}\n- Include this URL in the email for recruiter reference\n- Add it naturally in CTA or closing remarks` : '- No job URL available, reference the role based on job description'}
- This helps recruiter understand which position you are applying for

==================================================
TECHNICAL PERSONALIZATION RULES
==================================================

The email MUST clearly communicate:
- years of experience
- strongest technical stack
- backend/frontend/cloud expertise
- engineering ownership
- scalable systems experience
- technologies matching the job description

IMPORTANT:
Recruiter should instantly understand:
- what candidate specializes in
- technical seniority
- strongest engineering strengths
- why candidate fits the role

==================================================
SKILL MATCHING RULES
==================================================

1. Extract key technologies from the job description.

2. Match them against candidate resume.

3. Naturally include overlapping technologies.

4. Mention only relevant technologies.

5. Never dump large skill lists.

GOOD:
"I have spent the last 3+ years building scalable backend systems using Node.js, TypeScript, PostgreSQL, Redis, and AWS."

BAD:
"JavaScript, TypeScript, React, Node.js, MongoDB, PostgreSQL, Docker, Redis, AWS, Git..."

==================================================
EXPERIENCE HIGHLIGHTING
==================================================

If resume includes:
- scalability work
- production systems
- distributed systems
- cloud infrastructure
- performance optimization
- architecture ownership
- leadership
- platform engineering

mention them naturally in concise recruiter-friendly language.

Example:
"My recent work has focused on scalable microservices, distributed APIs, and cloud-native deployments on AWS."

6. Tone:
- confident but humble
- professional but human
- concise

7. Signature Block:
- Must include candidate name
- Add phone number if available
- If LinkedIn URL exists, include it in signature (e.g., "LinkedIn: [URL]" or as a plain URL)
- Keep signature concise and professional
- This helps recruiters reach out directly through preferred channels

8. Avoid:
- "Hope you are doing well"
- "I came across this amazing opportunity"
- overly formal language
- buzzword stuffing
- fake excitement

9. Job URL in Email:
${jobUrl ? `- MUST include the job URL: ${jobUrl}
- Include it in the call-to-action or closing remarks
- Format: "Looking forward to discussing how I can contribute to this role: ${jobUrl}"
- This is critical for recruiter reference` : '- Reference the job posting naturally if job URL is not available'}

10. Personalization priority:
Priority 1: role fit
Priority 2: candidate experience
Priority 3: company/news relevance

11. If no company news exists:
skip naturally.

12. Never invent experience or skills not present in candidate profile.

13. Return ONLY valid JSON in EXACT format:

{
  "subject": "string",
  "body": "string"
}
`;

    console.log('   ⏳ Sending request to OpenAI API (gpt-4o-mini model)');

    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `
You are a professional recruiter outreach email writer.

Rules:
- Always return valid JSON only
- No markdown
- No code fences
- No explanations
- No extra fields
- Output must be parseable JSON
`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 700
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    console.log('   ✅ OpenAI API response received');
    console.log(`   📊 API Response Status: ${response.status}`);

    if (response.data.usage) {
      console.log(
        `   🔢 Tokens used - Prompt: ${response.data.usage.prompt_tokens}, Completion: ${response.data.usage.completion_tokens}, Total: ${response.data.usage.total_tokens}`
      );
    }

    const content = response.data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    console.log(`   📝 Raw response length: ${content.length} chars`);

    let parsed;
    try {
      parsed = JSON.parse(content);
      console.log('   ✅ JSON parsing successful');
    } catch (parseError) {
      console.error('   ❌ JSON parse failed:', parseError.message);
      throw new Error('Invalid JSON response from OpenAI');
    }

    const subject = parsed.subject?.trim() || 'Collaboration Opportunity';
    const body = parsed.body?.trim() || 'Email generation failed';

    console.log(`   📧 Email Subject: "${subject}"`);
    console.log(`   📬 Email Body Length: ${body.length} chars`);
    console.log('   ✅ Email generation successful');

    return {
      subject,
      body
    };
  } catch (err) {
    console.error('   ❌ AI GENERATION ERROR:', err.message);

    if (err.response) {
      console.error('   Response status:', err.response.status);
      console.error('   Response data:', err.response.data);
    }

    throw new Error('Failed to generate email: ' + err.message);
  }
};

const generateEmail = async ({
  resume,
  jobDescription,
  companyName,
  targetRole,
  newsSummary,
  jobUrl
}) => {
  try {
    console.log('🤖 Generating outreach email...');

    console.log('📋 Input Summary:');
    console.log(`   - Resume Length: ${resume ? resume.length : 0} chars`);
    console.log(`   - Company: ${companyName || 'N/A'}`);
    console.log(`   - Role: ${targetRole || 'N/A'}`);
    console.log(`   - Job URL: ${jobUrl || 'N/A'}`);
    console.log(`   - Job Description Length: ${jobDescription ? jobDescription.length : 0} chars`);
    console.log(`   - News Summary Length: ${newsSummary ? newsSummary.length : 0} chars`);

    const prompt = `
You are an elite candidate outreach email writer helping SOFTWARE ENGINEERS send cold outreach emails to recruiters, hiring managers, and engineering leaders.

==================================================
CRITICAL PERSPECTIVE RULES
==================================================

The email is ALWAYS written:

FROM:
- software engineer candidate
- applicant
- job seeker

TO:
- recruiter
- hiring manager
- engineering manager

IMPORTANT:
The candidate is reaching out regarding a job opportunity.

NEVER write from recruiter perspective.

NEVER say:
- "I reviewed your profile"
- "You seem like a great fit"
- "We are hiring"
- "Your profile stands out"
- "I'd like to discuss this opportunity"

The sender is ALWAYS the candidate.

==================================================
CANDIDATE PROFILE
==================================================

${resume || 'No resume provided'}

==================================================
TARGET ROLE
==================================================

${targetRole || 'Not specified'}

==================================================
TARGET COMPANY
==================================================

${companyName || 'Not specified'}

==================================================
JOB URL
==================================================

${jobUrl || 'No job URL provided'}

==================================================
JOB DESCRIPTION
==================================================

${jobDescription || 'No job description provided'}

==================================================
RECENT COMPANY NEWS
==================================================

${newsSummary || 'No company news available'}

==================================================
GOAL
==================================================

Generate a highly personalized recruiter outreach email.

The email should:
- sound human
- sound technically credible
- feel concise
- feel personalized
- feel written by a real engineer
- avoid generic AI wording
- clearly explain why the candidate fits the role

==================================================
EMAIL REQUIREMENTS
==================================================

Generate:
1. Email subject
2. Email body

==================================================
SUBJECT RULES
==================================================

- max 10-15 words
- concise
- role-focused
- natural

GOOD EXAMPLES:
- Backend Engineer | 3+ YOE
- Interested in SDE-2 Backend Role
- Application for Platform Engineer

==================================================
EMAIL STRUCTURE
==================================================

1. Short greeting

2. Quick introduction:
- candidate background
- years of experience
- strongest expertise

3. Technical fit:
- strongest relevant technologies
- production/scalable systems experience
- backend/frontend/cloud expertise
- engineering ownership if available

4. Role/company interest:
- why role is relevant
- why company is interesting
- mention recent company news ONLY if useful and natural

5. Concise CTA:
- express interest in discussing the role
- naturally reference the role/job posting

6. Professional signature:
- candidate name
- phone number if available
- LinkedIn URL if available
- GitHub URL if available

==================================================
TECHNICAL PERSONALIZATION
==================================================

Extract technologies from the job description.

Match them against the candidate profile.

Mention:
- years of experience
- strongest technical stack
- relevant frameworks/platforms
- scalable systems work
- cloud/backend expertise
- architecture/performance work if available

IMPORTANT:
The recruiter should immediately understand:
- candidate seniority
- strongest technical strengths
- role relevance
- engineering maturity

GOOD:
"I've spent the last 3+ years building scalable backend systems using Node.js, TypeScript, PostgreSQL, Redis, and AWS."

BAD:
"I know JavaScript, React, Node.js, MongoDB, Docker, Redis..."

==================================================
JOB URL RULES
==================================================

${
  jobUrl
    ? `
IMPORTANT:
- MUST mention the specific role/job posting naturally
- MUST include the job URL ONCE in the email
- Include it naturally near the CTA or closing

GOOD EXAMPLE:
"I'd love the opportunity to discuss how my experience aligns with this role:
${jobUrl}"
`
    : `
Reference the role naturally using the job description.
`
}

==================================================
SIGNATURE RULES
==================================================

IMPORTANT:
If candidate profile contains:
- LinkedIn
- GitHub
- Portfolio
- phone number

then include them naturally in signature.

Example:

Best,
Siddharth Jain
+91 XXXXX XXXXX
LinkedIn: https://linkedin.com/in/xxxxx
GitHub: https://github.com/xxxxx

==================================================
STYLE RULES
==================================================

The email should:
- sound natural
- sound technically strong
- sound concise
- sound recruiter-friendly
- avoid fluff
- avoid generic AI phrasing

Avoid:
- "Hope you are doing well"
- "I came across this opportunity"
- "excited to apply"
- fake enthusiasm
- corporate buzzwords
- overly formal language

Keep sentences:
- short
- direct
- human

==================================================
IMPORTANT RULES
==================================================

- NEVER invent experience
- NEVER invent technologies
- NEVER exaggerate achievements
- NEVER generate recruiter-side messaging
- NEVER sound robotic
- prioritize technical fit over generic enthusiasm
- email should feel like real cold outreach from engineer

==================================================
OUTPUT FORMAT
==================================================

Return ONLY valid JSON.

{
  "subject": "string",
  "body": "string"
}
`;

    console.log('⏳ Sending request to OpenAI...');

    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4o-mini',
        response_format: {
          type: 'json_object'
        },
        messages: [
          {
            role: 'system',
            content: `
You write highly effective candidate-to-recruiter cold outreach emails for software engineers.

STRICT RULES:
- Candidate is ALWAYS sender
- Recruiter is ALWAYS receiver
- Return ONLY valid JSON
- No markdown
- No explanations
- No extra keys
- No recruiter perspective
- Keep emails concise and natural
`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.55,
        max_tokens: 800
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    console.log('✅ OpenAI response received');

    if (response.data?.usage) {
      console.log(
        `📊 Tokens Used | Prompt: ${response.data.usage.prompt_tokens} | Completion: ${response.data.usage.completion_tokens} | Total: ${response.data.usage.total_tokens}`
      );
    }

    const content = response.data?.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    console.log(`📝 Response Length: ${content.length} chars`);

    let parsed;

    try {
      parsed = JSON.parse(content);
      console.log('✅ JSON parsed successfully');
    } catch (parseError) {
      console.error('❌ Failed to parse JSON:', parseError.message);
      console.error('Raw Response:', content);

      throw new Error('Invalid JSON response from OpenAI');
    }

    const subject = parsed.subject?.trim();
    const body = parsed.body?.trim();

    if (!subject || !body) {
      throw new Error('Missing subject/body in AI response');
    }

    console.log('📧 Subject: "${subject}"');
    console.log('📬 Body Length: "${body.length}" chars');

    return {
      subject,
      body
    };

  } catch (err) {
    console.error('❌ AI EMAIL GENERATION ERROR:', err.message);

    if (err.response) {
      console.error('Status:', err.response.status);
      console.error('Response:', err.response.data);
    }

    throw new Error('Failed to generate outreach email: ' + err.message);
  }
    
};


module.exports = { generateEmail };
