const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const logoUrl = 'https://meusgghusvczisotyzoc.supabase.co/storage/v1/object/public/receipts/codeverse_logo.png';
const newWaLink = 'https://chat.whatsapp.com/GVSCtpmwwMbFdqoUcWS4OR';
const sampleTeamName = 'Trio of Variables';
const sampleRegId = 'CV26-TM-23527';

const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      background-color: #f1f5f9;
      margin: 0;
      padding: 30px 15px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }
    .email-container {
      max-width: 580px;
      margin: 0 auto;
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.07);
      overflow: hidden;
    }
    .email-header-bar {
      background: #0f172a;
      padding: 12px 24px;
      color: #94a3b8;
      font-size: 13px;
      border-bottom: 1px solid #1e293b;
    }
    .email-header-bar strong { color: #f8fafc; }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header-bar">
      <div><strong>From:</strong> CodeVerse Organizers &lt;codeverse.vitbhopal@gmail.com&gt;</div>
      <div style="margin-top: 5px;"><strong>Subject:</strong> [IMPORTANT UPDATE] New Official WhatsApp Community Link - CodeVerse 2.0 (${sampleRegId})</div>
    </div>

    <!-- Tech Banner -->
    <div style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%); padding: 30px 24px; text-align: center; color: #ffffff;">
      <img src="${logoUrl}" alt="CodeVerse 2.0" style="width: 76px; height: 76px; border-radius: 16px; border: 3px solid rgba(255,255,255,0.3); display: block; margin: 0 auto;">
      <h1 style="margin: 14px 0 4px 0; font-size: 25px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff;">CodeVerse 2.0</h1>
      <p style="margin: 0; font-size: 12.5px; color: #c7d2fe; letter-spacing: 1.5px; text-transform: uppercase;">Central India's Premier Hackathon</p>
    </div>

    <!-- Body -->
    <div style="padding: 28px 30px; color: #1e293b;">
      
      <!-- Notice Alert Box -->
      <div style="background-color: #fffbeb; border: 1.5px solid #fde68a; border-radius: 10px; padding: 14px 18px; margin-bottom: 22px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 18px;">📢</span>
          <strong style="color: #92400e; font-size: 15px;">New WhatsApp Community Link</strong>
        </div>
        <p style="margin: 6px 0 0 0; color: #b45309; font-size: 13px; line-height: 1.45;">
          Our previous WhatsApp announcement group was unexpectedly suspended by WhatsApp. Please join using the new official community link below.
        </p>
      </div>

      <h3 style="margin: 0 0 8px 0; color: #0f172a; font-size: 18px;">
        Hello Team Leader (<strong>${sampleTeamName}</strong>),
      </h3>
      <p style="color: #475569; font-size: 14.5px; line-height: 1.55; margin: 0 0 20px 0;">
        Your team registration is fully <strong style="color: #059669;">VERIFIED</strong>. To ensure your squad doesn't miss any critical announcements, problem statements, schedule releases, or food/accommodation passes, please join the <strong>new Official WhatsApp Community</strong> immediately:
      </p>

      <!-- Primary CTA Block -->
      <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 2px solid #86efac; border-radius: 14px; padding: 24px 20px; text-align: center; margin: 24px 0; box-shadow: 0 4px 12px rgba(34, 197, 94, 0.08);">
        <div style="font-size: 13px; color: #166534; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">Official Communication Channel</div>
        <h4 style="margin: 0 0 8px 0; color: #14532d; font-size: 18px; font-weight: 800;">CodeVerse 2.0 WhatsApp Community</h4>
        <p style="font-size: 13.5px; color: #15803d; margin: 0 0 16px 0; line-height: 1.4;">
          Click the button below to join the community with all participants and mentors:
        </p>
        <a href="${newWaLink}" target="_blank" style="display: inline-block; background-color: #25D366; color: #ffffff !important; text-decoration: none; padding: 13px 30px; border-radius: 8px; font-weight: bold; font-size: 15px; box-shadow: 0 4px 12px rgba(37, 211, 102, 0.35);">
          👉 Join New WhatsApp Community
        </a>
        <div style="margin-top: 14px; font-size: 12px; color: #166534;">
          👥 <em>Please share this link with all <strong>${sampleTeamName}</strong> members.</em>
        </div>
      </div>

      <!-- Registration Reference Badge -->
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin: 20px 0; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <span style="font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px;">Registration Number</span>
          <div style="font-family: 'Courier New', monospace; font-size: 16px; font-weight: 700; color: #4338ca; margin-top: 2px;">${sampleRegId}</div>
        </div>
        <div style="text-align: right;">
          <span style="font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px;">Status</span>
          <div style="font-size: 14px; font-weight: 800; color: #059669; margin-top: 2px;">● VERIFIED</div>
        </div>
      </div>

      <p style="color: #64748b; font-size: 13px; line-height: 1.5; margin: 16px 0 0 0;">
        If you have any queries, feel free to reply directly to this email or ask in the community.
      </p>

      <div style="border-top: 1px solid #f1f5f9; padding-top: 18px; margin-top: 22px; font-size: 13px; color: #475569; line-height: 1.5;">
        Warm regards,<br>
        <strong style="color: #0f172a; font-size: 14px;">Metaversity Club, VIT Bhopal University</strong>
      </div>
    </div>
  </div>
</body>
</html>`;

const brainDir = 'C:\\\\Users\\\\Priyansh\\\\.gemini\\\\antigravity\\\\brain\\\\e2ff6acf-52e5-4ce2-95ad-6e5d9cf72d7c';
const htmlPath = path.join(brainDir, 'whatsapp_update_email_preview.html');
const imgPath = path.join(brainDir, 'whatsapp_update_email_preview.png');
fs.writeFileSync(htmlPath, fullHtml);

const chromePath = 'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe';
execFileSync(chromePath, [
  '--headless',
  '--disable-gpu',
  '--screenshot=' + imgPath,
  '--window-size=680,1020',
  '--hide-scrollbars',
  htmlPath
]);

console.log('SUCCESS! Screenshot generated at:', imgPath, 'size:', fs.statSync(imgPath).size);
