import { connectToDatabase } from '@/lib/db';
import { PlacementDrive, IPlacementDrive } from '@/models/PlacementDrive';
import { JobDescription, IJobDescription } from '@/models/JobDescription';
import { Student, IStudent } from '@/models/Student';
import { Application } from '@/models/Application';
import { AgentAction } from '@/models/AgentAction';
import { calculateCandidateMatch } from './matchingService';

export interface RankedCandidateItem {
  applicationId: string;
  studentId: string;
  name: string;
  email: string;
  usn: string;
  branch: string;
  cgpa: number;
  activeBacklogs: number;
  rank: number;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  scoreBreakdown: {
    skillsScore: number;
    cgpaScore: number;
    projectsScore: number;
    certsScore: number;
  };
  shortlistRecommendation: boolean;
  status: string;
  explanation: string;
}

/**
 * Calculates match scores and ranks all eligible candidates for a drive in descending order.
 */
export async function rankCandidatesForDrive(
  driveId: string,
  officerUserId?: string
): Promise<{
  driveTitle: string;
  totalEligible: number;
  totalRanked: number;
  candidates: RankedCandidateItem[];
}> {
  await connectToDatabase();

  const drive = await PlacementDrive.findById(driveId).populate<{ jobDescription: IJobDescription }>(
    'jobDescription'
  );

  if (!drive || !drive.jobDescription) {
    throw new Error('Placement drive or associated job description not found.');
  }

  const jd = drive.jobDescription;

  // Load all applications for this drive with populated Student details
  const applications = await Application.find({
    placementDrive: drive._id,
    isEligible: true,
  }).populate<{ student: IStudent }>({
    path: 'student',
    populate: { path: 'user', select: 'name email' },
  });

  if (applications.length === 0) {
    throw new Error('No eligible candidates found for this drive. Run eligibility check first.');
  }

  // Calculate match scores
  const evaluatedList = applications.map((app) => {
    const s = app.student as unknown as IStudent & { user?: { name: string; email: string } };
    const match = calculateCandidateMatch(s, jd);

    return {
      appId: app._id,
      studentId: s._id.toString(),
      name: s.user?.name || 'Student Candidate',
      email: s.user?.email || '',
      usn: s.usn,
      branch: s.branch,
      cgpa: s.cgpa,
      activeBacklogs: s.activeBacklogs,
      matchScore: match.matchScore,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      scoreBreakdown: match.scoreBreakdown,
      explanation: match.explanation,
      currentStatus: app.status,
    };
  });

  // Sort descending by matchScore, then by CGPA
  evaluatedList.sort((a, b) => {
    if (b.matchScore !== a.matchScore) {
      return b.matchScore - a.matchScore;
    }
    return b.cgpa - a.cgpa;
  });

  const now = new Date();
  const bulkOps = [];
  const rankedResults: RankedCandidateItem[] = [];

  for (let i = 0; i < evaluatedList.length; i++) {
    const item = evaluatedList[i];
    const rank = i + 1;
    const isRecommended = item.matchScore >= 75 || rank <= 15;

    bulkOps.push({
      updateOne: {
        filter: { _id: item.appId },
        update: {
          $set: {
            rank,
            matchScore: item.matchScore,
            matchedSkills: item.matchedSkills,
            missingSkills: item.missingSkills,
            scoreBreakdown: item.scoreBreakdown,
            shortlistRecommendation: isRecommended,
            explanation: item.explanation,
            statusUpdatedAt: now,
          },
        },
      },
    });

    rankedResults.push({
      applicationId: item.appId.toString(),
      studentId: item.studentId,
      name: item.name,
      email: item.email,
      usn: item.usn,
      branch: item.branch,
      cgpa: item.cgpa,
      activeBacklogs: item.activeBacklogs,
      rank,
      matchScore: item.matchScore,
      matchedSkills: item.matchedSkills,
      missingSkills: item.missingSkills,
      scoreBreakdown: item.scoreBreakdown,
      shortlistRecommendation: isRecommended,
      status: item.currentStatus,
      explanation: item.explanation,
    });
  }

  if (bulkOps.length > 0) {
    await Application.bulkWrite(bulkOps);
  }

  // Audit Log in AgentAction
  await AgentAction.create({
    agentName: 'Candidate Matching & Ranking Engine',
    actionType: 'RANK_CANDIDATES',
    reason: `Calculated match scores and ranked ${rankedResults.length} eligible candidates for ${drive.title}.`,
    status: 'SUCCESS',
    humanApproved: true,
    affectedEntitiesCount: rankedResults.length,
    affectedSummary: `Ranked ${rankedResults.length} eligible candidates (Top score: ${rankedResults[0]?.matchScore || 0}%).`,
    inputData: {
      driveId: drive._id.toString(),
      weights: { skills: 0.4, cgpa: 0.3, projects: 0.2, certs: 0.1 },
    },
    outputData: {
      totalRanked: rankedResults.length,
      topCandidate: rankedResults[0]?.name,
      topScore: rankedResults[0]?.matchScore,
    },
    timestamp: now,
  });

  return {
    driveTitle: drive.title,
    totalEligible: applications.length,
    totalRanked: rankedResults.length,
    candidates: rankedResults,
  };
}
