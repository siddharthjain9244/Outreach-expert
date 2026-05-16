const axios = require('axios');

// const refactorJobDescription = async (rawJobDescription) => {
//   try {
//     console.log('   🧹 Cleaning and refactoring job description...');
//     console.log(`   📝 Raw input size: ${rawJobDescription.length} characters`);

//     if (!rawJobDescription || rawJobDescription.length === 0) {
//       console.log('   ⚠️  Empty job description provided');
//       return rawJobDescription;
//     }

//     const prompt = `You are an expert job description processor. Your task is to clean, refactor, and structure a raw job description that may contain garbage data, HTML remnants, duplicate content, and irrelevant information.

// RAW JOB DESCRIPTION:
// ${rawJobDescription}

// TASK: Clean and refactor this job description into professional, clean format.

// REQUIREMENTS:
// 1. Remove all HTML tags, special characters, encoding garbage, and formatting noise
// 2. Remove duplicate lines and redundant information
// 3. Remove navigation elements, footer content, cookie notices, ads, analytics, and metadata
// 4. Remove contact info, application links, recruiter watermarks (unless it's actual company info)
// 5. Keep only the actual job posting content
// 6. Preserve company name, job title, location, requirements, responsibilities, and qualifications
// 7. Structure it logically with clear sections
// 8. Remove excessive whitespace and multiple line breaks
// 9. Fix garbled, corrupted, or illegible text
// 10. Make it readable and professional quality
// 11. Extract and highlight the COMPANY NAME at the beginning

// OUTPUT FORMAT (EXACTLY):
// COMPANY: [Extracted Company Name]
// POSITION: [Job Title]
// LOCATION: [Location if mentioned]

// [Cleaned job description content with key sections clearly organized]

// IMPORTANT:
// - Return ONLY the refactored content
// - No markdown, no code blocks, no meta-commentary
// - If company name is unclear, still proceed with cleaning
// - Make it look like a professional job posting`;

//     console.log('   ⏳ Sending to Gemini API for deep cleaning and refactoring...');

//     const response = await axios.post(
//       `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${process.env.GEMINI_API_KEY}`,
//       {
//         contents: [
//           {
//             parts: [
//               {
//                 text: prompt
//               }
//             ]
//           }
//         ],
//         generationConfig: {
//           temperature: 0.3,
//           topP: 0.9,
//           topK: 40,
//           maxOutputTokens: 4000
//         }
//       },
//       {
//         headers: {
//           'Content-Type': 'application/json'
//         },
//         timeout: 30000
//       }
//     );

//     if (!response.data.candidates || response.data.candidates.length === 0) {
//       console.log('   ⚠️  Gemini refactoring failed - using raw description');
//       return rawJobDescription;
//     }

//     const refactoredDescription = response.data.candidates[0].content.parts[0].text.trim();

//     if (!refactoredDescription || refactoredDescription.length === 0) {
//       console.log('   ⚠️  Empty response from Gemini - using raw description');
//       return rawJobDescription;
//     }

//     console.log(`   ✅ Description refactored successfully by AI`);
//     console.log(`   📊 Size: ${rawJobDescription.length} chars → ${refactoredDescription.length} chars`);
//     const reduction = Math.round((1 - refactoredDescription.length / rawJobDescription.length) * 100);
//     if (reduction > 0) {
//       console.log(`   ♻️  Garbage removed: ${reduction}% reduction`);
//     }

//     return refactoredDescription;
//   } catch (err) {
//     console.error('   ❌ Refactoring error:', err.message);
//     console.log('   ℹ️  Using raw description as fallback');
//     return rawJobDescription;
//   }
// };

const refactorJobDescription = async (rawJobDescription) => {
  try {
    console.log('   🧹 Cleaning and structuring job description...');
    console.log(`   📝 Raw input size: ${rawJobDescription?.length || 0} chars`);

    if (!rawJobDescription?.trim()) {
      console.log('   ⚠️ Empty job description');
      return {
        companyName: 'Unknown Company',
        position: 'Unknown Position',
        location: 'Unknown Location',
        cleanedDescription: ''
      };
    }

    const prompt = `
You are an expert job posting parser.

Your task is to clean and structure raw scraped job descriptions.

RAW JOB DESCRIPTION:
${rawJobDescription}

TASKS:

1. Remove:
- HTML tags
- CSS
- JavaScript
- cookie notices
- navigation menus
- ads
- analytics text
- duplicate lines
- irrelevant footer/header content
- apply links
- recruiter spam
- tracking params
- corrupted symbols

2. Preserve:
- company name
- job title
- location
- role summary
- responsibilities
- requirements
- qualifications
- tech stack
- benefits (if useful)

3. Extract:
- hiring company
- position title
- location

4. Structure content professionally.

IMPORTANT RULES:
- Company must be actual hiring company, not recruiter/job board.
- If unknown, return "Unknown Company".
- Return ONLY valid JSON.
- No markdown.
- No explanations.
- No code blocks.

Return EXACT JSON:

{
  "companyName": "string",
  "position": "string",
  "location": "string",
  "cleanedDescription": "string"
}
`;

    const geminiModel = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    console.log(`   🤖 Using Gemini model: ${geminiModel}`);
    console.log('   ⏳ Sending to Gemini API...');

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 3500,
          responseMimeType: 'application/json'
        }
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    const content =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!content) {
      console.log('   ⚠️ Empty Gemini response, fallback to raw');
      return {
        companyName: 'Unknown Company',
        position: 'Unknown Position',
        location: 'Unknown Location',
        cleanedDescription: rawJobDescription
      };
    }

    let parsed;

    try {
      parsed = JSON.parse(content);
    } catch (err) {
      console.error('   ❌ JSON parse failed:', err.message);

      return {
        companyName: 'Unknown Company',
        position: 'Unknown Position',
        location: 'Unknown Location',
        cleanedDescription: rawJobDescription
      };
    }

    const result = {
      companyName:
        parsed.companyName?.trim() || 'Unknown Company',

      position:
        parsed.position?.trim() || 'Unknown Position',

      location:
        parsed.location?.trim() || 'Unknown Location',

      cleanedDescription:
        parsed.cleanedDescription?.trim() || rawJobDescription
    };

    console.log('   ✅ Job description processed successfully');
    console.log(`   🏢 Company: ${result.companyName}`);
    console.log(`   💼 Position: ${result.position}`);
    console.log(`   📍 Location: ${result.location}`);
    console.log(
      `   📊 Size: ${rawJobDescription.length} → ${result.cleanedDescription.length} chars`
    );

    return result;
  } catch (err) {
    console.error('   ❌ Refactoring error:', err.message);

    return {
      companyName: 'Unknown Company',
      position: 'Unknown Position',
      location: 'Unknown Location',
      cleanedDescription: rawJobDescription || ''
    };
  }
};


const extractCompanyNameWithAI = async (jobDescription) => {
  try {
    console.log('   🤖 Extracting company name using AI...');

    if (!jobDescription || jobDescription.length === 0) {
      console.log('   ⚠️  Empty job description - returning "Unknown Company"');
      return 'Unknown Company';
    }

    const prompt = `Extract the company name from this job description.

JOB DESCRIPTION:
${jobDescription}

TASK: Identify the company that is HIRING for this position.

RULES:
1. Return ONLY the company name - exactly as written, no quotes or extra text
2. The company must be the ACTUAL HIRING ORGANIZATION (the employer), NOT:
   - A recruiter or staffing agency
   - A job board or portal
   - A contractor or freelance platform
   - A middleman company
3. Look for patterns like:
   - "COMPANY: [Name]" (if explicitly stated)
   - "Join [Company]", "We are [Company]"
   - "At [Company]", "[Company] is hiring"
4. Return the official company name in its proper form
5. If the description starts with "COMPANY:" use that line to extract the name

CRITICAL: Return ONLY the company name, nothing else. No explanation, no quotes, no punctuation. If truly unable to determine, return: Unknown Company`;

    console.log('   ⏳ Sending to Gemini for company extraction...');

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          topP: 0.8,
          topK: 5,
          maxOutputTokens: 50
        }
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );

    if (!response.data.candidates || response.data.candidates.length === 0) {
      console.log('   ⚠️  No response from Gemini - using "Unknown Company"');
      return 'Unknown Company';
    }

    let companyName = response.data.candidates[0].content.parts[0].text.trim();

    // Clean up the response
    companyName = companyName
      .replace(/^["'`]/g, '')
      .replace(/["'`]$/g, '')
      .replace(/\*/g, '')
      .replace(/\./g, '')
      .trim();

    if (!companyName || companyName === '' || companyName.length > 100) {
      console.log('   ⚠️  Invalid company name response - using "Unknown Company"');
      return 'Unknown Company';
    }

    console.log(`   ✅ Company name extracted: "${companyName}"`);
    return companyName;
  } catch (err) {
    console.error('   ❌ Company extraction error:', err.message);
    console.log('   ℹ️  Falling back to "Unknown Company"');
    return 'Unknown Company';
  }
};

module.exports = { refactorJobDescription, extractCompanyNameWithAI };
