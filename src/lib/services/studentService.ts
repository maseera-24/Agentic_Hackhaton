import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import { Student } from '@/models/Student';
import { Application } from '@/models/Application';
import { Interview } from '@/models/Interview';
import { PlacementDrive } from '@/models/PlacementDrive';
import { Company } from '@/models/Company';
import { Room } from '@/models/Room';
import { Panel } from '@/models/Panel';
import { SkillAnalytics } from '@/models/SkillAnalytics';

export async function getStudentDashboardData(userId: string) {
  await connectToDatabase();

  const student = await Student.findOne({ user: new mongoose.Types.ObjectId(userId) })
    .populate('user', 'name email department phoneNumber')
    .lean();

  if (!student) {
    return null;
  }

  const studentId = student._id;

  // 1. Fetch Applications for this student
  const applications = await Application.find({ student: studentId })
    .populate('placementDrive', 'title role packageLpa location status driveDate')
    .populate('company', 'name logoUrl tier')
    .sort({ appliedAt: -1 })
    .lean();

  // 2. Fetch Upcoming Interviews for this student
  const interviews = await Interview.find({ student: studentId })
    .populate('placementDrive', 'role')
    .populate('company', 'name')
    .populate('panel', 'name')
    .populate('room', 'roomNumber building')
    .sort({ interviewDate: 1, startTime: 1 })
    .lean();

  // 3. Fetch Skill Demands / Skill Gaps
  const studentSkillMap = new Map<string, number>();
  student.skills.forEach((s: any) => {
    studentSkillMap.set(s.name.toLowerCase(), s.proficiency);
  });

  const topDemands = await SkillAnalytics.find({}).sort({ demandCount: -1 }).limit(6).lean();

  const skillGaps = topDemands.map((demand: any) => {
    const currentProficiency = studentSkillMap.get(demand.skillName.toLowerCase()) || 0;
    const requiredProficiency = 80; // Standard benchmark
    const gap = Math.max(0, requiredProficiency - currentProficiency);

    return {
      skillName: demand.skillName,
      category: demand.category,
      currentLevel: currentProficiency,
      requiredLevel: requiredProficiency,
      gap,
      demandCount: demand.demandCount,
    };
  });

  // Recommended skills are high-demand skills where the student has >= 25% gap
  const recommendedSkills = skillGaps
    .filter((g) => g.gap >= 20 || g.currentLevel === 0)
    .slice(0, 4)
    .map((g) => ({
      name: g.skillName,
      category: g.category,
      currentProficiency: g.currentLevel,
      recommendedTarget: g.requiredLevel,
      reason: `Required by ${g.demandCount} active/upcoming campus drives`,
    }));

  // Deterministic Placement Readiness Score
  // Formula: CGPA * 5 + verified skills * 3 + projects * 5 + certs * 5 + (zero backlogs ? 15 : 0)
  const cgpaPoints = (student.cgpa / 10) * 45; // Max 45
  const skillsPoints = Math.min(25, student.skills.length * 3); // Max 25
  const projectsPoints = Math.min(15, (student.projects?.length || 0) * 7.5); // Max 15
  const backlogPoints = student.activeBacklogs === 0 ? 15 : 0; // Max 15
  const computedReadinessScore = Math.min(99, Math.round(cgpaPoints + skillsPoints + projectsPoints + backlogPoints));

  return {
    student: {
      id: student._id.toString(),
      name: (student.user as any)?.name || 'Student',
      email: (student.user as any)?.email || '',
      usn: student.usn,
      branch: student.branch,
      cgpa: student.cgpa,
      activeBacklogs: student.activeBacklogs,
      historyOfBacklogs: student.historyOfBacklogs,
      graduationYear: student.graduationYear,
      placementStatus: student.placementStatus,
      placementReadinessScore: computedReadinessScore,
      skills: student.skills,
      projects: student.projects,
      certifications: student.certifications,
    },
    applications: applications.map((app: any) => ({
      id: app._id.toString(),
      companyName: app.company?.name || 'Company',
      role: (app.placementDrive as any)?.role || 'Role',
      packageLpa: (app.placementDrive as any)?.packageLpa || 0,
      status: app.status,
      isEligible: app.isEligible,
      eligibilityReason: app.eligibilityReason,
      matchScore: app.matchScore,
      matchedSkills: app.matchedSkills,
      missingSkills: app.missingSkills,
      appliedAt: app.appliedAt,
    })),
    upcomingInterviews: interviews.map((inv: any) => ({
      id: inv._id.toString(),
      companyName: inv.company?.name || 'Company',
      role: (inv.placementDrive as any)?.role || 'Technical Role',
      roundName: inv.roundName,
      date: inv.interviewDate,
      startTime: inv.startTime,
      endTime: inv.endTime,
      room: inv.room ? `${inv.room.roomNumber} (${inv.room.building})` : 'TBD',
      panelName: inv.panel?.name || 'Panel',
      status: inv.status,
      isException: inv.isException,
      exceptionMessage: inv.exceptionMessage,
    })),
    skillGaps,
    recommendedSkills,
  };
}
