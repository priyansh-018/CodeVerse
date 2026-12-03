const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const mailer = require('../mailer.js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY);

const suspiciousRegIds = new Set([
  'CV26-TM-22082', // The watchers (Pasted UUID)
  'CV26-TM-28293', // Cyber Titans (11 digits)
  'CV26-TM-55639', // 404 ERROR (NEF hash string)
  'CV26-TM-76094', // Matrix (NEF hash string)
  'CV26-TM-58391'  // PattaGobi (NEF hash string)
]);

async function main() {
  console.log('=== STARTING BULK VERIFICATION & EMAIL DISPATCH ===');
  const startTime = Date.now();

  // 1. Fetch pending teams
  const [{ data: vTeams }, { data: nvTeams }, { data: payments }] = await Promise.all([
    supabase.from('vit_teams').select('*').eq('status', 'PENDING_VERIFICATION'),
    supabase.from('non_vit_teams').select('*').eq('status', 'PENDING_VERIFICATION'),
    supabase.from('payments').select('*')
  ]);

  const allPending = [...(vTeams || []), ...(nvTeams || [])];
  console.log(`Total pending teams in DB: ${allPending.length}`);

  const eligibleTeams = allPending.filter(t => !suspiciousRegIds.has(t.registration_id));
  console.log(`Eligible teams to verify: ${eligibleTeams.length}`);
  console.log(`Excluded suspicious teams: ${allPending.length - eligibleTeams.length}`);

  const eligibleRegIds = eligibleTeams.map(t => t.registration_id);
  const eligibleTeamIds = eligibleTeams.map(t => t.id);

  // 2. Perform Database Updates
  console.log('\n--- STEP 1: Updating Database Records in Supabase ---');
  const now = new Date().toISOString();

  // 2a. Update payments
  const { error: payErr } = await supabase
    .from('payments')
    .update({
      status: 'VERIFIED',
      verified_at: now,
      verified_by: 'Automated UTR Audit'
    })
    .in('registration_id', eligibleRegIds);

  if (payErr) {
    console.error('Error updating payments table:', payErr);
  } else {
    console.log('✓ Payments table updated to VERIFIED');
  }

  // 2b. Update vit_teams
  const eligibleVitIds = eligibleTeams.filter(t => !t.leader_college_name).map(t => t.id);
  if (eligibleVitIds.length > 0) {
    const { error: vitErr } = await supabase
      .from('vit_teams')
      .update({
        status: 'VERIFIED',
        payment_status: 'VERIFIED',
        updated_at: now
      })
      .in('id', eligibleVitIds);

    if (vitErr) console.error('Error updating vit_teams:', vitErr);
    else console.log(`✓ vit_teams updated (${eligibleVitIds.length} teams)`);
  }

  // 2c. Update non_vit_teams
  const eligibleNvIds = eligibleTeams.filter(t => t.leader_college_name).map(t => t.id);
  if (eligibleNvIds.length > 0) {
    const { error: nvErr } = await supabase
      .from('non_vit_teams')
      .update({
        status: 'VERIFIED',
        payment_status: 'VERIFIED',
        updated_at: now
      })
      .in('id', eligibleNvIds);

    if (nvErr) console.error('Error updating non_vit_teams:', nvErr);
    else console.log(`✓ non_vit_teams updated (${eligibleNvIds.length} teams)`);
  }

  // 2d. Update all_participants
  const { error: partErr } = await supabase
    .from('all_participants')
    .update({
      payment_status: 'VERIFIED'
    })
    .in('registration_id', eligibleRegIds);

  if (partErr) console.error('Error updating all_participants:', partErr);
  else console.log('✓ all_participants payment_status updated to VERIFIED');

  // 3. Email Dispatch
  console.log('\n--- STEP 2: Dispatching Acceptance Emails to Team Leaders ---');
  const results = {
    sent: 0,
    failed: 0,
    failures: []
  };

  const logFilePath = path.join(__dirname, 'email_dispatch_log.json');

  for (let i = 0; i < eligibleTeams.length; i++) {
    const team = eligibleTeams[i];
    const leaderEmail = (team.leader_email || '').trim().toLowerCase();
    const teamName = team.team_name;
    const regId = team.registration_id;

    if (!leaderEmail || !leaderEmail.includes('@')) {
      console.warn(`[${i + 1}/${eligibleTeams.length}] ⚠️ Missing valid email for ${regId} (${teamName}): ${leaderEmail}`);
      results.failed++;
      results.failures.push({ regId, teamName, email: leaderEmail, reason: 'Invalid or missing email' });
      continue;
    }

    try {
      const emailResult = await mailer.sendStatusEmail(
        leaderEmail,
        teamName,
        'Verified',
        '',
        regId
      );

      const isSuccess = Boolean(emailResult && (emailResult === true || emailResult.success));
      if (isSuccess) {
        results.sent++;
        console.log(`[${i + 1}/${eligibleTeams.length}] ✓ Sent to ${leaderEmail} (${regId} - ${teamName})`);
      } else {
        results.failed++;
        const errMsg = emailResult?.error || 'Unknown sending failure';
        results.failures.push({ regId, teamName, email: leaderEmail, reason: errMsg });
        console.error(`[${i + 1}/${eligibleTeams.length}] ✗ Failed to send to ${leaderEmail}: ${errMsg}`);
      }
    } catch (err) {
      results.failed++;
      results.failures.push({ regId, teamName, email: leaderEmail, reason: err.message });
      console.error(`[${i + 1}/${eligibleTeams.length}] ✗ Exception sending to ${leaderEmail}: ${err.message}`);
    }

    // Delay 350ms between sends to maintain smooth throughput without triggering rate-limits
    await new Promise(r => setTimeout(r, 350));
  }

  const durationSec = Math.round((Date.now() - startTime) / 1000);
  console.log('\n=== BULK VERIFICATION & EMAIL RUN SUMMARY ===');
  console.log(`Total Teams Verified in Database: ${eligibleTeams.length}`);
  console.log(`Emails Sent Successfully: ${results.sent}`);
  console.log(`Emails Failed: ${results.failed}`);
  console.log(`Duration: ${durationSec} seconds`);

  fs.writeFileSync(logFilePath, JSON.stringify({
    timestamp: now,
    durationSec,
    totalVerified: eligibleTeams.length,
    sentCount: results.sent,
    failedCount: results.failed,
    failures: results.failures
  }, null, 2));

  console.log(`Detailed log written to: ${logFilePath}`);
}

main().catch(err => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
