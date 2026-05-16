const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { extractTextFromPDF } = require('./services/resumeParserService');

const testPdfExtraction = async () => {
  try {
    console.log('🔍 Testing PDF extraction...\n');

    const pdfPath = path.join(__dirname, '../Siddharth_Jain_Resume_ptm_2 (2) (2).pdf');

    if (!fs.existsSync(pdfPath)) {
      console.error('❌ PDF file not found at:', pdfPath);
      process.exit(1);
    }

    console.log('📄 Reading PDF file:', pdfPath);
    const pdfBuffer = fs.readFileSync(pdfPath);
    console.log(`✓ PDF loaded (${pdfBuffer.length} bytes)\n`);

    console.log('⏳ Extracting text from PDF...');
    const extractedText = await extractTextFromPDF(pdfBuffer);

    console.log('\n✅ SUCCESS! Text extracted:\n');
    console.log('='.repeat(80));
    console.log(extractedText);
    console.log('='.repeat(80));
    console.log(`\n📊 Statistics:`);
    console.log(`   - Text length: ${extractedText.length} characters`);
    console.log(`   - Lines: ${extractedText.split('\n').length}`);
    console.log(`   - Words: ${extractedText.split(/\s+/).length}`);

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  }
};

testPdfExtraction();
