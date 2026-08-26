import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import { Student, IStudent } from '@/models/Student';
import { PlacementDrive, IPlacementDrive } from '@/models/PlacementDrive';
import { JobDescription, IJobDescription } from '@/models/JobDescription';
import { Application } from '@/models/Application';
import { AgentAction } from '@/models/AgentAction';

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
  failedRules: string[];
  checkedRules: {
    cgpa: boolean;
    branch: boolean;
    backlogs: boolean;
    graduationYear: boolean;
    otherCriteria: boolean;
  };
}

export interface BulkEligibilitySummary {
  driveId: string;
  driveTitle: string;
  companyName: string;
  totalChecked: number;
  eligibleCount: number;
  ineligibleCount: number;
  reasonsBreakdown: {
    cgpaCutoff: number;
    branchMismatch: number;
    backlogRestriction: number;
    graduationYearMismatch: number;
  };
}

/**
 * Normalizes branch name strings for fuzzy/synonym matching.
 */
function normalizeBranch(branch: string): string {
  const b = branch.toLowerCase().trim();
  if (b.includes('computer') || b === 'cse' || b.includes('cs')) return 'cse';
  if (b.includes('information') || b === 'ise' || b.includes('it')) return 'ise';
  if (b.includes('electronics') && b.includes('communication') || b === 'ece' || b === 'ec') return 'ece';
  if (b.includes('artificial') || b.includes('data science') || b === 'ai' || b === 'aids' || b === 'aiml') return 'aids';
  if (b.includes('electrical') || b === 'eee' || b === 'ee') return 'eee';
  if (b.includes('mechanical') || b === 'me' || b === 'mech') return 'me';
  return b;
}

/**
 * Deterministically evaluates a single student's academic profile against job criteria.
 */
export function evaluateStudentEligibility(
  student: IStudent,
  jd: IJobDescription
): EligibilityResult {
  const reasons: string[] = [];
  const failedRules: string[] = [];

  const checkedRules = {
    cgpa: true,
    branch: true,
    backlogs: true,
    graduationYear: true,
    otherCriteria: true,
  };

  const criteria = jd.eligibility;

  // 1. CGPA Cutoff Check
  if (typeof criteria.minCgpa === 'number' && student.cgpa < criteria.minCgpa) {
    checkedRules.cgpa = false;
    failedRules.push('MIN_CGPA');
    reasons.push(
      `CGPA ${student.cgpa.toFixed(2)} is below required minimum threshold of ${criteria.minCgpa.toFixed(2)}`
    );
  }

  // 2. Allowed Branches Check
  if (criteria.allowedBranches && criteria.allowedBranches.length > 0) {
    const studentNorm = normalizeBranch(student.branch);
    const isBranchAllowed = criteria.allowedBranches.some(
      (b) => normalizeBranch(b) === studentNorm || b.toLowerCase().includes(student.branch.toLowerCase())
    );

    if (!isBranchAllowed) {
      checkedRules.branch = false;
      failedRules.push('BRANCH_RESTRICTION');
      reasons.push(
        `Department ${student.branch} is not eligible for this drive`
      );
    }
  }

  // 3. Maximum Active Backlogs Check
  const maxAllowed = typeof criteria.maxBacklogsAllowed === 'number' ? criteria.maxBacklogsAllowed : 0;
  if (student.activeBacklogs > maxAllowed) {
    checkedRules.backlogs = false;
    failedRules.push('BACKLOG_RESTRICTION');
    reasons.push(
      `Has ${student.activeBacklogs} active backlog(s); maximum permitted is ${maxAllowed}`
    );
  }

  // 4. Graduation Year Check
  if (criteria.graduationYear && student.graduationYear !== criteria.graduationYear) {
    checkedRules.graduationYear = false;
    failedRules.push('GRADUATION_YEAR_MISMATCH');
    reasons.push(
      `Graduation year ${student.graduationYear} does not match required batch (${criteria.graduationYear})`
    );
  }

  const eligible = failedRules.length === 0;

  return {
    eligible,
    reasons,
    failedRules,
    checkedRules,
  };
}

/**
 * Runs bulk deterministic eligibility evaluation across all campus students for a placement drive.
 */
export async function runBulkEligibilityCheck(
  driveId: string,
  officerUserId?: string
): Promise<BulkEligibilitySummary> {
  await connectToDatabase();

  const drive = await PlacementDrive.findById(driveId).populate<{ jobDescription: IJobDescription }>(
    'jobDescription'
  ).populate<{ company: { name: string } }>('company');

  if (!drive || !drive.jobDescription) {
    throw new Error('Placement drive or associated job description not found.');
  }

  const jd = drive.jobDescription;
  const students = await Student.find({}).populate('user', 'name email').lean();

  if (students.length === 0) {
    throw new Error('No student records found in database to evaluate.');
  }

  let eligibleCount = 0;
  let ineligibleCount = 0;

  const reasonsBreakdown = {
    cgpaCutoff: 0,
    branchMismatch: 0,
    backlogRestriction: 0,
    graduationYearMismatch: 0,
  };

  const bulkOps = [];
  const now = new Date();
  const companyId = (drive.company as any)?._id || drive.company;

  for (const s of students) {
    const result = evaluateStudentEligibility(s as unknown as IStudent, jd);

    if (result.eligible) {
      eligibleCount++;
    } else {
      ineligibleCount++;
      if (result.failedRules.includes('MIN_CGPA')) reasonsBreakdown.cgpaCutoff++;
      if (result.failedRules.includes('BRANCH_RESTRICTION')) reasonsBreakdown.branchMismatch++;
      if (result.failedRules.includes('BACKLOG_RESTRICTION')) reasonsBreakdown.backlogRestriction++;
      if (result.failedRules.includes('GRADUATION_YEAR_MISMATCH')) reasonsBreakdown.graduationYearMismatch++;
    }

    const primaryReason = result.eligible
      ? 'Academic and eligibility criteria verified'
      : result.reasons.join(' • ');

    const statusValue: 'ELIGIBLE' | 'NOT_ELIGIBLE' = result.eligible ? 'ELIGIBLE' : 'NOT_ELIGIBLE';

    bulkOps.push({
      updateOne: {
        filter: { student: s._id, placementDrive: drive._id },
        update: {
          $set: {
            company: companyId,
            isEligible: result.eligible,
            status: statusValue,
            eligibilityReason: primaryReason,
            eligibilityCheckedAt: now,
            failedRules: result.failedRules,
            statusUpdatedAt: now,
          },
          $setOnInsert: {
            appliedAt: now,
            matchScore: 0,
            matchedSkills: [],
            missingSkills: [],
          },
        },
        upsert: true,
      },
    });
  }

  if (bulkOps.length > 0) {
    await Application.bulkWrite(bulkOps);
  }

  // Update Drive eligible & application counters
  drive.applicationCount = students.length;
  drive.eligibleCount = eligibleCount;
  await drive.save();

  // Audit Log in AgentAction
  await AgentAction.create({
    agentName: 'Eligibility Engine',
    actionType: 'BULK_CHECK_ELIGIBILITY',
    reason: `Deterministic evaluation of ${students.length} students against ${drive.title} requirements.`,
    status: 'SUCCESS',
    humanApproved: true,
    affectedEntitiesCount: students.length,
    affectedSummary: `${eligibleCount} eligible candidates verified, ${ineligibleCount} ineligible.`,
    inputData: {
      driveId: drive._id.toString(),
      minCgpa: jd.eligibility?.minCgpa,
      allowedBranches: jd.eligibility?.allowedBranches,
      maxBacklogs: jd.eligibility?.maxBacklogsAllowed,
    },
    outputData: {
      totalChecked: students.length,
      eligibleCount,
      ineligibleCount,
      reasonsBreakdown,
    },
    timestamp: now,
  });

  return {
    driveId: drive._id.toString(),
    driveTitle: drive.title,
    companyName: (drive.company as any)?.name || 'Company',
    totalChecked: students.length,
    eligibleCount,
    ineligibleCount,
    reasonsBreakdown,
  };
}

/**
 * Checks a single student's eligibility against a drive.
 */
export async function checkSingleStudentEligibility(
  studentId: string,
  driveId: string
) {
  await connectToDatabase();

  let student = await Student.findById(studentId).populate('user', 'name email');
  if (!student) {
    student = await Student.findOne({ user: studentId }).populate('user', 'name email');
  }
  if (!student) {
    throw new Error('Student record not found.');
  }

  const drive = await PlacementDrive.findById(driveId).populate<{ jobDescription: IJobDescription }>(
    'jobDescription'
  ).populate<{ company: { name: string } }>('company');

  if (!drive || !drive.jobDescription) {
    throw new Error('Placement drive or job description not found.');
  }

  const jd = drive.jobDescription;
  const result = evaluateStudentEligibility(student, jd);

  return {
    student: {
      id: student._id.toString(),
      name: (student.user as any)?.name || 'Student',
      usn: student.usn,
      branch: student.branch,
      cgpa: student.cgpa,
      activeBacklogs: student.activeBacklogs,
      graduationYear: student.graduationYear,
    },
    drive: {
      id: drive._id.toString(),
      title: drive.title,
      companyName: (drive.company as any)?.name || 'Company',
      role: drive.role,
      packageLpa: drive.packageLpa,
      criteria: jd.eligibility,
    },
    eligibility: result,
  };
}
