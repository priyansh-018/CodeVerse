const fs = require('fs');
const path = require('path');

const b64 = fs.readFileSync('c:/CodeVerse 2.0/CodeVerse_2.0_Final_Participants_List.xlsx').toString('base64');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Download CodeVerse 2.0 Participants Excel</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0;
      padding: 20px;
    }
    .card {
      background: rgba(30, 41, 59, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      padding: 40px 32px;
      max-width: 520px;
      width: 100%;
      box-shadow: 0 20px 40px rgba(0,0,0,0.4);
      text-align: center;
    }
    .icon {
      font-size: 56px;
      margin-bottom: 12px;
    }
    h1 {
      font-size: 22px;
      font-weight: 700;
      margin: 0 0 8px 0;
      color: #ffffff;
    }
    p {
      color: #94a3b8;
      font-size: 14px;
      line-height: 1.5;
      margin: 0 0 28px 0;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      background: #10b981;
      color: #ffffff;
      font-weight: 700;
      font-size: 16px;
      text-decoration: none;
      padding: 16px 32px;
      border-radius: 10px;
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4);
      transition: all 0.2s ease;
      cursor: pointer;
      border: none;
    }
    .btn:hover {
      background: #059669;
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(16, 185, 129, 0.6);
    }
    .stats {
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      text-align: center;
    }
    .stat-val {
      font-size: 20px;
      font-weight: 700;
      color: #38bdf8;
    }
    .stat-lbl {
      font-size: 12px;
      color: #64748b;
      margin-top: 2px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">📊</div>
    <h1>CodeVerse 2.0 Final Participants List</h1>
    <p>Multi-sheet verified workbook (Hostellers by block, Day Scholars, and Externals)</p>
    
    <a id="dl-btn" class="btn" download="CodeVerse_2.0_Final_Participants_List.xlsx">
      ⬇️ Click to Download (.xlsx)
    </a>

    <div class="stats">
      <div>
        <div class="stat-val">627</div>
        <div class="stat-lbl">Hostellers</div>
      </div>
      <div>
        <div class="stat-val">71</div>
        <div class="stat-lbl">Day Scholars</div>
      </div>
      <div>
        <div class="stat-val">81</div>
        <div class="stat-lbl">Externals</div>
      </div>
    </div>
  </div>

  <script>
    const b64Data = "${b64}";
    const byteCharacters = atob(b64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const btn = document.getElementById('dl-btn');
    btn.href = url;
  </script>
</body>
</html>`;

const outPath = 'C:/Users/Priyansh/.gemini/antigravity/brain/e2ff6acf-52e5-4ce2-95ad-6e5d9cf72d7c/download_participants_excel.html';
fs.writeFileSync(outPath, html);
console.log('Download page successfully created at:', outPath);
