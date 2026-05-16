const extractCompanyName = (text) => {
  console.log('   🔎 Starting company name extraction...');

  if (!text || typeof text !== 'string') {
    console.log('   ⚠️  Invalid input - returning "Unknown Company"');
    return 'Unknown Company';
  }

  // Try to find "at CompanyName" pattern
  console.log('   🔍 Attempting Pattern 1: "at CompanyName"');
  const atPattern = /at\s+([A-Z][a-zA-Z0-9\s&\-\.]+)/i;
  const atMatch = text.match(atPattern);
  if (atMatch) {
    const company = atMatch[1].trim();
    console.log(`   ✅ Pattern 1 matched: "${company}"`);
    return company;
  }

  // Try to find "Company: X" pattern
  console.log('   🔍 Attempting Pattern 2: "Company: X"');
  const colonPattern = /Company:\s*([A-Z][a-zA-Z0-9\s&\-\.]+)/i;
  const colonMatch = text.match(colonPattern);
  if (colonMatch) {
    const company = colonMatch[1].trim();
    console.log(`   ✅ Pattern 2 matched: "${company}"`);
    return company;
  }

  // Try to find "@ CompanyName" pattern
  console.log('   🔍 Attempting Pattern 3: "@ CompanyName"');
  const atSymbolPattern = /@\s*([A-Z][a-zA-Z0-9\s&\-\.]+)/;
  const atSymbolMatch = text.match(atSymbolPattern);
  if (atSymbolMatch) {
    const company = atSymbolMatch[1].trim();
    console.log(`   ✅ Pattern 3 matched: "${company}"`);
    return company;
  }

  // Fallback: try to find first capitalized multi-word phrase
  console.log('   🔍 Using fallback: finding first capitalized phrase');
  const words = text.split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    if (/^[A-Z]/.test(words[i]) && words[i].length > 3) {
      const company = [words[i], words[i + 1]]
        .filter(w => w && /^[A-Z]/.test(w))
        .join(' ')
        .replace(/[^\w\s&\-\.]/g, '');
      if (company.length > 0) {
        console.log(`   ✅ Fallback matched: "${company}"`);
        return company;
      }
    }
  }

  console.log('   ⚠️  No pattern matched - returning "Unknown Company"');
  return 'Unknown Company';
};

module.exports = extractCompanyName;
