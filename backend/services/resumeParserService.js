const axios = require('axios');
const path = require('path');

let pdfjs = null;

const initPdfjs = async () => {
  if (!pdfjs) {
    pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = path.join(
      __dirname,
      '../node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'
    );
  }
  return pdfjs;
};

const calculateDuration = (startDate, endDate) => {
  if (!startDate) return '';

  const start = new Date(startDate);
  if (isNaN(start.getTime())) return '';

  let end;
  if (!endDate || endDate.toLowerCase() === 'present' || endDate.toLowerCase().includes('present')) {
    end = new Date();
  } else {
    end = new Date(endDate);
  }

  if (isNaN(end.getTime())) return '';

  const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years === 0 && remainingMonths === 0) return '';
  if (years === 0) return `${remainingMonths} month${remainingMonths > 1 ? 's' : ''}`;
  if (remainingMonths === 0) return `${years} year${years > 1 ? 's' : ''}`;

  return `${years} year${years > 1 ? 's' : ''} ${remainingMonths} month${remainingMonths > 1 ? 's' : ''}`;
};

const calculateYearsOfExperience = (jobHistory) => {
  if (!Array.isArray(jobHistory) || jobHistory.length === 0) return '';

  let totalMonths = 0;

  jobHistory.forEach(job => {
    if (job.startDate) {
      const start = new Date(job.startDate);
      const end = job.endDate && job.endDate.toLowerCase() !== 'present' ? new Date(job.endDate) : new Date();

      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
        totalMonths += months;
      }
    }
  });

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years === 0 && months === 0) return '';
  if (years === 0) return `${months} month${months > 1 ? 's' : ''}`;
  if (months === 0) return `${years} year${years > 1 ? 's' : ''}`;

  return `${years} year${years > 1 ? 's' : ''} ${months} month${months > 1 ? 's' : ''}`;
};

const extractTextFromPDF = async (buffer) => {
  try {
    const pdf = await initPdfjs();

    const uint8Array = new Uint8Array(buffer);
    const loadingTask = pdf.getDocument({ data: uint8Array });
    const pdfDocument = await loadingTask.promise;
    const numPages = pdfDocument.numPages;

    let fullText = '';

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();

      const pageText = textContent.items
        .map(item => item.str)
        .join(' ');

      fullText += pageText + '\n\n';
    }

    fullText = fullText.trim();
    console.log('\n✅ PDF EXTRACTION SUCCESS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`Total Pages: ${numPages}`);
    console.log(`Extracted Text Length: ${fullText.length} characters`);
    console.log('\nExtracted Text Preview:');
    console.log(fullText.substring(0, 500) + '...\n');

    return fullText;
  } catch (err) {
    console.error('PDF extraction error:', err.message);
    throw new Error('Failed to extract text from PDF: ' + err.message);
  }
};

const parseResumeWithGemini = async (resumeText) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY not configured');
    }

    const today = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const currentDate = `${monthNames[today.getMonth()]} ${today.getFullYear()}`;

    const prompt = `You are an expert resume parser. Extract structured information from the following resume text and return ONLY valid JSON in this exact format:

Resume Text:
${resumeText}

IMPORTANT: Today's date is ${currentDate}. Use this for calculating durations.

Instructions:
- Extract all information accurately from the resume
- For all dates, use "MMM yyyy" format (e.g., "Jan 2020")
- For current/ongoing positions where end date says "Present" or "Currently", use "Present" as the end date
- Calculate duration field accurately in "X years Y months" format, treating "Present" as today (${currentDate})
- Example: If startDate is "Dec 2024" and endDate is "Present", duration should reflect months from Dec 2024 to ${currentDate}
- responsibilities: Format as bullet points separated by newline"
- skills should be an array of skill strings
- projects should include title, description, and technologiesUsed (as arrays) and description should Format as bullet points separated by newline
- links should include URLs for linkedin, github, portfolio, etc.
- Extract phone number in format: +1-234-567-8900 or (234) 567-8900 or similar valid format
- If a field is missing, use empty string for strings, empty array for arrays
- Return ONLY the JSON object, no additional text

Return ONLY this JSON structure:
{
  "userName": "",
  "phone": "",
  "currentRole": "",
  "currentCompany": "",
  "yearsOfExperience": "",
  "education": [
    {
      "degree": "",
      "field": "",
      "institution": "",
      "startYear": "",
      "endYear": ""
    }
  ],
  "jobHistory": [
    {
      "title": "",
      "company": "",
      "startDate": "",
      "endDate": "",
      "duration": "",
      "location": "",
      "responsibilities": "",
      "skillsUsed": []
    }
  ],
  "skills": [],
  "projects": [
    {
      "title": "",
      "description": "",
      "technologiesUsed": []
    }
  ],
  "achievements": [],
  "links": {
    "linkedin": "",
    "github": "",
    "portfolio": "",
    "leetcode": "",
    "hackerrank": "",
    "codechef": "",
    "codeforces": ""
  }
}`;

    const geminiModel = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
    console.log(`Using Gemini model: ${geminiModel}`);

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${process.env.GEMINI_API_KEY}`,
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
          temperature: 0.2,
          topP: 0.8,
          topK: 10
        }
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 60000
      }
    );

    if (!response.data.candidates || response.data.candidates.length === 0) {
      throw new Error('No response from Gemini API');
    }

    const content = response.data.candidates[0].content.parts[0].text;

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response from Gemini');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    console.log('\n✅ GEMINI PARSING SUCCESS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Extracted Data:');
    console.log(`  Name: ${parsed.userName}`);
    console.log(`  Current Role: ${parsed.currentRole}`);
    console.log(`  Current Company: ${parsed.currentCompany}`);
    console.log(`  Skills: ${JSON.stringify(parsed.skills).substring(0, 100)}`);
    console.log(`  Job History Count: ${parsed.jobHistory?.length || 0}`);
    console.log(`  Education Count: ${parsed.education?.length || 0}`);
    console.log(`\nFull Response:`);
    console.log(JSON.stringify(parsed, null, 2) + '\n');

    if (Array.isArray(parsed.jobHistory)) {
      parsed.jobHistory = parsed.jobHistory.map(job => ({
        ...job,
        duration: job.duration || calculateDuration(job.startDate, job.endDate)
      }));
    }

    if (!parsed.yearsOfExperience || parsed.yearsOfExperience === '') {
      parsed.yearsOfExperience = calculateYearsOfExperience(parsed.jobHistory);
    }

    return parsed;
  } catch (err) {
    console.error('Gemini parsing error:', err.message);
    throw new Error('Failed to parse resume: ' + err.message);
  }
};

const parseResume = async (fileBuffer) => {
  try {
    const resumeText = await extractTextFromPDF(fileBuffer);
    const parsedData = await parseResumeWithGemini(resumeText);
    return parsedData;
  } catch (err) {
    console.error('Resume parsing error:', err.message);
    throw err;
  }
};

module.exports = { parseResume, extractTextFromPDF, parseResumeWithGemini };
