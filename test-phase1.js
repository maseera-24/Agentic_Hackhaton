// Automated E2E verification test for Phase 1 Authentication and RBAC

async function runTests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 1 Authentication & RBAC Test Suite...\n');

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
    // 1. Test Seeding
    console.log('--- 1. Testing Database Seeding ---');
    const seedRes = await fetch(`${BASE_URL}/api/seed`);
    const seedData = await seedRes.json();
    assert(seedRes.ok && seedData.success, 'Seed API creates officer & student accounts', JSON.stringify(seedData));

    // 2. Test Role Mismatch Rejection
    console.log('\n--- 2. Testing Role Rejection & Verification ---');
    const mismatchRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@college.edu', role: 'OFFICER' }),
    });
    const mismatchData = await mismatchRes.json();
    assert(
      mismatchRes.status === 403 && mismatchData.error === 'This email is not registered for the selected role.',
      'Role mismatch correctly blocked without sending OTP',
      JSON.stringify(mismatchData)
    );

    // 3. Test Non-existent Email Rejection
    const nonExistRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'random.unknown@college.edu', role: 'OFFICER' }),
    });
    const nonExistData = await nonExistRes.json();
    assert(
      nonExistRes.status === 403 && nonExistData.error === 'This email is not registered for the selected role.',
      'Unregistered email correctly rejected',
      JSON.stringify(nonExistData)
    );

    // 4. Test Placement Officer OTP Request & Verification
    console.log('\n--- 3. Testing Placement Officer Authentication ---');
    const officerReqRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'officer@college.edu', role: 'OFFICER' }),
    });
    const officerReqData = await officerReqRes.json();
    assert(officerReqRes.ok && officerReqData.success && !!officerReqData.mockOtp, 'Officer OTP generated & returned in mock mode');

    const officerOtp = officerReqData.mockOtp;
    const officerVerifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'officer@college.edu', role: 'OFFICER', otp: officerOtp }),
    });
    const officerVerifyData = await officerVerifyRes.json();
    const officerCookie = officerVerifyRes.headers.get('set-cookie');
    assert(
      officerVerifyRes.ok && officerVerifyData.user?.role === 'OFFICER' && officerVerifyData.redirectUrl === '/officer',
      'Officer OTP verified & redirect directed to /officer'
    );
    assert(!!officerCookie, 'Session cookie issued upon officer authentication');

    // 5. Test Authenticated /api/auth/me for Officer
    const officerMeRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Cookie: officerCookie || '' },
    });
    const officerMeData = await officerMeRes.json();
    assert(
      officerMeRes.ok && officerMeData.user?.email === 'officer@college.edu' && officerMeData.user?.name === 'Dr. Arunachalam Ramanathan',
      'Officer session correctly authenticated /api/auth/me'
    );

    // 6. Test Student OTP Request & Verification
    console.log('\n--- 4. Testing Student Authentication ---');
    const studentReqRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@college.edu', role: 'STUDENT' }),
    });
    const studentReqData = await studentReqRes.json();
    assert(studentReqRes.ok && studentReqData.success && !!studentReqData.mockOtp, 'Student OTP generated');

    const studentOtp = studentReqData.mockOtp;
    const studentVerifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@college.edu', role: 'STUDENT', otp: studentOtp }),
    });
    const studentVerifyData = await studentVerifyRes.json();
    const studentCookie = studentVerifyRes.headers.get('set-cookie');
    assert(
      studentVerifyRes.ok && studentVerifyData.user?.role === 'STUDENT' && studentVerifyData.redirectUrl === '/student',
      'Student OTP verified & redirect directed to /student'
    );

    // 7. Test Authenticated /api/auth/me for Student
    const studentMeRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Cookie: studentCookie || '' },
    });
    const studentMeData = await studentMeRes.json();
    assert(
      studentMeRes.ok &&
      studentMeData.user?.name === 'Aarav Sharma' &&
      studentMeData.user?.studentProfile?.usn === '1RV22CS001' &&
      studentMeData.user?.studentProfile?.cgpa === 8.85,
      'Student session correctly retrieves student profile and academic metrics'
    );

    // 8. Test Invalid OTP Attempt Counter
    console.log('\n--- 5. Testing Attempt Limits & Security ---');
    const freshReq = await fetch(`${BASE_URL}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@college.edu', role: 'STUDENT' }),
    });
    const freshData = await freshReq.json();

    const badOtpRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@college.edu', role: 'STUDENT', otp: '000000' }),
    });
    const badOtpData = await badOtpRes.json();
    assert(
      badOtpRes.status === 400 && badOtpData.error?.includes('attempt'),
      'Invalid OTP decrements attempt counter',
      JSON.stringify(badOtpData)
    );

    console.log(`\n========================================`);
    console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed with error:', err);
    process.exit(1);
  }
}

runTests();
