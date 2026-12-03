const ExcelJS = require('exceljs');

async function verifyWorkbook() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile('c:/CodeVerse 2.0/CodeVerse_2.0_Final_Participants_List.xlsx');

  console.log('Worksheets verified:');
  wb.worksheets.forEach(ws => {
    console.log('- ' + ws.name + ': ' + (ws.rowCount - 2) + ' data rows');
  });

  const b8 = wb.getWorksheet('Block 8');
  console.log('\n--- Block 8 Sample Rows (Checking Team Grouping) ---');
  for (let i = 3; i <= 14; i++) {
    const row = b8.getRow(i);
    console.log('Row ' + (i-2) + ': S.No=' + row.getCell(1).value + ', Name=' + row.getCell(4).value + ', Role=' + row.getCell(5).value + ', Team=' + row.getCell(7).value + ' [' + row.getCell(8).value + ']');
  }

  const g1 = wb.getWorksheet('Girls Block 1');
  console.log('\n--- Girls Block 1 Sample Rows (Checking Team Grouping) ---');
  for (let i = 3; i <= 14; i++) {
    const row = g1.getRow(i);
    console.log('Row ' + (i-2) + ': S.No=' + row.getCell(1).value + ', Name=' + row.getCell(4).value + ', Role=' + row.getCell(5).value + ', Team=' + row.getCell(7).value + ' [' + row.getCell(8).value + ']');
  }
}

verifyWorkbook();
