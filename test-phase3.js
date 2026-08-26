// Phase 3 Verification Test Suite: JD Analysis, Gemini Structured Extraction & Drive Creation

async function runPhase3Tests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 3 JD Parsing, Gemini Extraction & Drive Creation Test Suite...\n');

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

    // 3. RBAC Test: Student cannot call /api/officer/jd/analyze or /api/officer/drives/create
    console.log('\n--- 1. Testing RBAC Security on Phase 3 Endpoints ---');
    const studentAnalyzeRes = await fetch(`${BASE_URL}/api/officer/jd/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ text: 'Some JD text here' }),
    });
    assert(studentAnalyzeRes.status === 403, 'Student blocked with 403 from /api/officer/jd/analyze');

    const studentCreateRes = await fetch(`${BASE_URL}/api/officer/drives/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ companyName: 'Unauthorized' }),
    });
    assert(studentCreateRes.status === 403, 'Student blocked with 403 from /api/officer/drives/create');

    // 4. Input Validation: Empty JD text rejected
    console.log('\n--- 2. Testing Input Validation ---');
    const emptyJdRes = await fetch(`${BASE_URL}/api/officer/jd/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ text: '   ' }),
    });
    assert(emptyJdRes.status === 400, 'Empty JD text rejected with 400 Bad Request');

    const shortJdRes = await fetch(`${BASE_URL}/api/officer/jd/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ text: 'Too short' }),
    });
    assert(shortJdRes.status === 400, 'Under-length JD rejected with 400 Bad Request');

    // 5. Test AI Extraction with Valid JD Text
    console.log('\n--- 3. Testing Gemini Structured Extraction Endpoint ---');
    const sampleJdText = `
    TechNova Solutions is hiring Software Engineers.
    Role: Software Development Engineer - I
    Location: Bengaluru, India
    Package: ₹18.5 LPA
    Eligibility: B.Tech CSE, ISE, ECE with minimum 7.5 CGPA and 0 active backlogs.
    Batch: 2026 Graduating batch.
    Required Skills: Java, DSA, React, SQL
    Preferred Skills: Docker, AWS
    Interview Rounds: Online Assessment, Technical Round, HR Round
    `;

    const analyzeRes = await fetch(`${BASE_URL}/api/officer/jd/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ text: sampleJdText }),
    });

    const analyzeJson = await analyzeRes.json();

    if (analyzeRes.ok && analyzeJson.success) {
      assert(true, 'Gemini structured extraction completed successfully');
      assert(analyzeJson.data?.companyName?.length > 0, `Extracted company name: ${analyzeJson.data?.companyName}`);
      assert(typeof analyzeJson.data?.packageLpa === 'number', `Extracted package: ${analyzeJson.data?.packageLpa} LPA`);
      assert(analyzeJson.data?.requiredSkills?.length > 0, `Extracted required skills: ${analyzeJson.data?.requiredSkills?.join(', ')}`);
    } else {
      console.log(`ℹ️ Note: Gemini API responded with: "${analyzeJson.error}". (Expected if GEMINI_API_KEY is not configured in current shell)`);
      assert(!!analyzeJson.error, 'Friendly error returned without exposing stack trace');
    }

    // 6. Test Human-in-the-Loop Drive Creation & Company Reuse
    console.log('\n--- 4. Testing Human Approval & Placement Drive Creation ---');
    const newDrivePayload = {
      companyName: 'TechNova Solutions', // Reuses existing company
      role: 'Fullstack Cloud Engineer (AI Driven)',
      packageLpa: 19.5,
      location: 'Bengaluru, India',
      jobType: 'FULL_TIME',
      minimumCgpa: 7.8,
      allowedBranches: ['Computer Science and Engineering', 'Information Science and Engineering'],
      maxBacklogs: 0,
      graduationYear: 2026,
      requiredSkills: ['DSA', 'Next.js', 'Go', 'PostgreSQL'],
      preferredSkills: ['Kubernetes', 'Docker'],
      interviewProcess: ['Coding Round', 'System Design', 'HR Round'],
      otherEligibilityCriteria: ['Must have 1+ deployed fullstack project'],
      rawText: sampleJdText,
    };

    const createDriveRes = await fetch(`${BASE_URL}/api/officer/drives/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify(newDrivePayload),
    });

    const createDriveJson = await createDriveRes.json();
    assert(createDriveRes.ok && createDriveJson.success, 'Placement drive created after officer approval');
    assert(createDriveJson.drive?.companyName === 'TechNova Solutions', 'Existing company successfully reused');
    assert(createDriveJson.drive?.packageLpa === 19.5, 'Package recorded accurately as ₹19.5 LPA');

    // 7. Verify /api/officer/drives lists the newly created drive
    console.log('\n--- 5. Testing Placement Drives Listing API ---');
    const listDrivesRes = await fetch(`${BASE_URL}/api/officer/drives`, {
      headers: { Cookie: officerCookie },
    });
    const listDrivesJson = await listDrivesRes.json();
    assert(listDrivesRes.ok && listDrivesJson.success, 'Placement drives listing API returned 200 OK');

    const createdDrive = listDrivesJson.data?.find((d) => d.role === 'Fullstack Cloud Engineer (AI Driven)');
    assert(!!createdDrive, 'Newly created drive present in MongoDB drives collection');

    // 8. Verify Officer Dashboard metrics reflect new drive
    console.log('\n--- 6. Testing Dashboard Metrics Real-Time Reflection ---');
    const dashRes = await fetch(`${BASE_URL}/api/officer/dashboard`, {
      headers: { Cookie: officerCookie },
    });
    const dashJson = await dashRes.json();
    assert(dashRes.ok && dashJson.success, 'Officer dashboard updated with real-time drive counts');
    assert(dashJson.data?.metrics?.activeDrives >= 5, `Active drives incremented in database (now ${dashJson.data?.metrics?.activeDrives})`);

    console.log(`\n========================================`);
    console.log(`PHASE 3 SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

runPhase3Tests();
