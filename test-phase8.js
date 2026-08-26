// Phase 8 Verification Test Suite: Final Selection, Institutional Analytics & Notification Hub

async function runPhase8Tests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 8 Final Selection, Analytics & Notification Hub Test Suite...\n');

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

    // 3. RBAC Security Check on Phase 8 Officer Endpoints
    console.log('\n--- 1. Testing RBAC Security on Phase 8 Endpoints ---');
    const studentAnalyticsRes = await fetch(`${BASE_URL}/api/officer/analytics`, {
      headers: { Cookie: studentCookie },
    });
    assert(studentAnalyticsRes.status === 403, 'Student blocked with 403 from /api/officer/analytics');

    const studentSelectionProposeRes = await fetch(`${BASE_URL}/api/officer/selection/propose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ driveId: 'fake' }),
    });
    assert(studentSelectionProposeRes.status === 403, 'Student blocked with 403 from /api/officer/selection/propose');

    const studentSelectionApproveRes = await fetch(`${BASE_URL}/api/officer/selection/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ approvalId: 'fake' }),
    });
    assert(studentSelectionApproveRes.status === 403, 'Student blocked with 403 from /api/officer/selection/approve');

    // 4. Institutional Analytics Engine
    console.log('\n--- 2. Testing Institutional Analytics Engine ---');
    const analyticsRes = await fetch(`${BASE_URL}/api/officer/analytics`, {
      headers: { Cookie: officerCookie },
    });
    const analyticsJson = await analyticsRes.json();
    assert(analyticsRes.ok && analyticsJson.success, 'Analytics API returned 200 OK');

    const overview = analyticsJson.data?.overview;
    assert(overview?.totalStudents === 52, `Total registered student body verified (${overview?.totalStudents} students)`);
    assert(overview?.highestPackageLpa >= 18.5, `Highest CTC verified as ₹${overview?.highestPackageLpa} LPA`);
    assert(overview?.averagePackageLpa > 0, `Average CTC verified as ₹${overview?.averagePackageLpa} LPA`);

    const branches = analyticsJson.data?.branchMetrics;
    assert(branches?.length >= 5, `Branch breakdown returned for ${branches?.length} departments`);

    const funnel = analyticsJson.data?.funnelMetrics;
    assert(funnel?.length === 5, 'Recruitment funnel contains all 5 operational stages');

    const skillGaps = analyticsJson.data?.skillGaps;
    assert(skillGaps?.length > 0, `Skill gap analysis computed for ${skillGaps?.length} competencies`);

    // 5. Officer Resource Directories (Panels, Rooms, Students)
    console.log('\n--- 3. Testing Officer Resource Directories ---');
    const panelsRes = await fetch(`${BASE_URL}/api/officer/panels`, {
      headers: { Cookie: officerCookie },
    });
    const panelsJson = await panelsRes.json();
    assert(panelsJson.data?.length === 12, 'Panels directory returned 12 active/unavailable panels');

    const roomsRes = await fetch(`${BASE_URL}/api/officer/rooms`, {
      headers: { Cookie: officerCookie },
    });
    const roomsJson = await roomsRes.json();
    assert(roomsJson.data?.length === 10, 'Rooms directory returned 10 physical interview venues');

    const studentsRes = await fetch(`${BASE_URL}/api/officer/students`, {
      headers: { Cookie: officerCookie },
    });
    const studentsJson = await studentsRes.json();
    assert(studentsJson.data?.length === 52, 'Students directory returned 52 student profiles');

    // 6. Autonomous Final Selection Proposal
    console.log('\n--- 4. Testing Autonomous Final Selection & Offer Disbursal ---');
    const drivesRes = await fetch(`${BASE_URL}/api/officer/drives`, {
      headers: { Cookie: officerCookie },
    });
    const drivesJson = await drivesRes.json();
    const targetDrive = drivesJson.data[0];

    const proposeRes = await fetch(`${BASE_URL}/api/officer/selection/propose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId: targetDrive._id || targetDrive.id }),
    });
    const proposeJson = await proposeRes.json();
    assert(proposeRes.ok && proposeJson.success, 'Final selection proposal created');

    const approval = proposeJson.data;
    assert(approval?.type === 'FINAL_SELECTION', 'Approval created with FINAL_SELECTION type');
    assert(approval?.status === 'PENDING', 'Proposal saved in PENDING status requiring human approval');

    // 7. Human-in-the-Loop Officer Approval & Offer Release
    const approveRes = await fetch(`${BASE_URL}/api/officer/selection/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        approvalId: approval._id,
        decisionNotes: 'Officer approved final selection and released offers.',
      }),
    });
    const approveJson = await approveRes.json();
    assert(approveRes.ok && approveJson.success, 'Officer approved final selection');
    assert(approveJson.data?.offeredCount > 0, `Released ${approveJson.data?.offeredCount} official offers`);

    // 8. Prevent Double Approval
    const doubleApproveRes = await fetch(`${BASE_URL}/api/officer/selection/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ approvalId: approval._id }),
    });
    assert(doubleApproveRes.status === 500 || doubleApproveRes.status === 400, 'Double approval on already finalized selection rejected');

    // 9. Student Notification Center Verification
    console.log('\n--- 5. Testing Student Notification Center ---');
    const notifsRes = await fetch(`${BASE_URL}/api/student/notifications`, {
      headers: { Cookie: studentCookie },
    });
    const notifsJson = await notifsRes.json();
    assert(notifsRes.ok && notifsJson.success, 'Student notification center retrieved alerts');
    assert(notifsJson.data?.notifications?.length > 0, `Student inbox contains ${notifsJson.data?.notifications?.length} notifications`);

    // Mark as read
    const markReadRes = await fetch(`${BASE_URL}/api/student/notifications/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ markAll: true }),
    });
    const markReadJson = await markReadRes.json();
    assert(markReadJson.success, 'Marked all student notifications as read');

    // 10. AI Agent Tool Execution for Phase 8 Tools
    console.log('\n--- 6. Testing AI Agent getPlacementAnalytics & proposeFinalSelection Tools ---');
    const agentAnalyticsRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ message: 'What is our campus placement rate and top skill gaps?' }),
    });
    const agentAnalyticsJson = await agentAnalyticsRes.json();
    assert(agentAnalyticsRes.ok && agentAnalyticsJson.success, 'Agent answered placement analytics inquiry');
    assert(agentAnalyticsJson.data?.toolCalls?.some((t) => t.toolName === 'getPlacementAnalytics'), 'Agent executed getPlacementAnalytics tool dynamically');

    const agentOfferRes = await fetch(`${BASE_URL}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ message: 'Generate final selection proposal for TechNova' }),
    });
    const agentOfferJson = await agentOfferRes.json();
    assert(agentOfferRes.ok && agentOfferJson.success, 'Agent processed final selection proposal request');
    assert(agentOfferJson.data?.toolCalls?.some((t) => t.toolName === 'proposeFinalSelection'), 'Agent executed proposeFinalSelection tool with human approval flag');

    console.log(`\n========================================`);
    console.log(`PHASE 8 SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

runPhase8Tests();
