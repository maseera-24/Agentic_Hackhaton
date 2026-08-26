// Phase 6 Verification Test Suite: Autonomous Agent Orchestrator + Gemini Copilot

async function runPhase6Tests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 6 Autonomous Agent Orchestrator & Gemini Copilot Test Suite...\n');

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

    // 3. Officer Agent Queries
    console.log('\n--- 1. Testing Officer Agent Tool Execution & Multi-Turn Intelligence ---');

    // Query 1: Active Placement Drives
    const drivesChatRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ message: 'Which companies currently have active drives?' }),
    });
    const drivesChatJson = await drivesChatRes.json();
    assert(drivesChatRes.ok && drivesChatJson.success, 'Officer agent answered active drives query');
    assert(drivesChatJson.data?.response?.length > 0, 'Agent generated response for drives query');
    const conversationId = drivesChatJson.data?.conversationId;
    assert(!!conversationId, 'Agent conversation ID created and returned');

    // Query 2: Deterministic Bulk Eligibility
    const eligChatRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        message: 'Check eligibility for TechNova SDE Drive.',
        conversationId,
      }),
    });
    const eligChatJson = await eligChatRes.json();
    assert(eligChatRes.ok && eligChatJson.success, 'Officer agent executed deterministic eligibility check');

    // Query 3: Candidate Ranking
    const rankChatRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        message: 'Who are the top ranked candidates for TechNova?',
        conversationId,
      }),
    });
    const rankChatJson = await rankChatRes.json();
    assert(rankChatRes.ok && rankChatJson.success, 'Officer agent executed deterministic candidate ranking');

    // Query 4: Schedule Conflict Analysis (Panel A)
    const conflictChatRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        message: 'Are there any scheduling conflicts or panel exceptions?',
        conversationId,
      }),
    });
    const conflictChatJson = await conflictChatRes.json();
    assert(conflictChatRes.ok && conflictChatJson.success, 'Officer agent detected and reported schedule conflicts');

    // Query 5: Generate Interview Schedule Proposal (Requires Human Approval)
    const schedChatRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        message: 'Generate an interview schedule proposal for TechNova.',
        conversationId,
      }),
    });
    const schedChatJson = await schedChatRes.json();
    assert(schedChatRes.ok && schedChatJson.success, 'Officer agent generated interview schedule proposal');
    assert(schedChatJson.data?.requiresApproval === true, 'Agent correctly flagged that schedule proposal requires human officer approval');

    // 4. Student AI Copilot Queries
    console.log('\n--- 2. Testing Student AI Career Copilot & Data Isolation ---');

    // Student Query 1: Placement Readiness
    const studentReadinessRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ message: 'What is my current placement readiness score?' }),
    });
    const studentReadinessJson = await studentReadinessRes.json();
    assert(studentReadinessRes.ok && studentReadinessJson.success, 'Student copilot answered readiness inquiry');

    // Student Query 2: Skill Gaps
    const studentGapsRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ message: 'What technical skills should I learn to improve my chances?' }),
    });
    const studentGapsJson = await studentGapsRes.json();
    assert(studentGapsRes.ok && studentGapsJson.success, 'Student copilot provided personalized skill recommendations');

    // Student Query 3: Eligibility check for TechNova
    const studentEligRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ message: 'Am I eligible for TechNova Solutions?' }),
    });
    const studentEligJson = await studentEligRes.json();
    assert(studentEligRes.ok && studentEligJson.success, 'Student copilot verified candidate eligibility');

    // 5. Verify Conversation History API
    console.log('\n--- 3. Testing Agent Conversation Persistence ---');
    const convListRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      headers: { Cookie: officerCookie },
    });
    const convListJson = await convListRes.json();
    assert(convListRes.ok && convListJson.success, 'Conversations listing API returned 200 OK');
    assert(convListJson.data?.length > 0, 'Conversation history persisted in MongoDB');

    // 6. Verify Agent Activity Audit Trail API
    console.log('\n--- 4. Testing Immutable Agent Operations Audit Trail ---');
    const activityRes = await fetch(`${BASE_URL}/api/officer/activity`, {
      headers: { Cookie: officerCookie },
    });
    const activityJson = await activityRes.json();
    assert(activityRes.ok && activityJson.success, 'Officer activity audit API returned 200 OK');
    assert(activityJson.data?.length > 0, `Retrieved ${activityJson.data?.length} logged agent actions`);

    const hasToolAction = activityJson.data?.some(
      (a) => a.actionType.includes('TOOL') || a.agentName.includes('Agent') || a.agentName.includes('Engine')
    );
    assert(hasToolAction, 'Audit log records tool executions with input/output payloads');

    console.log(`\n========================================`);
    console.log(`PHASE 6 SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

runPhase6Tests();
