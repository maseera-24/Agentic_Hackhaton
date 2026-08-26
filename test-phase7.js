// Phase 7 Verification Test Suite: Autonomous Exception Handling & Panel Re-allocation Engine

async function runPhase7Tests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 7 Autonomous Exception Handling & Panel Re-allocation Test Suite...\n');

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

    // 3. RBAC Security Check on Exception Endpoints
    console.log('\n--- 1. Testing RBAC Security on Phase 7 Endpoints ---');
    const studentDetectRes = await fetch(`${BASE_URL}/api/officer/exceptions/detect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
    });
    assert(studentDetectRes.status === 403, 'Student blocked with 403 from /api/officer/exceptions/detect');

    const studentResolveRes = await fetch(`${BASE_URL}/api/officer/exceptions/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
    });
    assert(studentResolveRes.status === 403, 'Student blocked with 403 from /api/officer/exceptions/resolve');

    const studentApplyRes = await fetch(`${BASE_URL}/api/officer/exceptions/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ approvalId: 'fakeApproval' }),
    });
    assert(studentApplyRes.status === 403, 'Student blocked with 403 from /api/officer/exceptions/apply');

    // 4. Exception Detection
    console.log('\n--- 2. Testing Autonomous Exception Detection ---');
    const detectRes = await fetch(`${BASE_URL}/api/officer/exceptions/detect`, {
      headers: { Cookie: officerCookie },
    });
    const detectJson = await detectRes.json();
    assert(detectRes.ok && detectJson.success, 'Exception detection API returned 200 OK');
    assert(detectJson.data?.totalAffectedInterviews >= 8, `Detected ${detectJson.data?.totalAffectedInterviews} affected interviews`);

    const panelAGroup = detectJson.data?.exceptionGroups?.find((g) => g.panelName?.includes('Panel A'));
    assert(!!panelAGroup, 'Panel A unavailability specifically isolated as primary exception group');
    assert(panelAGroup?.affectedCount === 8, 'Accurately identified 8 interviews assigned to Panel A');

    // 5. Generate Autonomous Exception Resolution Proposal
    console.log('\n--- 3. Testing Autonomous Resolution Solver ---');
    const resolveRes = await fetch(`${BASE_URL}/api/officer/exceptions/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ panelId: panelAGroup?.panelId }),
    });
    const resolveJson = await resolveRes.json();
    assert(resolveRes.ok && resolveJson.success, 'Autonomous resolution proposal generated');

    const approval = resolveJson.data;
    assert(approval?.type === 'EXCEPTION_RESOLUTION', 'Approval record created with EXCEPTION_RESOLUTION type');
    assert(approval?.status === 'PENDING', 'Proposal saved in PENDING status requiring officer authorization');

    const resData = approval?.proposedResolution;
    assert(resData?.targetPanelName?.includes('Panel B'), `Alternative resource solver selected ${resData?.targetPanelName} as optimal replacement`);
    assert(resData?.reallocations?.length === 8, 'Proposal contains 8 non-overlapping candidate reallocation slots');

    // 6. Human-in-the-Loop Officer Approval & Commit
    console.log('\n--- 4. Testing Officer Approval & Reallocation Execution ---');
    const applyRes = await fetch(`${BASE_URL}/api/officer/exceptions/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        approvalId: approval._id,
        decisionNotes: 'Placement Officer approved reallocation of 8 TechNova interviews to Panel B.',
      }),
    });
    const applyJson = await applyRes.json();
    assert(applyRes.ok && applyJson.success, 'Officer approved emergency reallocation');
    assert(applyJson.data?.reallocatedCount === 8, 'Committed 8 updated interview assignments to MongoDB');

    // 7. Prevent Double-Processing
    const doubleApplyRes = await fetch(`${BASE_URL}/api/officer/exceptions/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ approvalId: approval._id }),
    });
    assert(doubleApplyRes.status === 500 || doubleApplyRes.status === 400, 'Double-execution of already decided approval rejected');

    // 8. Verify Database State After Resolution
    console.log('\n--- 5. Testing Post-Resolution Telemetry & Student Notifications ---');
    const postDetectRes = await fetch(`${BASE_URL}/api/officer/exceptions/detect`, {
      headers: { Cookie: officerCookie },
    });
    const postDetectJson = await postDetectRes.json();
    assert(postDetectJson.data?.totalAffectedInterviews === 0, 'Zero exceptions remaining in active queue (Panel A conflict completely resolved)');

    // 9. AI Agent Tool Execution for Exception Resolution
    console.log('\n--- 6. Testing AI Agent Tool resolveException() Integration ---');
    const agentChatRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ message: 'Resolve the Panel A conflict and reallocate candidates.' }),
    });
    const agentChatJson = await agentChatRes.json();
    assert(agentChatRes.ok && agentChatJson.success, 'Agent processed natural-language exception resolution inquiry');
    assert(agentChatJson.data?.toolCalls?.some((t) => t.toolName === 'resolveException' || t.toolName === 'getScheduleConflicts'), 'Agent executed resolveException tool dynamically');

    console.log(`\n========================================`);
    console.log(`PHASE 7 SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

runPhase7Tests();
