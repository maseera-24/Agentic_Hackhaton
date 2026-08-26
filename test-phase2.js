// Comprehensive Phase 2 Verification Test Suite

async function runPhase2Tests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 2 Real Database Metrics & Role Verification Test Suite...\n');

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
    console.log('--- 1. Testing Officer Authentication & Dashboard API ---');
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

    // 2. Query Officer Dashboard API
    const officerDashRes = await fetch(`${BASE_URL}/api/officer/dashboard`, {
      headers: { Cookie: officerCookie },
    });
    const officerDashJson = await officerDashRes.json();
    assert(officerDashRes.ok && officerDashJson.success, 'Officer dashboard API returned 200 OK', JSON.stringify(officerDashJson));

    const m = officerDashJson.data?.metrics;
    assert(m.activeDrives >= 4, `Active drives computed from MongoDB (found ${m?.activeDrives})`);
    assert(m.eligibleCandidates >= 30, `Eligible candidates computed from MongoDB (found ${m?.eligibleCandidates})`);
    assert(m.interviewsToday >= 10, `Interviews today computed from MongoDB (found ${m?.interviewsToday})`);
    assert(m.pendingApprovals >= 3, `Pending approvals computed from MongoDB (found ${m?.pendingApprovals})`);
    assert(m.exceptions >= 1, `Exceptions computed from MongoDB (found ${m?.exceptions})`);

    // 3. Verify Intentional Panel A Exception Scenario in Officer Dashboard
    const exceptions = officerDashJson.data?.exceptions;
    assert(
      exceptions && exceptions.affectedInterviewsCount === 8,
      'Intentional Panel A exception detected with exactly 8 affected interviews'
    );
    assert(
      exceptions?.unavailablePanels?.[0]?.name?.includes('Panel A'),
      'Unavailable panel correctly flagged as Panel A'
    );

    // 4. Test RBAC: Officer cannot access Student Dashboard API
    console.log('\n--- 2. Testing RBAC Security ---');
    const officerAccessStudentApiRes = await fetch(`${BASE_URL}/api/student/dashboard`, {
      headers: { Cookie: officerCookie || '' },
    });
    assert(
      officerAccessStudentApiRes.status === 403,
      'Officer session blocked with 403 Forbidden from Student Dashboard API'
    );

    // 5. Authenticate Student
    console.log('\n--- 3. Testing Student Authentication & Dashboard API ---');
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

    // 6. Query Student Dashboard API
    const studentDashRes = await fetch(`${BASE_URL}/api/student/dashboard`, {
      headers: { Cookie: studentCookie },
    });
    const studentDashJson = await studentDashRes.json();
    assert(studentDashRes.ok && studentDashJson.success, 'Student dashboard API returned 200 OK', JSON.stringify(studentDashJson));

    const sData = studentDashJson.data;
    assert(sData?.student?.name === 'Aarav Sharma', 'Student profile correctly retrieved for Aarav Sharma');
    assert(sData?.student?.placementReadinessScore >= 80, `Deterministic placement readiness score calculated (${sData?.student?.placementReadinessScore}%)`);
    assert(sData?.applications?.length >= 2, `Student active applications retrieved from DB (${sData?.applications?.length} found)`);
    assert(sData?.upcomingInterviews?.length >= 1, `Student upcoming interviews retrieved (${sData?.upcomingInterviews?.length} found)`);
    assert(sData?.skillGaps?.length >= 4, `Campus skill gaps analyzed against market demands (${sData?.skillGaps?.length} skills evaluated)`);

    // 7. Test RBAC: Student cannot access Officer Dashboard API
    const studentAccessOfficerApiRes = await fetch(`${BASE_URL}/api/officer/dashboard`, {
      headers: { Cookie: studentCookie || '' },
    });
    assert(
      studentAccessOfficerApiRes.status === 403,
      'Student session blocked with 403 Forbidden from Officer Dashboard API'
    );

    console.log(`\n========================================`);
    console.log(`PHASE 2 SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed with error:', err);
    process.exit(1);
  }
}

runPhase2Tests();
