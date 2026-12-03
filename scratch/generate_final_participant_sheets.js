/**
 * CodeVerse 2.0 - Final Participants Multi-Sheet Excel Generator (Updated)
 * 
 * Rules:
 * - Neutral Block 1, Block 2, Block 3, Block 4, Block 5, Block 6 (no assumption of 'Boys')
 * - Block 7 is FULLY COMBINED (combines 7, 7A, 7B, etc.)
 * - Block 8 is FULLY COMBINED (combines 8, 8A, 8B, etc.)
 * - Explicit Girls Hostel: Girls Block 1, Girls Block 2
 * - Special Block (Special & Recreational)
 * - All Hostellers (Consolidated Master sheet)
 * - Day Scholars
 * - External Participants
 * - Pending & Unverified
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');
const os = require('os');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function getUpdatedBlock(raw) {
  if (!raw || !raw.trim()) return 'Hostel - Unspecified';
  const str = raw.trim().toUpperCase();

  // Explicit Girls blocks
  if (str.includes('GIRL') || str.startsWith('GH') || str.includes('GH-') || str.includes('GH ')) {
    if (str.includes('2')) return 'Girls Block 2';
    if (str.includes('1')) return 'Girls Block 1';
    return 'Girls Block';
  }

  // Special / Recreational
  if (str.includes('SPEC') || str.includes('SPL') || str.includes('REC')) {
    return 'Special Block';
  }

  // Block 8 COMBINED (all 8, 8A, 8B, BH-8A, etc.)
  if (str.match(/\b8\b/) || str.includes('8A') || str.includes('8-A') || str.includes('8 A') || 
      str.includes('8B') || str.includes('8-B') || str.includes('8 B') || str.includes('BLOCK 8') || 
      str.includes('BLOCK-8') || str.includes('BLOCK8')) {
    return 'Block 8';
  }

  // Block 7 COMBINED (all 7, 7A, 7B, BH-7B, etc.)
  if (str.match(/\b7\b/) || str.includes('7A') || str.includes('7-A') || str.includes('7 A') || 
      str.includes('7B') || str.includes('7-B') || str.includes('7 B') || str.includes('BLOCK 7') || 
      str.includes('BLOCK-7') || str.includes('BLOCK7') || str.includes('HOSTEL7')) {
    return 'Block 7';
  }

  // Block 1 (Neutral)
  if (str.match(/\b1\b/) || str.includes('BLOCK 1') || str.includes('BLOCK-1') || str.includes('BLOCK1')) {
    return 'Block 1';
  }

  // Block 2 (Neutral)
  if (str.match(/\b2\b/) || str.includes('BLOCK 2') || str.includes('BLOCK-2') || str.includes('BLOCK2')) {
    return 'Block 2';
  }

  // Block 3
  if (str.match(/\b3\b/) || str.includes('BLOCK 3') || str.includes('BLOCK-3') || str.includes('BLOCK3') || str.includes('BLLOCK-3') || str.includes('BLACK 3')) {
    return 'Block 3';
  }

  // Block 4
  if (str.match(/\b4\b/) || str.includes('BLOCK 4') || str.includes('BLOCK-4') || str.includes('BLOCK4')) {
    return 'Block 4';
  }

  // Block 5
  if (str.match(/\b5\b/) || str.includes('BLOCK 5') || str.includes('BLOCK-5') || str.includes('BLOCK5')) {
    return 'Block 5';
  }

  // Block 6
  if (str.match(/\b6\b/) || str.includes('BLOCK 6') || str.includes('BLOCK-6') || str.includes('BLOCK6')) {
    return 'Block 6';
  }

  return 'Hostel - Unspecified';
}

const COLORS = {
  TITLE_BG: 'FF0F172A',       // Deep Dark Slate
  HEADER_BG: 'FF1E1B4B',      // Midnight Indigo
  SUBHEADER_BG: 'FF312E81',   // Indigo Accent
  HOSTEL_HEADER: 'FF1E293B',  // Slate Blue
  DAY_HEADER: 'FF065F46',     // Deep Emerald
  EXT_HEADER: 'FF9A3412',     // Burnt Orange / Terracotta
  SUMMARY_HEADER: 'FF1E3A8A', // Deep Blue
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

function autoFitColumns(worksheet, minWidth = 12) {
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

async function main() {
  console.log('Fetching all participant & team records from Supabase...');
  const { data: participants, error: pErr } = await supabase
    .from('all_participants')
    .select('*')
    .order('registration_id', { ascending: true })
    .order('is_leader', { ascending: false });

  if (pErr) {
    console.error('Error fetching participants:', pErr);
    process.exit(1);
  }

  // Categorize participants
  const verifiedList = participants.filter(p => p.payment_status === 'VERIFIED');
  const unverifiedList = participants.filter(p => p.payment_status !== 'VERIFIED');

  const verifiedHostellers = verifiedList.filter(p => p.category === 'VIT' && p.residence_type === 'HOSTELLER');
  const verifiedDayScholars = verifiedList.filter(p => p.category === 'VIT' && p.residence_type === 'DAY_SCHOLAR');
  const verifiedExternals = verifiedList.filter(p => p.category === 'NON_VIT');

  // Group hostellers by updated normalized block
  const blockGroups = {};
  verifiedHostellers.forEach(p => {
    const blockName = getUpdatedBlock(p.hostel_block);
    p._normalizedBlock = blockName;
    if (!blockGroups[blockName]) blockGroups[blockName] = [];
    blockGroups[blockName].push(p);
  });

  // Ordered list of block sheets
  const orderedBlockNames = [
    'Block 1',
    'Block 2',
    'Block 3',
    'Block 4',
    'Block 5',
    'Block 6',
    'Block 7',
    'Block 8',
    'Girls Block 1',
    'Girls Block 2',
    'Special Block',
    'Hostel - Unspecified'
  ];

  console.log('Block counts:');
  orderedBlockNames.forEach(b => {
    console.log(`  ${b}: ${(blockGroups[b] || []).length} students`);
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CodeVerse 2.0 Organizing Committee';
  workbook.lastModifiedBy = 'CodeVerse 2.0 Admin System';
  workbook.created = new Date();
  workbook.modified = new Date();

  // =========================================================================
  // 1. EXECUTIVE SUMMARY SHEET
  // =========================================================================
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
  subCell.value = `Generated on ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST | VIT Bhopal University`;
  subCell.font = { name: 'Calibri', size: 11, italic: true, color: { argb: 'FFCBD5E1' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.HEADER_BG } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  summarySheet.getRow(2).height = 24;

  // Key Metrics Table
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

  const totalParts = participants.length;
  const pendingHostellers = unverifiedList.filter(p => p.category === 'VIT' && p.residence_type === 'HOSTELLER').length;
  const pendingDayScholars = unverifiedList.filter(p => p.category === 'VIT' && p.residence_type === 'DAY_SCHOLAR').length;
  const pendingExternals = unverifiedList.filter(p => p.category === 'NON_VIT').length;

  const summaryData = [
    ['VIT Hostellers', 'Campus Residents (Combined Blocks & Girls Hostel)', verifiedHostellers.length, pendingHostellers, verifiedHostellers.length + pendingHostellers, `${((verifiedHostellers.length / verifiedList.length) * 100).toFixed(1)}%`],
    ['VIT Day Scholars', 'Local Residents & External PG', verifiedDayScholars.length, pendingDayScholars, verifiedDayScholars.length + pendingDayScholars, `${((verifiedDayScholars.length / verifiedList.length) * 100).toFixed(1)}%`],
    ['External Participants', 'Non-VIT Institutions & Universities', verifiedExternals.length, pendingExternals, verifiedExternals.length + pendingExternals, `${((verifiedExternals.length / verifiedList.length) * 100).toFixed(1)}%`],
    ['TOTAL CONFIRMED / AUDITED', 'Official Check-In Ready', verifiedList.length, unverifiedList.length, totalParts, '100.0%']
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

  // Hostel Blocks Distribution Table
  const blockStartRow = 12;
  summarySheet.getCell(`A${blockStartRow}`).value = 'HOSTEL BLOCKS BREAKDOWN (VERIFIED PARTICIPANTS)';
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
  orderedBlockNames.forEach(bName => {
    const list = blockGroups[bName] || [];
    if (list.length === 0) return;
    const r = summarySheet.getRow(bCurrentRow);
    let desc = 'Hostel Block';
    if (bName === 'Block 7') desc = 'Block 7 Combined (7, 7A, 7B)';
    else if (bName === 'Block 8') desc = 'Block 8 Combined (8, 8A, 8B)';
    else if (bName === 'Girls Block 1') desc = 'Girls Hostel Block 1';
    else if (bName === 'Girls Block 2') desc = 'Girls Hostel Block 2';
    else if (bName === 'Special Block') desc = 'Special / Recreational Block';
    else if (bName === 'Hostel - Unspecified') desc = 'Block Unspecified / Blank';

    [bName, desc, list.length, bName].forEach((val, cIdx) => {
      const c = r.getCell(cIdx + 1);
      c.value = val;
      c.alignment = { horizontal: cIdx === 2 ? 'center' : 'left', vertical: 'middle' };
      c.border = standardBorder;
    });
    r.height = 20;
    bCurrentRow++;
  });

  const totalHostellerRow = summarySheet.getRow(bCurrentRow);
  ['TOTAL HOSTELLERS', 'All Blocks Combined', verifiedHostellers.length, 'All Hostellers'].forEach((val, cIdx) => {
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

  // =========================================================================
  // HELPER: BUILD PARTICIPANT TABLE
  // =========================================================================
  function renderParticipantSheet({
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

        if (colDef.key === 'role' && (val === 'Leader' || item.is_leader)) {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.LEADER_FG } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.LEADER_BG } };
        }

        if (colDef.key === 'payment_status') {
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

        if (colDef.key === 'wants_food' && (val === 'YES' || val === true)) {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.FOOD_YES_FG } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.FOOD_YES_BG } };
        }
      });
      r.height = 20;
    });

    autoFitColumns(ws, 10);
    return ws;
  }

  // =========================================================================
  // 2. ALL HOSTELLERS (MASTER CONSOLIDATED SHEET)
  // =========================================================================
  const hostellerColumns = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Registration No', key: 'reg_number', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'Hostel Block', key: 'hostel_block_std', align: 'center' },
    { header: 'Room No', key: 'room_no', align: 'center' },
    { header: 'Raw Block Input', key: 'hostel_block_raw', align: 'center' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'College Email', key: 'college_email', align: 'left' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'Status', key: 'payment_status', align: 'center' }
  ];

  renderParticipantSheet({
    sheetName: 'All Hostellers',
    tabColor: 'FF312E81',
    headerColor: COLORS.HEADER_BG,
    titleText: 'ALL VIT HOSTELLERS (CONSOLIDATED DIRECTORY)',
    columns: hostellerColumns,
    data: verifiedHostellers,
    renderRowFn: (p, idx) => [
      idx,
      p.reg_number || '—',
      p.full_name || '—',
      p.is_leader ? 'Leader' : 'Member',
      p._normalizedBlock || getUpdatedBlock(p.hostel_block),
      p.room_no || '—',
      p.hostel_block || '—',
      p.team_name || '—',
      p.registration_id || '—',
      p.college_email || '—',
      p.phone || '—',
      p.payment_status || '—'
    ]
  });

  // =========================================================================
  // 3. INDIVIDUAL HOSTEL BLOCK SHEETS
  // =========================================================================
  const blockSpecificColumns = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Room No', key: 'room_no', align: 'center' },
    { header: 'Registration No', key: 'reg_number', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'Raw Block Input', key: 'hostel_block_raw', align: 'center' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'College Email', key: 'college_email', align: 'left' }
  ];

  orderedBlockNames.forEach(blockName => {
    const blockStudents = blockGroups[blockName] || [];
    if (blockStudents.length === 0) return;

    // Sort by Room Number if available, otherwise by Registration Number
    blockStudents.sort((a, b) => {
      const roomA = (a.room_no || '').toString().toLowerCase();
      const roomB = (b.room_no || '').toString().toLowerCase();
      if (roomA && roomB) return roomA.localeCompare(roomB, undefined, { numeric: true });
      return (a.reg_number || '').localeCompare(b.reg_number || '');
    });

    const isGirls = blockName.includes('Girls');
    const tabColor = isGirls ? 'FFDB2777' : 'FF1D4ED8';
    const headerColor = isGirls ? 'FF9D174D' : COLORS.HOSTEL_HEADER;

    renderParticipantSheet({
      sheetName: blockName,
      tabColor: tabColor,
      headerColor: headerColor,
      titleText: `VIT HOSTELLER DIRECTORY — ${blockName.toUpperCase()}`,
      columns: blockSpecificColumns,
      data: blockStudents,
      renderRowFn: (p, idx) => [
        idx,
        p.room_no || '—',
        p.reg_number || '—',
        p.full_name || '—',
        p.is_leader ? 'Leader' : 'Member',
        p.hostel_block || '—',
        p.team_name || '—',
        p.registration_id || '—',
        p.phone || '—',
        p.college_email || '—'
      ]
    });
  });

  // =========================================================================
  // 4. DAY SCHOLARS SHEET
  // =========================================================================
  const dayScholarColumns = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Registration No', key: 'reg_number', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'Category / Type', key: 'sub_type', align: 'center' },
    { header: 'Local Area / City', key: 'day_scholar_location', align: 'left' },
    { header: 'Residential / PG Address', key: 'residence_address', align: 'left' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'College Email', key: 'college_email', align: 'left' },
    { header: 'Status', key: 'payment_status', align: 'center' }
  ];

  renderParticipantSheet({
    sheetName: 'Day Scholars',
    tabColor: 'FF059669',
    headerColor: COLORS.DAY_HEADER,
    titleText: 'VIT DAY SCHOLARS DIRECTORY (LOCAL & NON-LOCAL PG)',
    columns: dayScholarColumns,
    data: verifiedDayScholars,
    renderRowFn: (p, idx) => {
      const isNonLocal = (p.day_scholar_location && p.day_scholar_location.toLowerCase().includes('pg')) ||
                         (p.residence_address && p.residence_address.toLowerCase().includes('pg'));
      return [
        idx,
        p.reg_number || '—',
        p.full_name || '—',
        p.is_leader ? 'Leader' : 'Member',
        isNonLocal ? 'Non-Local (PG Resident)' : 'Local Resident',
        p.day_scholar_location || 'Local Area',
        p.residence_address || '—',
        p.team_name || '—',
        p.registration_id || '—',
        p.phone || '—',
        p.college_email || '—',
        p.payment_status || '—'
      ];
    }
  });

  // =========================================================================
  // 5. EXTERNAL PARTICIPANTS SHEET (NON-VIT)
  // =========================================================================
  const externalColumns = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'College / Institution Name', key: 'college_name', align: 'left' },
    { header: 'Degree / Program', key: 'degree', align: 'center' },
    { header: 'Year of Study', key: 'year_of_study', align: 'center' },
    { header: 'College Reg / Roll No', key: 'reg_number', align: 'center' },
    { header: 'Dinner Pass', key: 'wants_food', align: 'center' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'Email Address', key: 'college_email', align: 'left' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'Status', key: 'payment_status', align: 'center' }
  ];

  renderParticipantSheet({
    sheetName: 'External Participants',
    tabColor: 'FFEA580C',
    headerColor: COLORS.EXT_HEADER,
    titleText: 'EXTERNAL PARTICIPANTS DIRECTORY (NON-VIT INSTITUTIONS)',
    columns: externalColumns,
    data: verifiedExternals,
    renderRowFn: (p, idx) => [
      idx,
      p.full_name || '—',
      p.is_leader ? 'Leader' : 'Member',
      p.college_name || '—',
      p.degree || 'B.Tech',
      p.year_of_study ? `Year ${p.year_of_study}` : '—',
      p.reg_number || '—',
      p.wants_food ? 'YES' : 'NO',
      p.team_name || '—',
      p.registration_id || '—',
      p.college_email || '—',
      p.phone || '—',
      p.payment_status || '—'
    ]
  });

  // =========================================================================
  // 6. UNVERIFIED / PENDING SHEET
  // =========================================================================
  const unverifiedColumns = [
    { header: 'S.No', key: 'sno', align: 'center' },
    { header: 'Full Name', key: 'full_name', align: 'left' },
    { header: 'Role', key: 'role', align: 'center' },
    { header: 'Category', key: 'category', align: 'center' },
    { header: 'Residence Type', key: 'residence_type', align: 'center' },
    { header: 'Hostel / College Info', key: 'hostel_block', align: 'center' },
    { header: 'Team Name', key: 'team_name', align: 'left' },
    { header: 'Team Reg ID', key: 'registration_id', align: 'center' },
    { header: 'Email Address', key: 'college_email', align: 'left' },
    { header: 'Phone Number', key: 'phone', align: 'center' },
    { header: 'Payment Status', key: 'payment_status', align: 'center' }
  ];

  renderParticipantSheet({
    sheetName: 'Pending & Unverified',
    tabColor: 'FFDC2626',
    headerColor: 'FF991B1B',
    titleText: 'UNVERIFIED & PENDING PARTICIPANTS (NOT CLEARED FOR CHECK-IN)',
    columns: unverifiedColumns,
    data: unverifiedList,
    renderRowFn: (p, idx) => [
      idx,
      p.full_name || '—',
      p.is_leader ? 'Leader' : 'Member',
      p.category || '—',
      p.residence_type || '—',
      p.category === 'VIT' ? (p.hostel_block ? `${p.hostel_block} (Rm: ${p.room_no || '—'})` : 'Day Scholar / Blank') : (p.college_name || '—'),
      p.team_name || '—',
      p.registration_id || '—',
      p.college_email || '—',
      p.phone || '—',
      p.payment_status || '—'
    ]
  });

  // Save Workbook to workspace
  const outputPath = path.resolve('c:/CodeVerse 2.0/CodeVerse_2.0_Final_Participants_List.xlsx');
  await workbook.xlsx.writeFile(outputPath);
  console.log(`✅ Workbook written to: ${outputPath}`);

  // Safe copy helper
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
          console.log(`⚠️ Destination was locked by Excel. Copied to updated name: ${altDest}`);
          return altDest;
        } catch (e2) {
          console.error(`Failed to copy to alt destination ${altDest}:`, e2.message);
        }
      } else {
        console.error(`Copy error to ${dest}:`, e.message);
      }
    }
  }

  // Copy to Downloads & Desktop & Artifacts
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

  // Also update public/
  safeCopy(outputPath, path.resolve('public/CodeVerse_2.0_Final_Participants_List.xlsx'));

  // Print all generated sheets
  console.log(`\nGenerated Worksheets (${workbook.worksheets.length} total):`);
  workbook.worksheets.forEach((ws, i) => {
    console.log(`  ${i + 1}. [${ws.name}] - Rows: ${ws.rowCount}`);
  });
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
