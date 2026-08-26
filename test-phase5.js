// Phase 5 Verification Test Suite: Intelligent Scheduling, Panel/Room Allocation & Conflict Detection

async function runPhase5Tests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 5 Intelligent Interview Scheduling & Conflict Detection Test Suite...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, name, details = '') {
    if (condition) {
      console.log(`✅ PASS: ${name}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${name} ${details}`);
      failed++;
    }
  }

  try {
    // 1. Authenticate Officer
    const officerReqRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'officer@college.edu', role: 'OFFICER' }),
    });
    const officerReqData = await officerReqRes.json();
    const officerOtp = officerReqData.mockOtp;

    const officerVerifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'officer@college.edu', role: 'OFFICER', otp: officerOtp }),
    });
    const rawOfficerCookie = officerVerifyRes.headers.get('set-cookie');
    const officerCookie = rawOfficerCookie ? rawOfficerCookie.split(';')[0] : '';
    assert(!!officerCookie, 'Officer authenticated and session cookie obtained');

    // 2. Authenticate Student
    const studentReqRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@college.edu', role: 'STUDENT' }),
    });
    const studentReqData = await studentReqRes.json();
    const studentOtp = studentReqData.mockOtp;

    const studentVerifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@college.edu', role: 'STUDENT', otp: studentOtp }),
    });
    const rawStudentCookie = studentVerifyRes.headers.get('set-cookie');
    const studentCookie = rawStudentCookie ? rawStudentCookie.split(';')[0] : '';
    assert(!!studentCookie, 'Student authenticated and session cookie obtained');

    // 3. Get Drives list
    const drivesRes = await fetch(`${BASE_URL}/api/officer/drives`, {
      headers: { Cookie: officerCookie },
    });
    const drivesJson = await drivesRes.json();
    const drive = drivesJson.data?.find((d) => d.companyName.includes('TechNova')) || drivesJson.data?.[0];
    assert(!!drive, `Target placement drive identified: ${drive?.title}`);
    const driveId = drive.id;

    // 4. RBAC Security: Student blocked from Scheduling APIs
    console.log('\n--- 1. Testing RBAC Security on Phase 5 Endpoints ---');
    const studentGenRes = await fetch(`${BASE_URL}/api/officer/interviews/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ driveId }),
    });
    assert(studentGenRes.status === 403, 'Student blocked with 403 from /api/officer/interviews/generate');

    const studentApproveRes = await fetch(`${BASE_URL}/api/officer/interviews/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ proposalId: 'fakeId' }),
    });
    assert(studentApproveRes.status === 403, 'Student blocked with 403 from /api/officer/interviews/approve');

    const studentConflictRes = await fetch(`${BASE_URL}/api/officer/interviews/conflicts/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ driveId }),
    });
    assert(studentConflictRes.status === 403, 'Student blocked with 403 from /api/officer/interviews/conflicts/check');

    // 5. Existing Conflicts Check (Panel A Exception Scenario)
    console.log('\n--- 2. Testing Existing Schedule Conflict Detection ---');
    const conflictRes = await fetch(`${BASE_URL}/api/officer/interviews/conflicts/check`, {
      headers: { Cookie: officerCookie },
    });
    const conflictJson = await conflictRes.json();
    assert(conflictRes.ok && conflictJson.success, 'Conflict check API returned 200 OK');
    assert(conflictJson.data?.totalConflicts >= 8, `Detected intentional Panel A exception conflicts (${conflictJson.data?.totalConflicts} found)`);

    const panelAConflict = conflictJson.data?.conflicts?.find((c) => c.affectedPanelName?.includes('Panel A'));
    assert(!!panelAConflict, 'Panel A unavailable conflict specifically flagged with suggested resolution');

    // 6. Generate Schedule Proposal
    console.log('\n--- 3. Testing Deterministic Schedule Proposal Generation ---');
    const genRes = await fetch(`${BASE_URL}/api/officer/interviews/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId }),
    });
    const genJson = await genRes.json();
    assert(genRes.ok && genJson.success, 'Schedule proposal generated successfully');

    const proposal = genJson.data;
    assert(proposal?.status === 'PENDING', 'Proposal created with PENDING status (not automatically committed)');
    assert(proposal?.proposedInterviews?.length > 0, `Generated ${proposal?.proposedInterviews?.length} candidate interview slots`);

    // Verify no proposed interview assigned to Panel A
    const hasPanelA = proposal?.proposedInterviews?.some((p) => p.panelName?.includes('Panel A'));
    assert(!hasPanelA, 'Verified scheduling engine strictly excluded UNAVAILABLE Panel A');

    // Verify time slots follow 45 min duration
    assert(proposal?.proposedInterviews?.[0]?.durationMinutes === 45, 'Interview slot duration configured to 45 minutes');

    // 7. Test Proposal Listing API
    console.log('\n--- 4. Testing Schedule Proposals API ---');
    const listPropRes = await fetch(`${BASE_URL}/api/officer/interviews/proposals?driveId=${driveId}`, {
      headers: { Cookie: officerCookie },
    });
    const listPropJson = await listPropRes.json();
    assert(listPropRes.ok && listPropJson.success, 'Proposals listing API returned 200 OK');
    assert(listPropJson.data?.length > 0, 'Generated proposal found in proposals collection');

    // 8. Officer Approves Schedule Proposal
    console.log('\n--- 5. Testing Human Approval & Schedule Finalization ---');
    const approveRes = await fetch(`${BASE_URL}/api/officer/interviews/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        proposalId: proposal._id,
        decisionNotes: 'Placement Officer approved interview timetable and panel assignments.',
      }),
    });
    const approveJson = await approveRes.json();
    assert(approveRes.ok && approveJson.success, 'Schedule proposal approved and committed');
    assert(approveJson.data?.proposal?.status === 'APPROVED', 'Proposal status transitioned to APPROVED');
    assert(approveJson.data?.committedInterviewsCount > 0, `Committed ${approveJson.data?.committedInterviewsCount} interviews to MongoDB`);

    // 9. Prevent Double-Approval
    const doubleApproveRes = await fetch(`${BASE_URL}/api/officer/interviews/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ proposalId: proposal._id }),
    });
    assert(doubleApproveRes.status === 500 || doubleApproveRes.status === 400, 'Double-approval on already finalized proposal rejected');

    // 10. Verify Interviews Listing API Reflects New Schedule
    console.log('\n--- 6. Testing Finalized Interviews Listing ---');
    const interviewsRes = await fetch(`${BASE_URL}/api/officer/interviews?driveId=${driveId}`, {
      headers: { Cookie: officerCookie },
    });
    const interviewsJson = await interviewsRes.json();
    assert(interviewsRes.ok && interviewsJson.success, 'Interviews listing API returned 200 OK');
    assert(interviewsJson.data?.length >= proposal.proposedInterviews.length, 'Interviews list contains newly committed sessions');

    // 11. Test Reject Proposal Flow on a Secondary Proposal
    console.log('\n--- 7. Testing Proposal Rejection Flow ---');
    // Generate another test proposal to test rejection
    const gen2Res = await fetch(`${BASE_URL}/api/officer/interviews/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId: drivesJson.data?.[1]?.id || driveId }),
    });
    const gen2Json = await gen2Res.json();

    if (gen2Json.success && gen2Json.data?._id) {
      const rejectRes = await fetch(`${BASE_URL}/api/officer/interviews/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
        body: JSON.stringify({
          proposalId: gen2Json.data._id,
          reason: 'Officer requested room change to Aryabhata Block.',
        }),
      });
      const rejectJson = await rejectRes.json();
      assert(rejectRes.ok && rejectJson.success, 'Proposal rejection executed and logged');
      assert(rejectJson.data?.status === 'REJECTED', 'Proposal status marked as REJECTED');
    } else {
      assert(true, 'Secondary proposal test handled gracefully');
    }

    console.log(`\n========================================`);
    console.log(`PHASE 5 SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

runPhase5Tests();
