import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Company } from '@/models/Company';
import { JobDescription } from '@/models/JobDescription';
import { PlacementDrive } from '@/models/PlacementDrive';
import { AgentAction } from '@/models/AgentAction';

const createDriveSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  role: z.string().min(1, 'Role title is required'),
  packageLpa: z.number().min(0, 'Package must be a positive number'),
  location: z.string().min(1, 'Location is required'),
  jobType: z.enum(['FULL_TIME', 'INTERN_TO_FTE', 'INTERNSHIP']).default('FULL_TIME'),
  minimumCgpa: z.number().min(0).max(10),
  allowedBranches: z.array(z.string()).min(1, 'At least one branch must be allowed'),
  maxBacklogs: z.number().min(0).default(0),
  graduationYear: z.number().default(2026),
  requiredSkills: z.array(z.string()).min(1, 'At least one required skill must be specified'),
  preferredSkills: z.array(z.string()).default([]),
  interviewProcess: z.array(z.string()).default(['Online Assessment', 'Technical Interview', 'HR Round']),
  otherEligibilityCriteria: z.array(z.string()).default([]),
  applicationDeadline: z.string().optional(),
  driveDate: z.string().optional(),
  rawText: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    // 1. RBAC Verification
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parseResult = createDriveSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error.issues?.[0]?.message || 'Invalid drive creation parameters',
        },
        { status: 400 }
      );
    }

    const data = parseResult.data;
    await connectToDatabase();

    // 2. Company Lookup or Upsert (Reuse if exists, normalize name)
    const normalizedName = data.companyName.trim();
    const code = normalizedName.toUpperCase().replace(/[^A-Z0-9]/g, '_').substring(0, 20);

    let company = await Company.findOne({
      $or: [
        { name: { $regex: new RegExp(`^${normalizedName}$`, 'i') } },
        { code },
      ],
    });

    if (!company) {
      company = await Company.create({
        name: normalizedName,
        code,
        industry: 'Enterprise Software & Cloud Systems',
        website: `https://${code.toLowerCase().replace(/_/g, '')}.com`,
        tier: data.packageLpa >= 15 ? 'TIER_1' : 'TIER_2',
        description: `Campus hiring partner for ${normalizedName}.`,
        headquarters: data.location.split(',')[0]?.trim() || 'Bengaluru, India',
        contactEmail: `campus@${code.toLowerCase().replace(/_/g, '')}.com`,
      });
    }

    // 3. Create JobDescription document
    const jobDescription = await JobDescription.create({
      company: company._id,
      title: `${company.name} — ${data.role}`,
      role: data.role,
      packageLpa: data.packageLpa,
      location: data.location,
      jobType: data.jobType,
      eligibility: {
        minCgpa: data.minimumCgpa,
        allowedBranches: data.allowedBranches,
        maxBacklogsAllowed: data.maxBacklogs,
        graduationYear: data.graduationYear,
        otherCriteria: data.otherEligibilityCriteria,
      },
      requiredSkills: data.requiredSkills,
      preferredSkills: data.preferredSkills,
      interviewRounds: data.interviewProcess,
      rawText: data.rawText,
      extractedByAgent: true,
    });

    // 4. Create PlacementDrive document
    const deadline = data.applicationDeadline
      ? new Date(data.applicationDeadline)
      : new Date(Date.now() + 7 * 86400000); // 7 days from now

    const driveDate = data.driveDate
      ? new Date(data.driveDate)
      : new Date(Date.now() + 10 * 86400000); // 10 days from now

    const stages = data.interviewProcess.map((roundName, index) => ({
      name: roundName,
      order: index + 1,
      scheduledDate: new Date(driveDate.getTime() + index * 86400000),
      status: 'PENDING' as const,
    }));

    const drive = await PlacementDrive.create({
      company: company._id,
      jobDescription: jobDescription._id,
      title: `${company.name} — Campus ${data.role} Drive ${data.graduationYear}`,
      role: data.role,
      packageLpa: data.packageLpa,
      location: data.location,
      status: 'ACTIVE',
      stages,
      applicationDeadline: deadline,
      driveDate,
      applicationCount: 0,
      eligibleCount: 0,
      shortlistedCount: 0,
      interviewScheduledCount: 0,
      selectedCount: 0,
    });

    // 5. Audit Log in AgentAction
    await AgentAction.create({
      agentName: 'JD Analysis Service',
      actionType: 'PARSE_JD_AND_CREATE_DRIVE',
      reason: `Officer approved Gemini extracted requirements for ${company.name} (${data.role}).`,
      inputData: {
        company: company.name,
        role: data.role,
        packageLpa: data.packageLpa,
        minCgpa: data.minimumCgpa,
      },
      outputData: {
        driveId: drive._id.toString(),
        jobDescriptionId: jobDescription._id.toString(),
      },
      status: 'SUCCESS',
      humanApproved: true,
      affectedEntitiesCount: 1,
      affectedSummary: `Drive created for ${company.name} at ₹${data.packageLpa} LPA.`,
      timestamp: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: `Placement drive for ${company.name} successfully created!`,
      drive: {
        id: drive._id.toString(),
        title: drive.title,
        companyName: company.name,
        role: drive.role,
        packageLpa: drive.packageLpa,
        location: drive.location,
        status: drive.status,
        deadline: drive.applicationDeadline,
        driveDate: drive.driveDate,
      },
    });
  } catch (error: unknown) {
    console.error('Drive creation error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create placement drive.',
      },
      { status: 500 }
    );
  }
}
