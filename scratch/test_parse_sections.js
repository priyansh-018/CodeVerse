const fs = require('fs');

const part1 = fs.readFileSync('scratch/user_data_part1.txt', 'utf8');
const part2 = fs.readFileSync('scratch/user_data_part2.txt', 'utf8');
const fullText = part1 + '\n' + part2;

// Robust CSV Line Parser
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  result.push(current.trim());
  return result;
}

const lines = fullText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

console.log('Total non-empty lines in combined data:', lines.length);

// Let's identify all section headers
const sections = {};
let currentSection = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  if (line.startsWith('CODEVERSE 2.0') || line.startsWith('ALL VIT HOSTELLERS') ||
      line.startsWith('VIT HOSTELLER DIRECTORY') || line.startsWith('VIT DAY SCHOLARS') ||
      line.startsWith('EXTERNAL PARTICIPANTS') || line.startsWith('UNVERIFIED & PENDING')) {
    currentSection = line;
    sections[currentSection] = [];
    continue;
  }

  if (currentSection) {
    sections[currentSection].push(line);
  }
}

console.log('\n--- Sections Detected ---');
for (const [secName, secLines] of Object.entries(sections)) {
  console.log(`[${secName}] -> ${secLines.length} lines`);
}
