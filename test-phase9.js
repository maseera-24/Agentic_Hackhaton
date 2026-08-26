// Phase 9 Master End-to-End QA, Security & Production Readiness Test Suite

async function runPhase9MasterQATests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 9 Master QA, Security & Production Readiness Test Suite...\n');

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
    // 1. Authentication & Session Verification
    console.log('--- 1. Testing Authentication & Session Integrity ---');
    const officerReqRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'officer@college.edu', role: 'OFFICER' }),
    });
    const officerReqData = await officerReqRes.json();
    const officerVerifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'officer@college.edu',
        role: 'OFFICER',
        otp: officerReqData.mockOtp,
      }),
    });
    const officerCookie = officerVerifyRes.headers.get('set-cookie')?.split(';')[0] || '';
    assert(!!officerCookie, 'Placement Officer session verified with JWT cookie');

    const studentReqRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@college.edu', role: 'STUDENT' }),
    });
    const studentReqData = await studentReqRes.json();
    const studentVerifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'student@college.edu',
        role: 'STUDENT',
        otp: studentReqData.mockOtp,
      }),
    });
    const studentCookie = studentVerifyRes.headers.get('set-cookie')?.split(';')[0] || '';
    assert(!!studentCookie, 'Student session verified with JWT cookie');

    // 2. Comprehensive RBAC Matrix Check
    console.log('\n--- 2. Testing Edge & API RBAC Authorization Matrix ---');
    const protectedOfficerEndpoints = [
      { url: '/api/officer/dashboard', method: 'GET' },
      { url: '/api/officer/analytics', method: 'GET' },
      { url: '/api/officer/panels', method: 'GET' },
      { url: '/api/officer/rooms', method: 'GET' },
      { url: '/api/officer/students', method: 'GET' },
      { url: '/api/officer/activity', method: 'GET' },
      { url: '/api/officer/eligibility/bulk', method: 'POST' },
      { url: '/api/officer/candidates/rank', method: 'POST' },
      { url: '/api/officer/interviews/generate', method: 'POST' },
      { url: '/api/officer/exceptions/detect', method: 'POST' },
      { url: '/api/officer/selection/propose', method: 'POST' },
    ];

    for (const ep of protectedOfficerEndpoints) {
      const res = await fetch(`${BASE_URL}${ep.url}`, {
        method: ep.method,
        headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      });
      assert(res.status === 403, `RBAC strictly blocked student from ${ep.url} with 403 Forbidden`);
    }

    // 3. Complete End-to-End Placement Workflow Verification
    console.log('\n--- 3. Testing Complete End-to-End Placement Lifecycle ---');
    const drivesRes = await fetch(`${BASE_URL}/api/officer/drives`, {
      headers: { Cookie: officerCookie },
    });
    const drivesJson = await drivesRes.json();
    const drive = drivesJson.data[0];
    assert(drivesRes.ok && !!drive, `Target drive retrieved: ${drive?.title}`);

    // Bulk Eligibility
    const eligRes = await fetch(`${BASE_URL}/api/officer/eligibility/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId: drive.id }),
    });
    const eligJson = await eligRes.json();
    assert(eligJson.data?.eligibleCount > 0, `Eligibility engine verified ${eligJson.data?.eligibleCount} eligible candidates`);

    // Candidate Ranking
    const rankRes = await fetch(`${BASE_URL}/api/officer/candidates/rank`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId: drive.id }),
    });
    const rankJson = await rankRes.json();
    assert(
      rankJson.data?.totalRanked > 0 || (rankJson.data?.candidates && rankJson.data.candidates.length > 0),
      `Candidate matching engine ranked ${rankJson.data?.totalRanked || rankJson.data?.candidates?.length} students`
    );

    // Shortlist Proposal & Human Approval
    const candidateIds = (rankJson.data?.candidates || []).slice(0, 5).map((c) => c.applicationId);
    const shortlistReqRes = await fetch(`${BASE_URL}/api/officer/candidates/request-shortlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId: drive.id, candidateIds }),
    });
    const shortlistReqJson = await shortlistReqRes.json();
    const shortlistApprovalId = shortlistReqJson.data?._id;
    assert(shortlistReqRes.ok && !!shortlistApprovalId, 'Shortlist approval proposal created in PENDING status');

    if (shortlistApprovalId) {
      const shortlistApproveRes = await fetch(`${BASE_URL}/api/officer/candidates/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
        body: JSON.stringify({ approvalId: shortlistApprovalId, decision: 'APPROVE' }),
      });
      const shortlistApproveJson = await shortlistApproveRes.json();
      assert(shortlistApproveJson.success, 'Placement officer successfully approved candidate shortlist');
    }

    // Conflict Scan & Exception Detection
    const conflictRes = await fetch(`${BASE_URL}/api/officer/exceptions/detect`, {
      headers: { Cookie: officerCookie },
    });
    const conflictJson = await conflictRes.json();
    assert(conflictRes.ok && typeof conflictJson.data?.totalAffectedInterviews === 'number', 'Conflict & exception detection API returned valid schema');

    // Final Selection Proposal & Offer Disbursal
    const selectionProposalRes = await fetch(`${BASE_URL}/api/officer/selection/propose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId: drive.id }),
    });
    const selectionProposalJson = await selectionProposalRes.json();
    const selectionApprovalId = selectionProposalJson.data?._id;
    assert(!!selectionApprovalId, 'Final selection offer release proposal created in PENDING status');

    const applySelectionRes = await fetch(`${BASE_URL}/api/officer/selection/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ approvalId: selectionApprovalId }),
    });
    const applySelectionJson = await applySelectionRes.json();
    assert(applySelectionJson.success, 'Officer approved final selection and released official offers');

    // 4. AI Agent Natural Language & Live Tool Trace Verification
    console.log('\n--- 4. Testing AI Agent Natural-Language Queries & Tool Execution ---');
    const agentQueries = [
      { q: 'Who is eligible for TechNova?', expectedTool: 'runBulkEligibility' },
      { q: 'Show the top 5 candidates for TechNova.', expectedTool: 'rankCandidates' },
      { q: 'Generate an interview schedule for TechNova.', expectedTool: 'generateInterviewSchedule' },
      { q: 'What is our campus placement rate?', expectedTool: 'getPlacementAnalytics' },
    ];

    for (const query of agentQueries) {
      const agentRes = await fetch(`${BASE_URL}/api/agent/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
        body: JSON.stringify({ message: query.q }),
      });
      const agentJson = await agentRes.json();
      assert(agentRes.ok && agentJson.success, `Agent processed query: "${query.q}"`);
      assert(
        agentJson.data?.toolCalls?.some((t) => t.toolName === query.expectedTool),
        `Agent accurately routed "${query.q}" to tool ${query.expectedTool}`
      );
      assert(
        !agentJson.data?.response?.includes('[Deterministic Mode]'),
        `Agent response formatted as clean, executive Markdown for "${query.q}"`
      );
    }

    // 5. Security & Idempotency Check (Duplicate Execution Rejection)
    console.log('\n--- 5. Testing Idempotency & Duplicate Action Rejection ---');
    const duplicateSelectionRes = await fetch(`${BASE_URL}/api/officer/selection/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ approvalId: selectionApprovalId }),
    });
    assert(
      duplicateSelectionRes.status === 400 || duplicateSelectionRes.status === 500,
      'Duplicate execution on already decided approval rejected safely'
    );

    console.log(`\n======================================================`);
    console.log(`PHASE 9 MASTER QA SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`======================================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

runPhase9MasterQATests();
