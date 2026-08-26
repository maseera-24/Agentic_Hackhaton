import { IStudent } from '@/models/Student';
import { IJobDescription } from '@/models/JobDescription';

export interface MatchScoreResult {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  scoreBreakdown: {
    skillsScore: number;
    cgpaScore: number;
    projectsScore: number;
    certsScore: number;
  };
  explanation: string;
}

export interface MatchingWeights {
  skillsWeight: number; // default 0.40
  cgpaWeight: number; // default 0.30
  projectsWeight: number; // default 0.20
  certsWeight: number; // default 0.10
}

const DEFAULT_WEIGHTS: MatchingWeights = {
  skillsWeight: 0.40,
  cgpaWeight: 0.30,
  projectsWeight: 0.20,
  certsWeight: 0.10,
};

/**
 * Normalizes skill names to standard lowercase aliases for fuzzy/accurate matching.
 */
export function normalizeSkill(skill: string): string {
  const s = skill.toLowerCase().trim().replace(/[_\s-]+/g, '');
  if (s === 'js' || s === 'javascript' || s === 'es6') return 'javascript';
  if (s === 'ts' || s === 'typescript') return 'typescript';
  if (s === 'react' || s === 'reactjs' || s === 'reactnative') return 'react';
  if (s === 'next' || s === 'nextjs') return 'next.js';
  if (s === 'node' || s === 'nodejs' || s === 'express' || s === 'expressjs') return 'node.js';
  if (s === 'dsa' || s === 'datastructures' || s === 'algorithms' || s === 'datastructuresandalgorithms') return 'dsa';
  if (s === 'py' || s === 'python' || s === 'python3') return 'python';
  if (s === 'cpp' || s === 'c++') return 'c++';
  if (s === 'java' || s === 'corejava' || s === 'java8') return 'java';
  if (s === 'springboot' || s === 'spring') return 'spring boot';
  if (s === 'mongo' || s === 'mongodb') return 'mongodb';
  if (s === 'postgres' || s === 'postgresql' || s === 'psql') return 'postgresql';
  if (s === 'sql' || s === 'mysql') return 'sql';
  if (s === 'aws' || s === 'amazonwebservices') return 'aws';
  if (s === 'k8s' || s === 'kubernetes') return 'kubernetes';
  if (s === 'docker' || s === 'containerization') return 'docker';
  if (s === 'ml' || s === 'machinelearning' || s === 'scikitlearn') return 'machine learning';
  if (s === 'dl' || s === 'deeplearning' || s === 'pytorch' || s === 'tensorflow') return 'deep learning';
  if (s === 'embeddedc' || s === 'embedded') return 'embedded c';
  if (s === 'systemdesign' || s === 'highleveldesign') return 'system design';
  return s;
}

/**
 * Calculates a deterministic match score (0-100) between a student and a job description.
 */
export function calculateCandidateMatch(
  student: IStudent,
  jd: IJobDescription,
  weights: MatchingWeights = DEFAULT_WEIGHTS
): MatchScoreResult {
  const studentSkillNormMap = new Map<string, number>();
  (student.skills || []).forEach((sk) => {
    studentSkillNormMap.set(normalizeSkill(sk.name), sk.proficiency || 75);
  });

  const requiredSkills = jd.requiredSkills || [];
  const preferredSkills = jd.preferredSkills || [];

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  let requiredMatchedCount = 0;
  let requiredProficiencySum = 0;

  requiredSkills.forEach((reqSkill) => {
    const norm = normalizeSkill(reqSkill);
    if (studentSkillNormMap.has(norm)) {
      matchedSkills.push(reqSkill);
      requiredMatchedCount++;
      requiredProficiencySum += studentSkillNormMap.get(norm) || 75;
    } else {
      missingSkills.push(reqSkill);
    }
  });

  let preferredMatchedCount = 0;
  preferredSkills.forEach((prefSkill) => {
    const norm = normalizeSkill(prefSkill);
    if (studentSkillNormMap.has(norm)) {
      if (!matchedSkills.includes(prefSkill)) {
        matchedSkills.push(prefSkill);
      }
      preferredMatchedCount++;
    }
  });

  // 1. Skill Score Component (0 - 100)
  const reqCoverageRatio = requiredSkills.length > 0 ? requiredMatchedCount / requiredSkills.length : 1;
  const avgProficiency = requiredMatchedCount > 0 ? requiredProficiencySum / requiredMatchedCount : 50;
  const prefBonus = preferredSkills.length > 0 ? (preferredMatchedCount / preferredSkills.length) * 15 : 5;
  const skillsScore = Math.min(100, Math.round(reqCoverageRatio * 75 + (avgProficiency / 100) * 15 + prefBonus));

  // 2. CGPA Score Component (0 - 100)
  const cgpaScore = Math.min(100, Math.round((student.cgpa / 10.0) * 100));

  // 3. Projects Relevance Component (0 - 100)
  let projectsScore = 60; // base score for having completed capstone
  if (student.projects && student.projects.length > 0) {
    let techMatchCount = 0;
    student.projects.forEach((proj) => {
      (proj.technologies || []).forEach((tech) => {
        const norm = normalizeSkill(tech);
        if (requiredSkills.some((r) => normalizeSkill(r) === norm) || preferredSkills.some((p) => normalizeSkill(p) === norm)) {
          techMatchCount++;
        }
      });
    });
    projectsScore = Math.min(100, 60 + techMatchCount * 12 + student.projects.length * 8);
  }

  // 4. Certifications Relevance Component (0 - 100)
  let certsScore = 50; // baseline
  if (student.certifications && student.certifications.length > 0) {
    certsScore = Math.min(100, 50 + student.certifications.length * 25);
  }

  // Final Weighted Calculation
  const rawFinalScore =
    skillsScore * weights.skillsWeight +
    cgpaScore * weights.cgpaWeight +
    projectsScore * weights.projectsWeight +
    certsScore * weights.certsWeight;

  const matchScore = parseFloat(rawFinalScore.toFixed(1));

  // Formulate human-readable explanation
  const explanation = `${studentSkillNormMap.size} verified skills (${requiredMatchedCount}/${requiredSkills.length} required matched), CGPA ${student.cgpa.toFixed(2)}, and ${student.projects?.length || 0} project portfolio match.`;

  return {
    matchScore,
    matchedSkills,
    missingSkills,
    scoreBreakdown: {
      skillsScore,
      cgpaScore,
      projectsScore,
      certsScore,
    },
    explanation,
  };
}
