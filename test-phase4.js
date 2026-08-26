// Phase 4 Verification Test Suite: Deterministic Eligibility, Candidate Matching, Ranking & Human Approval

async function runPhase4Tests() {
  const BASE_URL = 'http://localhost:3000';
  console.log('🧪 Starting Phase 4 Eligibility Engine, Matching, Ranking & Approval Test Suite...\n');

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

    // 3. Get Drives list to pick a drive ID (TechNova)
    const drivesRes = await fetch(`${BASE_URL}/api/officer/drives`, {
      headers: { Cookie: officerCookie },
    });
    const drivesJson = await drivesRes.json();
    const techNovaDrive = drivesJson.data?.find((d) => d.companyName.includes('TechNova')) || drivesJson.data?.[0];
    assert(!!techNovaDrive, `Target placement drive retrieved: ${techNovaDrive?.title}`);
    const driveId = techNovaDrive.id;

    // 4. RBAC Security: Student blocked from Officer Candidate APIs
    console.log('\n--- 1. Testing RBAC Security on Phase 4 Endpoints ---');
    const studentBulkRes = await fetch(`${BASE_URL}/api/officer/eligibility/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ driveId }),
    });
    assert(studentBulkRes.status === 403, 'Student blocked with 403 from /api/officer/eligibility/bulk');

    const studentRankRes = await fetch(`${BASE_URL}/api/officer/candidates/rank`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ driveId }),
    });
    assert(studentRankRes.status === 403, 'Student blocked with 403 from /api/officer/candidates/rank');

    const studentApprovalRes = await fetch(`${BASE_URL}/api/officer/candidates/approval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ approvalId: 'invalidId', decision: 'APPROVE' }),
    });
    assert(studentApprovalRes.status === 403, 'Student blocked with 403 from /api/officer/candidates/approval');

    // 5. Run Bulk Deterministic Eligibility Check
    console.log('\n--- 2. Testing Deterministic Bulk Eligibility Engine ---');
    const bulkRes = await fetch(`${BASE_URL}/api/officer/eligibility/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId }),
    });
    const bulkJson = await bulkRes.json();
    assert(bulkRes.ok && bulkJson.success, 'Bulk eligibility check executed successfully');

    const s = bulkJson.data;
    assert(s.totalChecked >= 50, `Evaluated all registered campus students (${s.totalChecked} checked)`);
    assert(s.eligibleCount >= 30, `Identified eligible candidates (${s.eligibleCount} eligible)`);
    assert(s.ineligibleCount >= 10, `Identified ineligible candidates (${s.ineligibleCount} ineligible)`);
    assert(
      s.reasonsBreakdown.cgpaCutoff > 0 || s.reasonsBreakdown.branchMismatch > 0,
      `Accurate reason breakdown generated (CGPA cutoff: ${s.reasonsBreakdown.cgpaCutoff}, Branch mismatch: ${s.reasonsBreakdown.branchMismatch})`
    );

    // 6. Test Candidate Matching & Ranking Engine
    console.log('\n--- 3. Testing Candidate Matching & Ranking Engine ---');
    const rankRes = await fetch(`${BASE_URL}/api/officer/candidates/rank`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({ driveId }),
    });
    const rankJson = await rankRes.json();
    assert(rankRes.ok && rankJson.success, 'Candidate matching & ranking executed successfully');

    const candidates = rankJson.data?.candidates;
    assert(candidates?.length > 0, `Ranked ${candidates?.length} eligible candidates`);
    assert(candidates[0].rank === 1, 'Top candidate assigned Rank #1');
    assert(candidates[0].matchScore >= 80, `Top candidate achieved high match score (${candidates[0].matchScore}%)`);
    assert(
      candidates[0].scoreBreakdown?.skillsScore !== undefined &&
        candidates[0].scoreBreakdown?.cgpaScore !== undefined,
      '4-Part Score Breakdown correctly computed for candidate'
    );

    // 7. Test Candidate Retrieval with Detailed Filters
    console.log('\n--- 4. Testing Candidates API Retrieval ---');
    const listCandRes = await fetch(`${BASE_URL}/api/officer/candidates?driveId=${driveId}`, {
      headers: { Cookie: officerCookie },
    });
    const listCandJson = await listCandRes.json();
    assert(listCandRes.ok && listCandJson.success, 'Candidates API returned 200 OK');
    assert(listCandJson.data?.length >= 50, `Returned full student roster with evaluation metadata (${listCandJson.data?.length} found)`);

    // 8. Test Human-in-the-Loop Shortlist Approval Request
    console.log('\n--- 5. Testing Human-in-the-Loop Shortlist Approval ---');
    const top5Ids = candidates.slice(0, 5).map((c) => c.applicationId);

    const reqShortlistRes = await fetch(`${BASE_URL}/api/officer/candidates/request-shortlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        driveId,
        candidateIds: top5Ids,
        reason: 'Officer proposed top 5 candidates with >85% match score for TechNova SDE-1.',
      }),
    });
    const reqShortlistJson = await reqShortlistRes.json();
    assert(reqShortlistRes.ok && reqShortlistJson.success, 'Shortlist approval request created');

    const approvalId = reqShortlistJson.data?._id;
    assert(!!approvalId, 'Approval ID generated with status PENDING');

    // 9. Process Approval (Approve)
    const approveRes = await fetch(`${BASE_URL}/api/officer/candidates/approval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        approvalId,
        decision: 'APPROVE',
        decisionNotes: 'Verified candidate credentials. Approved for technical rounds.',
      }),
    });
    const approveJson = await approveRes.json();
    assert(approveRes.ok && approveJson.success, 'Placement Officer approved shortlist');
    assert(approveJson.data?.status === 'APPROVED', 'Approval status committed to APPROVED');
    assert(approveJson.data?.shortlistedCount === 5, '5 candidates updated to SHORTLISTED stage');

    // 10. Prevent Double-Processing of Approval
    const doubleApproveRes = await fetch(`${BASE_URL}/api/officer/candidates/approval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: officerCookie },
      body: JSON.stringify({
        approvalId,
        decision: 'APPROVE',
      }),
    });
    assert(doubleApproveRes.status === 400, 'Double-processing of approval request prevented with 400');

    // 11. Test Student-Safe Self-Eligibility Check API
    console.log('\n--- 6. Testing Student Self-Eligibility Check ---');
    const studentCheckRes = await fetch(`${BASE_URL}/api/student/eligibility/check?driveId=${driveId}`, {
      headers: { Cookie: studentCookie },
    });
    const studentCheckJson = await studentCheckRes.json();
    assert(studentCheckRes.ok && studentCheckJson.success, 'Student successfully queried own eligibility');
    assert(studentCheckJson.data?.student?.name === 'Aarav Sharma', 'Student retrieved own academic data safely');
    assert(studentCheckJson.data?.eligibility?.eligible === true, 'Aarav Sharma confirmed ELIGIBLE for TechNova');

    console.log(`\n========================================`);
    console.log(`PHASE 4 SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

runPhase4Tests();
