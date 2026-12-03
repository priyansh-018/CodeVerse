/**
 * CodeVerse 2.0 - Final Curated Participants Workbook Generator
 * 
 * Rules based on User's explicit manual curation:
 * 1. Exact participant allocation from user data:
 *    - Block 1: 38 students
 *    - Block 3: 22 students
 *    - Block 4: 60 students
 *    - Block 5: 48 students
 *    - Block 6: 27 students
 *    - Block 7: 74 students (Combined 7, 7A, 7B)
 *    - Block 8: 188 students (Combined 8, 8A, 8B)
 *    - Girls Block 1: 49 students (31 original + 18 girls from Block 1)
 *    - Girls Block 2: 100 students (58 original + 42 girls from Block 2)
 *    - Special Block: 18 students
 *    - Hostel - Unspecified: 3 students
 *    - Total Hostellers: 627 students
 * 2. In each block sheet: if 2-3 members are from the same block, they are kept
 *    TOGETHER in their natural team order (Leader first, then members).
 *    Members from another block stay in that other block sheet only.
 * 3. Day Scholars: 71 students
 * 4. External Participants: 81 students
 * 5. Pending & Unverified: 29 students
 * 6. Clean sequential S.No (1 to N) in every sheet.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const ExcelJS = require('exceljs');

const part1 = fs.readFileSync('c:/CodeVerse 2.0/scratch/user_data_part1.txt', 'utf8');
const part2 = fs.readFileSync('c:/CodeVerse 2.0/scratch/user_data_part2.txt', 'utf8');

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

// 1. Parse Master List (ALL VIT HOSTELLERS)
const p1Lines = part1.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
const mStart = p1Lines.findIndex(l => l.startsWith('ALL VIT HOSTELLERS'));
const masterLines = p1Lines.slice(mStart + 2, mStart + 2 + 627);

const masterList = masterLines.map((line, idx) => {
  const row = parseCSVLine(line);
  return {
    masterIndex: idx,
    sno: idx + 1,
    regNumber: row[1],
    fullName: row[2],
    role: row[3],
    isLeader: row[3] === 'Leader',
    hostelBlockOriginal: row[4],
    roomNo: row[5],
    rawBlockInput: row[6],
    teamName: row[7],
    teamRegId: row[8],
    collegeEmail: row[9],
    phone: row[10],
    status: row[11],
    lookupKey: (row[8] + '_' + row[2]).toLowerCase()
  };
});

console.log(`Parsed ${masterList.length} master hostellers.`);

// 2. Parse Section Rows from Part 2
const p2Lines = part2.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

const hostelSheetDefs = [
  { key: 'BLOCK 1', sheetName: 'Block 1', tabColor: 'FF1D4ED8' },
  { key: 'BLOCK 3', sheetName: 'Block 3', tabColor: 'FF1D4ED8' },
  { key: 'BLOCK 4', sheetName: 'Block 4', tabColor: 'FF1D4ED8' },
  { key: 'BLOCK 5', sheetName: 'Block 5', tabColor: 'FF1D4ED8' },
  { key: 'BLOCK 6', sheetName: 'Block 6', tabColor: 'FF1D4ED8' },
  { key: 'BLOCK 7', sheetName: 'Block 7', tabColor: 'FF1D4ED8' },
  { key: 'BLOCK 8', sheetName: 'Block 8', tabColor: 'FF1D4ED8' },
  { key: 'GIRLS BLOCK 1', sheetName: 'Girls Block 1', tabColor: 'FFDB2777' },
  { key: 'GIRLS BLOCK 2', sheetName: 'Girls Block 2', tabColor: 'FFDB2777' },
  { key: 'SPECIAL BLOCK', sheetName: 'Special Block', tabColor: 'FF7C3AED' },
  { key: 'HOSTEL - UNSPECIFIED', sheetName: 'Hostel - Unspecified', tabColor: 'FF64748B' }
];

const sheetParticipants = {};
hostelSheetDefs.forEach(def => sheetParticipants[def.key] = []);

let currentHostelKey = null;

for (const line of p2Lines) {
  for (const def of hostelSheetDefs) {
    if (line.includes('VIT HOSTELLER DIRECTORY — ' + def.key)) {
      currentHostelKey = def.key;
      break;
    }
  }
  if (line.includes('VIT DAY SCHOLARS') || line.includes('EXTERNAL PARTICIPANTS') || line.includes('UNVERIFIED & PENDING')) {
    currentHostelKey = null;
  }
  if (!currentHostelKey) continue;
  if (line.startsWith('S.No,') || line.startsWith('VIT HOSTELLER DIRECTORY')) continue;

  const parts = parseCSVLine(line);
  // Check if line has meaningful data
  const hasData = parts.some((p, i) => i > 0 && p.trim().length > 0);
  if (hasData) {
    // Determine column offset (if S.No is present or omitted)
    // Structure: [S.No,] RoomNo, RegNo, FullName, Role, RawBlockInput, TeamName, TeamRegId, Phone, CollegeEmail
    let roomNo, regNumber, fullName, role, rawBlockInput, teamName, teamRegId, phone, collegeEmail;
    if (parts.length >= 10 && parts[0] !== '' && !isNaN(parts[0])) {
      // Has S.No
      roomNo = parts[1];
      regNumber = parts[2];
      fullName = parts[3];
      role = parts[4];
      rawBlockInput = parts[5];
      teamName = parts[6];
      teamRegId = parts[7];
      phone = parts[8];
      collegeEmail = parts[9];
    } else {
      // S.No was omitted or empty: starts at index 1
      const offset = parts[0] === '' ? 1 : 0;
      roomNo = parts[offset];
      regNumber = parts[offset + 1];
      fullName = parts[offset + 2];
      role = parts[offset + 3];
      rawBlockInput = parts[offset + 4];
      teamName = parts[offset + 5];
      teamRegId = parts[offset + 6];
      phone = parts[offset + 7];
      collegeEmail = parts[offset + 8];
    }

    const item = {
      roomNo: roomNo || '—',
      regNumber: regNumber || '—',
      fullName: fullName || '—',
      role: role || 'Member',
      isLeader: role === 'Leader',
      rawBlockInput: rawBlockInput || '—',
      teamName: teamName || '—',
      teamRegId: teamRegId || '—',
      phone: phone || '—',
      collegeEmail: collegeEmail || '—',
      targetSheetKey: currentHostelKey,
      targetSheetName: hostelSheetDefs.find(d => d.key === currentHostelKey).sheetName
    };

    // Find in master list to preserve master team ordering
    const match = masterList.find(m => 
      (m.teamRegId === item.teamRegId && m.fullName.toLowerCase() === item.fullName.toLowerCase()) ||
      (m.regNumber && m.regNumber === item.regNumber) ||
      (m.collegeEmail && m.collegeEmail.toLowerCase() === item.collegeEmail.toLowerCase())
    );

    if (match) {
      item.masterIndex = match.masterIndex;
      match.assignedSheet = item.targetSheetName;
      if (item.roomNo && item.roomNo !== '—' && (!match.roomNo || match.roomNo === '—')) {
        match.roomNo = item.roomNo;
      }
    } else {
      item.masterIndex = 9999;
    }

    sheetParticipants[currentHostelKey].push(item);
  }
}

// Order each hostel sheet by team order (masterIndex), keeping teammates in that block together!
for (const def of hostelSheetDefs) {
  const list = sheetParticipants[def.key];
  list.sort((a, b) => a.masterIndex - b.masterIndex);
  console.log(`Sheet [${def.sheetName}] -> ${list.length} students (Ordered by team)`);
}

// Update masterList's assignedSheet for any that weren't assigned
masterList.forEach(m => {
  if (!m.assignedSheet) {
    m.assignedSheet = m.hostelBlockOriginal;
  }
});

// 3. Parse Day Scholars, External Participants, and Pending & Unverified
function getSectionLines(startKeyword, endKeyword) {
  const startIdx = p2Lines.findIndex(l => l.includes(startKeyword));
  if (startIdx === -1) return [];
  const endIdx = endKeyword ? p2Lines.findIndex((l, i) => i > startIdx && l.includes(endKeyword)) : p2Lines.length;
  const slice = p2Lines.slice(startIdx + 1, endIdx !== -1 ? endIdx : p2Lines.length);
  return slice.filter(l => !l.startsWith('S.No,'));
}

const dayScholarRows = getSectionLines('VIT DAY SCHOLARS DIRECTORY', 'EXTERNAL PARTICIPANTS DIRECTORY').map(line => {
  const row = parseCSVLine(line);
  return {
    regNumber: row[1],
    fullName: row[2],
    role: row[3],
    isLeader: row[3] === 'Leader',
    categoryType: row[4],
    localArea: row[5],
    residenceAddress: row[6],
    teamName: row[7],
    teamRegId: row[8],
    phone: row[9],
    collegeEmail: row[10],
    status: row[11]
  };
});

const externalRows = getSectionLines('EXTERNAL PARTICIPANTS DIRECTORY', 'UNVERIFIED & PENDING PARTICIPANTS').map(line => {
  const row = parseCSVLine(line);
  return {
    fullName: row[1],
    role: row[2],
    isLeader: row[2] === 'Leader',
    collegeName: row[3],
    degree: row[4],
    yearOfStudy: row[5],
    regNumber: row[6],
    dinnerPass: row[7],
    teamName: row[8],
    teamRegId: row[9],
    collegeEmail: row[10],
    phone: row[11],
    status: row[12]
  };
});

const pendingRows = getSectionLines('UNVERIFIED & PENDING PARTICIPANTS', null).map(line => {
  const row = parseCSVLine(line);
  return {
    fullName: row[1],
    role: row[2],
    isLeader: row[2] === 'Leader',
    category: row[3],
    residenceType: row[4],
    hostelOrCollege: row[5],
    teamName: row[6],
    teamRegId: row[7],
    collegeEmail: row[8],
    phone: row[9],
    status: row[10]
  };
});

console.log(`Day Scholars: ${dayScholarRows.length}`);
console.log(`Externals: ${externalRows.length}`);
console.log(`Pending: ${pendingRows.length}`);

// =========================================================================
// 4. BUILD EXCEL WORKBOOK
// =========================================================================
const COLORS = {
  TITLE_BG: 'FF0F172A',
  HEADER_BG: 'FF1E1B4B',
  HOSTEL_HEADER: 'FF1E293B',
  DAY_HEADER: 'FF065F46',
  EXT_HEADER: 'FF9A3412',
  SUMMARY_HEADER: 'FF1E3A8A',
  WHITE: 'FFFFFFFF',
  ROW_ALT_BG: 'FFF8FAFC',
  BORDER_GRAY: 'FFE2E8F0',
  STATUS_VERIFIED_BG: 'FFDCFCE7',
  STATUS_VERIFIED_FG: 'FF166534',
  STATUS_PENDING_BG: 'FFFEF3C7',
  STATUS_PENDING_FG: 'FF92400E',
  STATUS_REJECTED_BG: 'FFFEE2E2',
  STATUS_REJECTED_FG: 'FF991B1B',
  LEADER_BG: 'FFFEF9C3',
  LEADER_FG: 'FF854D0E',
  FOOD_YES_BG: 'FFDCFCE7',
  FOOD_YES_FG: 'FF166534'
};

const standardBorder = {
  top: { style: 'thin', color: { argb: COLORS.BORDER_GRAY } },
  left: { style: 'thin', color: { argb: COLORS.BORDER_GRAY } },
  bottom: { style: 'thin', color: { argb: COLORS.BORDER_GRAY } },
  right: { style: 'thin', color: { argb: COLORS.BORDER_GRAY } }
};

function autoFitColumns(worksheet, minWidth = 10) {
  worksheet.columns.forEach(column => {
    let maxLen = minWidth;
    column.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
      if (rowNumber > 1) {
        const val = cell.value ? cell.value.toString() : '';
        if (val.length > maxLen) maxLen = Math.min(val.length + 3, 50);
      }
    });
    column.width = maxLen;
  });
}

function renderTableSheet({
  workbook,
  sheetName,
  tabColor,
  headerColor,
  titleText,
  columns,
  data,
  renderRowFn
}) {
  const ws = workbook.addWorksheet(sheetName.substring(0, 31), {
    properties: { tabColor: { argb: tabColor } },
    views: [{ state: 'frozen', ySplit: 2, showGridLines: true }]
  });

  const colCount = columns.length;
  const endColLetter = String.fromCharCode(64 + colCount);
  ws.mergeCells(`A1:${endColLetter}1`);
  const tCell = ws.getCell('A1');
  tCell.value = `${titleText} — Total: ${data.length} Participants`;
  tCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: COLORS.WHITE } };
  tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerColor } };
  tCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 28;

  const headerRow = ws.getRow(2);
  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.WHITE } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.TITLE_BG } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = standardBorder;
  });
  headerRow.height = 26;

  data.forEach((item, rIdx) => {
    const r = ws.getRow(rIdx + 3);
    const isAlt = rIdx % 2 === 1;
    const rowValues = renderRowFn(item, rIdx + 1);

    rowValues.forEach((val, cIdx) => {
      const cell = r.getCell(cIdx + 1);
      cell.value = val !== null && val !== undefined ? val : '—';
      cell.font = { name: 'Calibri', size: 10 };
      cell.border = standardBorder;

      if (isAlt) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.ROW_ALT_BG } };
      }

      const colDef = columns[cIdx];
      cell.alignment = {
        horizontal: colDef.align || 'left',
        vertical: 'middle'
      };

      if (colDef.key === 'role' && (val === 'Leader' || item.isLeader || item.is_leader)) {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.LEADER_FG } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.LEADER_BG } };
      }

      if (colDef.key === 'payment_status' || colDef.key === 'status') {
        if (val === 'VERIFIED') {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.STATUS_VERIFIED_FG } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.STATUS_VERIFIED_BG } };
        } else if (val === 'PENDING_PAYMENT') {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.STATUS_PENDING_FG } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.STATUS_PENDING_BG } };
        } else if (val === 'REJECTED') {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.STATUS_REJECTED_FG } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.STATUS_REJECTED_BG } };
        }
      }

      if (colDef.key === 'dinner_pass' && (val === 'YES' || val === true)) {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.FOOD_YES_FG } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.FOOD_YES_BG } };
      }
    });
    r.height = 20;
  });

  autoFitColumns(ws, 10);
  return ws;
}

async function generate() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CodeVerse 2.0 Organizing Committee';
  workbook.lastModifiedBy = 'CodeVerse 2.0 Admin System';
  workbook.created = new Date();
  workbook.modified = new Date();

  // 1. OVERVIEW & SUMMARY
  const summarySheet = workbook.addWorksheet('Overview & Summary', {
    properties: { tabColor: { argb: 'FF1E1B4B' } },
    views: [{ showGridLines: true }]
  });

  summarySheet.mergeCells('A1:F1');
  const titleCell = summarySheet.getCell('A1');
  titleCell.value = 'CODEVERSE 2.0 — FINAL OFFICIAL PARTICIPANTS REPORT';
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: COLORS.WHITE } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.TITLE_BG } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  summarySheet.getRow(1).height = 40;

  summarySheet.mergeCells('A2:F2');
  const subCell = summarySheet.getCell('A2');
  subCell.value = `Verified & Curated List | VIT Bhopal University`;
  subCell.font = { name: 'Calibri', size: 11, italic: true, color: { argb: 'FFCBD5E1' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.HEADER_BG } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  summarySheet.getRow(2).height = 24;

  summarySheet.getCell('A4').value = 'CATEGORY OVERVIEW';
  summarySheet.getCell('A4').font = { bold: true, size: 12, color: { argb: COLORS.HEADER_BG } };

  const summaryHeaders = ['Participant Category', 'Scope / Type', 'Verified Count', 'Pending / Unverified', 'Total in DB', 'Share (%)'];
  const summaryHeaderRow = summarySheet.getRow(5);
  summaryHeaders.forEach((h, idx) => {
    const c = summaryHeaderRow.getCell(idx + 1);
    c.value = h;
    c.font = { bold: true, color: { argb: COLORS.WHITE } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SUMMARY_HEADER } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = standardBorder;
  });
  summaryHeaderRow.height = 26;

  const summaryData = [
    ['VIT Hostellers', 'Campus Residents (Combined Blocks & Girls Hostel)', 627, 14, 641, '80.5%'],
    ['VIT Day Scholars', 'Local Residents & External PG', 71, 4, 75, '9.1%'],
    ['External Participants', 'Non-VIT Institutions & Universities', 81, 11, 92, '10.4%'],
    ['TOTAL CONFIRMED / AUDITED', 'Official Check-In Ready', 779, 29, 808, '100.0%']
  ];

  summaryData.forEach((rowVals, rIdx) => {
    const r = summarySheet.getRow(6 + rIdx);
    const isTotal = rIdx === summaryData.length - 1;
    rowVals.forEach((val, cIdx) => {
      const c = r.getCell(cIdx + 1);
      c.value = val;
      c.font = { bold: isTotal, size: isTotal ? 11 : 10 };
      c.alignment = { horizontal: cIdx >= 2 ? 'center' : 'left', vertical: 'middle' };
      c.border = standardBorder;
      if (isTotal) {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      }
    });
    r.height = 22;
  });

  // Hostel Breakdown Table
  const blockStartRow = 12;
  summarySheet.getCell(`A${blockStartRow}`).value = 'HOSTEL BLOCKS BREAKDOWN (FINAL CURATED PARTICIPANTS)';
  summarySheet.getCell(`A${blockStartRow}`).font = { bold: true, size: 12, color: { argb: COLORS.HEADER_BG } };

  const blockHeaders = ['Hostel Block', 'Description / Scope', 'Verified Students', 'Target Worksheet Tab'];
  const blockHeaderRow = summarySheet.getRow(blockStartRow + 1);
  blockHeaders.forEach((h, idx) => {
    const c = blockHeaderRow.getCell(idx + 1);
    c.value = h;
    c.font = { bold: true, color: { argb: COLORS.WHITE } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.HOSTEL_HEADER } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = standardBorder;
  });
  blockHeaderRow.height = 26;

  let bCurrentRow = blockStartRow + 2;
  hostelSheetDefs.forEach(def => {
    const list = sheetParticipants[def.key] || [];
    const r = summarySheet.getRow(bCurrentRow);
    let desc = 'Hostel Block';
    if (def.key === 'BLOCK 7') desc = 'Block 7 Combined (7, 7A, 7B)';
    else if (def.key === 'BLOCK 8') desc = 'Block 8 Combined (8, 8A, 8B)';
    else if (def.key === 'GIRLS BLOCK 1') desc = 'Girls Hostel Block 1 (Curated)';
    else if (def.key === 'GIRLS BLOCK 2') desc = 'Girls Hostel Block 2 (Curated)';
    else if (def.key === 'SPECIAL BLOCK') desc = 'Special / Recreational Block';
    else if (def.key === 'HOSTEL - UNSPECIFIED') desc = 'Block Unspecified / Blank';

    [def.sheetName, desc, list.length, def.sheetName].forEach((val, cIdx) => {
      const c = r.getCell(cIdx + 1);
      c.value = val;
      c.alignment = { horizontal: cIdx === 2 ? 'center' : 'left', vertical: 'middle' };
      c.border = standardBorder;
    });
    r.height = 20;
    bCurrentRow++;
  });

  const totalHostellerRow = summarySheet.getRow(bCurrentRow);
  ['TOTAL HOSTELLERS', 'All Blocks Combined', 627, 'All Hostellers'].forEach((val, cIdx) => {
    const c = totalHostellerRow.getCell(cIdx + 1);
    c.value = val;
    c.font = { bold: true };
    c.alignment = { horizontal: cIdx === 2 ? 'center' : 'left', vertical: 'middle' };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    c.border = standardBorder;
  });
  totalHostellerRow.height = 22;

  autoFitColumns(summarySheet);
  summarySheet.getColumn(1).width = 25;
  summarySheet.getColumn(2).width = 40;
  summarySheet.getColumn(3).width = 20;
  summarySheet.getColumn(4).width = 25;

  // 2. ALL HOSTELLERS (MASTER CONSOLIDATED DIRECTORY)
  const masterHostellerCols = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Registration No', key: 'reg_number', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'Hostel Block', key: 'hostel_block', align: 'center' },
    { header: 'Room No', key: 'room_no', align: 'center' },
    { header: 'Raw Block Input', key: 'raw_block', align: 'center' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'College Email', key: 'college_email', align: 'left' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'Status', key: 'status', align: 'center' }
  ];

  renderTableSheet({
    workbook,
    sheetName: 'All Hostellers',
    tabColor: 'FF312E81',
    headerColor: COLORS.HEADER_BG,
    titleText: 'ALL VIT HOSTELLERS (CONSOLIDATED DIRECTORY)',
    columns: masterHostellerCols,
    data: masterList,
    renderRowFn: (p, idx) => [
      idx,
      p.regNumber,
      p.fullName,
      p.role,
      p.assignedSheet || p.hostelBlockOriginal,
      p.roomNo,
      p.rawBlockInput,
      p.teamName,
      p.teamRegId,
      p.collegeEmail,
      p.phone,
      p.status
    ]
  });

  // 3. INDIVIDUAL HOSTEL BLOCK SHEETS (ORDERED BY TEAM)
  const blockCols = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Room No', key: 'room_no', align: 'center' },
    { header: 'Registration No', key: 'reg_number', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'Raw Block Input', key: 'raw_block', align: 'center' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'College Email', key: 'college_email', align: 'left' }
  ];

  hostelSheetDefs.forEach(def => {
    const list = sheetParticipants[def.key] || [];
    renderTableSheet({
      workbook,
      sheetName: def.sheetName,
      tabColor: def.tabColor,
      headerColor: def.tabColor === 'FFDB2777' ? 'FF9D174D' : COLORS.HOSTEL_HEADER,
      titleText: `VIT HOSTELLER DIRECTORY — ${def.sheetName.toUpperCase()}`,
      columns: blockCols,
      data: list,
      renderRowFn: (p, idx) => [
        idx,
        p.roomNo,
        p.regNumber,
        p.fullName,
        p.role,
        p.rawBlockInput,
        p.teamName,
        p.teamRegId,
        p.phone,
        p.collegeEmail
      ]
    });
  });

  // 4. DAY SCHOLARS SHEET
  const dayScholarCols = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Registration No', key: 'reg_number', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'Category / Type', key: 'category_type', align: 'center' },
    { header: 'Local Area / City', key: 'local_area', align: 'left' },
    { header: 'Residential / PG Address', key: 'address', align: 'left' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'College Email', key: 'college_email', align: 'left' },
    { header: 'Status', key: 'status', align: 'center' }
  ];

  renderTableSheet({
    workbook,
    sheetName: 'Day Scholars',
    tabColor: 'FF059669',
    headerColor: COLORS.DAY_HEADER,
    titleText: 'VIT DAY SCHOLARS DIRECTORY (LOCAL & NON-LOCAL PG)',
    columns: dayScholarCols,
    data: dayScholarRows,
    renderRowFn: (p, idx) => [
      idx,
      p.regNumber,
      p.fullName,
      p.role,
      p.categoryType,
      p.localArea,
      p.residenceAddress,
      p.teamName,
      p.teamRegId,
      p.phone,
      p.collegeEmail,
      p.status
    ]
  });

  // 5. EXTERNAL PARTICIPANTS SHEET
  const externalCols = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'College / Institution Name', key: 'college_name', align: 'left' },
    { header: 'Degree / Program', key: 'degree', align: 'center' },
    { header: 'Year of Study', key: 'year_of_study', align: 'center' },
    { header: 'College Reg / Roll No', key: 'reg_number', align: 'center' },
    { header: 'Dinner Pass', key: 'dinner_pass', align: 'center' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'Email Address', key: 'college_email', align: 'left' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'Status', key: 'status', align: 'center' }
  ];

  renderTableSheet({
    workbook,
    sheetName: 'External Participants',
    tabColor: 'FFEA580C',
    headerColor: COLORS.EXT_HEADER,
    titleText: 'EXTERNAL PARTICIPANTS DIRECTORY (NON-VIT INSTITUTIONS)',
    columns: externalCols,
    data: externalRows,
    renderRowFn: (p, idx) => [
      idx,
      p.fullName,
      p.role,
      p.collegeName,
      p.degree,
      p.yearOfStudy,
      p.regNumber,
      p.dinnerPass,
      p.teamName,
      p.teamRegId,
      p.collegeEmail,
      p.phone,
      p.status
    ]
  });

  // 6. PENDING & UNVERIFIED SHEET
  const pendingCols = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'Category', key: 'category', align: 'center' },
    { header: 'Residence Type', key: 'residence_type', align: 'center' },
    { header: 'Hostel / College Info', key: 'hostel_info', align: 'center' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'Email Address', key: 'college_email', align: 'left' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'Payment Status', key: 'status', align: 'center' }
  ];

  renderTableSheet({
    workbook,
    sheetName: 'Pending & Unverified',
    tabColor: 'FFDC2626',
    headerColor: 'FF991B1B',
    titleText: 'UNVERIFIED & PENDING PARTICIPANTS (NOT CLEARED FOR CHECK-IN)',
    columns: pendingCols,
    data: pendingRows,
    renderRowFn: (p, idx) => [
      idx,
      p.fullName,
      p.role,
      p.category,
      p.residenceType,
      p.hostelOrCollege,
      p.teamName,
      p.teamRegId,
      p.collegeEmail,
      p.phone,
      p.status
    ]
  });

  // Save Workbook
  const outputPath = path.resolve('c:/CodeVerse 2.0/CodeVerse_2.0_Final_Participants_List.xlsx');
  await workbook.xlsx.writeFile(outputPath);
  console.log(`✅ Workbook successfully written to: ${outputPath}`);

  // Safe Copy Helper
  function safeCopy(src, dest) {
    try {
      fs.copyFileSync(src, dest);
      console.log(`✅ Copied to: ${dest}`);
      return dest;
    } catch (e) {
      if (e.code === 'EBUSY') {
        const ext = path.extname(dest);
        const base = path.basename(dest, ext);
        const altDest = path.join(path.dirname(dest), `${base}_Updated${ext}`);
        try {
          fs.copyFileSync(src, altDest);
          console.log(`⚠️ Destination was locked by Excel. Copied to: ${altDest}`);
          return altDest;
        } catch (e2) {
          console.error(`Failed to copy to alt destination ${altDest}:`, e2.message);
        }
      } else {
        console.error(`Copy error to ${dest}:`, e.message);
      }
    }
  }

  const downloadsPath = path.join(os.homedir(), 'Downloads', 'CodeVerse_2.0_Final_Participants_List.xlsx');
  safeCopy(outputPath, downloadsPath);

  const desktopDir = path.join(os.homedir(), 'Desktop');
  if (fs.existsSync(desktopDir)) {
    const desktopPath = path.join(desktopDir, 'CodeVerse_2.0_Final_Participants_List.xlsx');
    safeCopy(outputPath, desktopPath);
  }

  const artifactDir = 'C:/Users/Priyansh/.gemini/antigravity/brain/e2ff6acf-52e5-4ce2-95ad-6e5d9cf72d7c';
  const artifactPath = path.join(artifactDir, 'CodeVerse_2.0_Final_Participants_List.xlsx');
  safeCopy(outputPath, artifactPath);

  safeCopy(outputPath, path.resolve('public/CodeVerse_2.0_Final_Participants_List.xlsx'));

  console.log(`\nWorkbook generated with ${workbook.worksheets.length} worksheets:`);
  workbook.worksheets.forEach((ws, i) => {
    console.log(`  ${i + 1}. [${ws.name}] - Rows: ${ws.rowCount}`);
  });
}

generate().catch(err => {
  console.error('Generation failed:', err);
  process.exit(1);
});
