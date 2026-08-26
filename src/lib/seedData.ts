import { connectToDatabase } from '@/lib/db';
import { User } from '@/models/User';
import { Student } from '@/models/Student';
import { Company } from '@/models/Company';
import { JobDescription } from '@/models/JobDescription';
import { PlacementDrive } from '@/models/PlacementDrive';
import { Application } from '@/models/Application';
import { Panel } from '@/models/Panel';
import { Room } from '@/models/Room';
import { Interview } from '@/models/Interview';
import { Approval } from '@/models/Approval';
import { AgentAction } from '@/models/AgentAction';
import { Notification } from '@/models/Notification';
import { SkillAnalytics } from '@/models/SkillAnalytics';

const INDIAN_STUDENT_NAMES = [
  { name: 'Aarav Sharma', branch: 'Computer Science and Engineering', cgpa: 8.85, backlogs: 0, skills: ['DSA', 'React', 'Node.js', 'MongoDB', 'Docker', 'AWS'] },
  { name: 'Ananya Verma', branch: 'Information Science and Engineering', cgpa: 9.12, backlogs: 0, skills: ['Python', 'PyTorch', 'Machine Learning', 'SQL', 'Next.js'] },
  { name: 'Rohit Kumar', branch: 'Electronics and Communication Engineering', cgpa: 7.42, backlogs: 0, skills: ['Embedded C', 'IoT', 'Python', 'ARM Architecture'] },
  { name: 'Sneha Patel', branch: 'Computer Science and Engineering', cgpa: 8.45, backlogs: 0, skills: ['Java', 'Spring Boot', 'Kafka', 'MySQL', 'Kubernetes'] },
  { name: 'Vikram Aditya', branch: 'Mechanical Engineering', cgpa: 6.95, backlogs: 1, skills: ['CAD', 'SolidWorks', 'MATLAB', 'Python'] },
  { name: 'Tanvi Deshmukh', branch: 'Computer Science and Engineering', cgpa: 9.45, backlogs: 0, skills: ['DSA', 'System Design', 'Go', 'Distributed Systems', 'PostgreSQL'] },
  { name: 'Rahul Sundaram', branch: 'Information Science and Engineering', cgpa: 8.10, backlogs: 0, skills: ['React', 'TypeScript', 'Tailwind', 'GraphQL', 'Node.js'] },
  { name: 'Priya Nambiar', branch: 'Artificial Intelligence and Data Science', cgpa: 8.90, backlogs: 0, skills: ['Deep Learning', 'Computer Vision', 'PyTorch', 'Python', 'MLOps'] },
  { name: 'Siddharth Rao', branch: 'Electronics and Communication Engineering', cgpa: 7.80, backlogs: 0, skills: ['Verilog', 'VLSI', 'C++', 'Embedded Systems'] },
  { name: 'Meera Kulkarni', branch: 'Computer Science and Engineering', cgpa: 8.65, backlogs: 0, skills: ['Java', 'Microservices', 'Docker', 'GCP', 'Spring Cloud'] },
  { name: 'Arjun Nair', branch: 'Computer Science and Engineering', cgpa: 7.95, backlogs: 0, skills: ['Full Stack', 'Next.js', 'Node.js', 'MongoDB', 'Redis'] },
  { name: 'Riya Sen', branch: 'Information Science and Engineering', cgpa: 8.35, backlogs: 0, skills: ['Python', 'Django', 'PostgreSQL', 'AWS', 'DSA'] },
  { name: 'Aditya Hegde', branch: 'Computer Science and Engineering', cgpa: 9.30, backlogs: 0, skills: ['Rust', 'Distributed Systems', 'C++', 'Linux Kernel', 'DSA'] },
  { name: 'Pooja Iyer', branch: 'Artificial Intelligence and Data Science', cgpa: 8.55, backlogs: 0, skills: ['NLP', 'Transformers', 'Python', 'FastAPI', 'HuggingFace'] },
  { name: 'Karthik Raja', branch: 'Electrical and Electronics Engineering', cgpa: 7.20, backlogs: 0, skills: ['Power Systems', 'MATLAB', 'PLC', 'C Programming'] },
  { name: 'Neha Chawla', branch: 'Computer Science and Engineering', cgpa: 8.70, backlogs: 0, skills: ['Cybersecurity', 'Network Security', 'Python', 'Linux', 'Cryptography'] },
  { name: 'Varun Joshi', branch: 'Information Science and Engineering', cgpa: 7.65, backlogs: 0, skills: ['Angular', 'TypeScript', 'Node.js', 'MySQL'] },
  { name: 'Shreya Bhat', branch: 'Computer Science and Engineering', cgpa: 9.05, backlogs: 0, skills: ['DSA', 'React Native', 'Mobile Dev', 'Firebase', 'TypeScript'] },
  { name: 'Manoj Reddy', branch: 'Mechanical Engineering', cgpa: 7.15, backlogs: 0, skills: ['Thermodynamics', 'AutoCAD', 'Ansys', 'Python'] },
  { name: 'Divya Menachery', branch: 'Electronics and Communication Engineering', cgpa: 8.25, backlogs: 0, skills: ['DSP', 'Signal Processing', 'MATLAB', 'C++'] },
  { name: 'Harish Babu', branch: 'Computer Science and Engineering', cgpa: 7.50, backlogs: 0, skills: ['PHP', 'Laravel', 'Vue.js', 'MySQL', 'Docker'] },
  { name: 'Ishita Ganguly', branch: 'Information Science and Engineering', cgpa: 8.95, backlogs: 0, skills: ['Cloud Architecture', 'AWS', 'Terraform', 'Go', 'Kubernetes'] },
  { name: 'Nikhil Saxena', branch: 'Computer Science and Engineering', cgpa: 8.15, backlogs: 0, skills: ['Java', 'Android SDK', 'Kotlin', 'REST APIs', 'SQLite'] },
  { name: 'Anjali Menon', branch: 'Artificial Intelligence and Data Science', cgpa: 9.20, backlogs: 0, skills: ['Data Analysis', 'Pandas', 'Tableau', 'SQL', 'Scikit-Learn'] },
  { name: 'Rishabh Dwivedi', branch: 'Computer Science and Engineering', cgpa: 7.85, backlogs: 0, skills: ['DevOps', 'Jenkins', 'Docker', 'Linux', 'Bash', 'AWS'] },
  { name: 'Kavya Suresh', branch: 'Information Science and Engineering', cgpa: 8.60, backlogs: 0, skills: ['DSA', 'C++', 'Competitive Programming', 'SQL'] },
  { name: 'Pranav Murthy', branch: 'Electronics and Communication Engineering', cgpa: 7.90, backlogs: 0, skills: ['Robotics', 'ROS', 'C++', 'Python', 'Sensors'] },
  { name: 'Swati Agarwal', branch: 'Computer Science and Engineering', cgpa: 8.75, backlogs: 0, skills: ['React', 'Next.js', 'Node.js', 'PostgreSQL', 'GraphQL'] },
  { name: 'Rohan Pillai', branch: 'Mechanical Engineering', cgpa: 6.80, backlogs: 1, skills: ['CAD', 'Mechatronics', 'Arduino', 'Python'] },
  { name: 'Bhavana Shastri', branch: 'Information Science and Engineering', cgpa: 9.00, backlogs: 0, skills: ['Machine Learning', 'Python', 'BigQuery', 'TensorFlow'] },
  { name: 'Deepak Mishra', branch: 'Electrical and Electronics Engineering', cgpa: 7.40, backlogs: 0, skills: ['Power Electronics', 'Simulink', 'C', 'IoT'] },
  { name: 'Rashmi Gowda', branch: 'Computer Science and Engineering', cgpa: 8.40, backlogs: 0, skills: ['Frontend', 'UI/UX Design', 'Figma', 'React', 'Tailwind'] },
  { name: 'Sandeep Varma', branch: 'Computer Science and Engineering', cgpa: 8.05, backlogs: 0, skills: ['Backend', 'Spring Boot', 'Kafka', 'PostgreSQL', 'Redis'] },
  { name: 'Sangeetha Rao', branch: 'Information Science and Engineering', cgpa: 8.80, backlogs: 0, skills: ['Data Engineering', 'Spark', 'Hadoop', 'SQL', 'Python'] },
  { name: 'Vijay Anand', branch: 'Electronics and Communication Engineering', cgpa: 7.30, backlogs: 0, skills: ['Microcontrollers', 'C', 'PCB Design', 'KiCAD'] },
  { name: 'Preeti Roy', branch: 'Computer Science and Engineering', cgpa: 9.10, backlogs: 0, skills: ['DSA', 'Python', 'FastAPI', 'MongoDB', 'Docker'] },
  { name: 'Abhishek Tripathi', branch: 'Computer Science and Engineering', cgpa: 7.70, backlogs: 0, skills: ['Web Development', 'MERN Stack', 'Redux', 'AWS'] },
  { name: 'Sunita Nayak', branch: 'Artificial Intelligence and Data Science', cgpa: 8.50, backlogs: 0, skills: ['Statistical Modeling', 'R', 'Python', 'PowerBI'] },
  { name: 'Tarun Kaushik', branch: 'Information Science and Engineering', cgpa: 8.20, backlogs: 0, skills: ['Blockchain', 'Solidity', 'Web3.js', 'Ethereum', 'Node.js'] },
  { name: 'Lakshmi Prasad', branch: 'Computer Science and Engineering', cgpa: 8.90, backlogs: 0, skills: ['Java', 'Algorithms', 'Distributed Caching', 'PostgreSQL'] },
  { name: 'Gaurav Dutta', branch: 'Electronics and Communication Engineering', cgpa: 7.60, backlogs: 0, skills: ['Wireless Comms', '5G Standards', 'Python', 'C++'] },
  { name: 'Shruti Hegde', branch: 'Computer Science and Engineering', cgpa: 9.25, backlogs: 0, skills: ['DSA', 'System Architecture', 'Go', 'Kubernetes', 'gRPC'] },
  { name: 'Alok Pandey', branch: 'Mechanical Engineering', cgpa: 7.00, backlogs: 0, skills: ['Manufacturing', 'Finite Element Method', 'Python'] },
  { name: 'Lavanya Sridhar', branch: 'Information Science and Engineering', cgpa: 8.65, backlogs: 0, skills: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Jest'] },
  { name: 'Rajesh Naidu', branch: 'Electrical and Electronics Engineering', cgpa: 6.90, backlogs: 1, skills: ['Control Systems', 'C', 'Embedded C'] },
  { name: 'Payal Somani', branch: 'Computer Science and Engineering', cgpa: 8.55, backlogs: 0, skills: ['DSA', 'Python', 'Django REST', 'Redis', 'Docker'] },
  { name: 'Chirag Sethi', branch: 'Artificial Intelligence and Data Science', cgpa: 8.85, backlogs: 0, skills: ['Reinforcement Learning', 'PyTorch', 'Python', 'Gym'] },
  { name: 'Komal Gupta', branch: 'Information Science and Engineering', cgpa: 8.30, backlogs: 0, skills: ['Frontend', 'Vue.js', 'Nuxt.js', 'Tailwind', 'JavaScript'] },
  { name: 'Mohit Saini', branch: 'Computer Science and Engineering', cgpa: 7.75, backlogs: 0, skills: ['DevOps', 'CI/CD', 'GitLab', 'Terraform', 'AWS'] },
  { name: 'Aarti Kulkarni', branch: 'Computer Science and Engineering', cgpa: 9.15, backlogs: 0, skills: ['DSA', 'Java', 'Distributed Systems', 'Kafka', 'SQL'] },
  { name: 'Suraj Chauhan', branch: 'Electronics and Communication Engineering', cgpa: 7.45, backlogs: 0, skills: ['Embedded Linux', 'Kernel Modules', 'C', 'Yocto'] },
  { name: 'Nandini Das', branch: 'Information Science and Engineering', cgpa: 8.70, backlogs: 0, skills: ['Cloud Security', 'AWS', 'Python', 'IAM Policies'] },
];

export async function executeMasterSeed() {
  await connectToDatabase();

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Student.deleteMany({}),
    Company.deleteMany({}),
    JobDescription.deleteMany({}),
    PlacementDrive.deleteMany({}),
    Application.deleteMany({}),
    Panel.deleteMany({}),
    Room.deleteMany({}),
    Interview.deleteMany({}),
    Approval.deleteMany({}),
    AgentAction.deleteMany({}),
    Notification.deleteMany({}),
    SkillAnalytics.deleteMany({}),
  ]);

  // 1. Placement Officers
  const officer1 = await User.create({
    email: 'officer@college.edu',
    name: 'Dr. Arunachalam Ramanathan',
    role: 'OFFICER',
    department: 'Training & Placement Division',
    phoneNumber: '+91 98765 43210',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    isActive: true,
  });

  await User.create({
    email: 'priya.placement@college.edu',
    name: 'Prof. Priya Sundaram',
    role: 'OFFICER',
    department: 'Corporate Relations & Career Services',
    phoneNumber: '+91 98765 43211',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    isActive: true,
  });

  // 2. 52 Students
  const createdStudents = [];
  for (let i = 0; i < INDIAN_STUDENT_NAMES.length; i++) {
    const s = INDIAN_STUDENT_NAMES[i];
    const emailPrefix = i === 0 ? 'student' : s.name.toLowerCase().replace(/\s+/g, '.');
    const email = `${emailPrefix}@college.edu`;
    const usn = `1RV22${s.branch.includes('Computer') ? 'CS' : s.branch.includes('Information') ? 'IS' : s.branch.includes('Electronics') ? 'EC' : s.branch.includes('Mechanical') ? 'ME' : s.branch.includes('Artificial') ? 'AI' : 'EE'}${String(i + 1).padStart(3, '0')}`;

    const user = await User.create({
      email,
      name: s.name,
      role: 'STUDENT',
      department: s.branch,
      phoneNumber: `+91 91234 ${String(50000 + i).padStart(5, '0')}`,
      isActive: true,
    });

    const skillObjects = s.skills.map((skillName) => {
      let category: 'Programming' | 'Framework' | 'Database' | 'Cloud' | 'Core' | 'Other' = 'Core';
      if (['Python', 'Java', 'C++', 'Go', 'Rust', 'C', 'JavaScript', 'TypeScript'].includes(skillName)) category = 'Programming';
      else if (['React', 'Next.js', 'Spring Boot', 'Node.js', 'Express', 'Django', 'FastAPI', 'Vue.js'].includes(skillName)) category = 'Framework';
      else if (['MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'SQL'].includes(skillName)) category = 'Database';
      else if (['AWS', 'Docker', 'Kubernetes', 'GCP', 'Terraform', 'CI/CD'].includes(skillName)) category = 'Cloud';

      return {
        name: skillName,
        category,
        proficiency: Math.floor(65 + Math.random() * 30),
      };
    });

    const readinessScore = Math.min(
      98,
      Math.floor(s.cgpa * 8.5 + (s.backlogs === 0 ? 10 : 0) + skillObjects.length * 1.5)
    );

    const student = await Student.create({
      user: user._id,
      usn,
      branch: s.branch,
      cgpa: s.cgpa,
      activeBacklogs: s.backlogs,
      historyOfBacklogs: s.backlogs > 0 ? s.backlogs : (Math.random() < 0.1 ? 1 : 0),
      graduationYear: 2026,
      skills: skillObjects,
      projects: [
        {
          title: `Autonomous ${skillObjects[0]?.name || 'Systems'} Orchestration`,
          description: 'High-performance scalable architecture with automated integration pipelines.',
          technologies: s.skills.slice(0, 3),
        },
      ],
      certifications: [
        {
          title: `${skillObjects[0]?.name || 'Cloud'} Certified Associate`,
          issuer: 'Global Tech Institute',
          year: 2025,
        },
      ],
      placementReadinessScore: readinessScore,
      placementStatus: 'UNPLACED',
    });

    createdStudents.push({ user, student });
  }

  // 3. 5 Companies
  const companies = await Company.create([
    {
      name: 'TechNova Solutions',
      code: 'TECHNOVA',
      industry: 'Enterprise Cloud & AI Systems',
      website: 'https://technova.ai',
      tier: 'TIER_1',
      description: 'Global leader in generative AI orchestration and enterprise distributed cloud infrastructure.',
      headquarters: 'Bengaluru, India',
      contactEmail: 'campus.talent@technova.ai',
    },
    {
      name: 'FinEdge Global',
      code: 'FINEDGE',
      industry: 'Quantitative FinTech & High-Frequency Trading',
      website: 'https://finedgeglobal.com',
      tier: 'TIER_1',
      description: 'Ultra-low-latency financial algorithms, double-entry ledgers, and secure transaction architectures.',
      headquarters: 'Mumbai, India',
      contactEmail: 'careers@finedgeglobal.com',
    },
    {
      name: 'DataBridge Analytics',
      code: 'DATABRIDGE',
      industry: 'Big Data & Predictive Intelligence',
      website: 'https://databridge.io',
      tier: 'TIER_1',
      description: 'Real-time telemetry pipelines and deep learning analytics for global Fortune 500 corporations.',
      headquarters: 'Hyderabad, India',
      contactEmail: 'campus@databridge.io',
    },
    {
      name: 'CloudScale Systems',
      code: 'CLOUDSCALE',
      industry: 'DevOps & Site Reliability Platforms',
      website: 'https://cloudscale.dev',
      tier: 'TIER_2',
      description: 'Next-generation Kubernetes orchestration and multi-cloud serverless acceleration.',
      headquarters: 'Pune, India',
      contactEmail: 'recruiting@cloudscale.dev',
    },
    {
      name: 'NexaHealth Technologies',
      code: 'NEXAHEALTH',
      industry: 'Digital Healthcare & Embedded IoT',
      website: 'https://nexahealth.org',
      tier: 'TIER_2',
      description: 'Wearable bio-telemetry sensors and AI diagnostics software for smart clinical care.',
      headquarters: 'Chennai, India',
      contactEmail: 'hr@nexahealth.org',
    },
  ]);

  // 4. Job Descriptions & Placement Drives
  const jds = await Promise.all([
    JobDescription.create({
      company: companies[0]._id,
      title: 'Full Stack Software Development Engineer',
      role: 'Software Development Engineer - I',
      packageLpa: 18.5,
      location: 'Bengaluru, India (Hybrid)',
      jobType: 'FULL_TIME',
      eligibility: {
        minCgpa: 7.5,
        allowedBranches: ['Computer Science and Engineering', 'Information Science and Engineering', 'Artificial Intelligence and Data Science'],
        maxBacklogsAllowed: 0,
        graduationYear: 2026,
      },
      requiredSkills: ['DSA', 'React', 'Node.js', 'MongoDB', 'Docker'],
      preferredSkills: ['AWS', 'TypeScript', 'Kubernetes'],
      interviewRounds: ['Online Assessment', 'Technical Round 1', 'Technical Round 2', 'HR & Cultural Fit'],
      extractedByAgent: true,
    }),
    JobDescription.create({
      company: companies[1]._id,
      title: 'Quantitative FinTech Software Engineer',
      role: 'Member of Technical Staff - FinTech',
      packageLpa: 24.0,
      location: 'Mumbai, India (On-site)',
      jobType: 'FULL_TIME',
      eligibility: {
        minCgpa: 8.0,
        allowedBranches: ['Computer Science and Engineering', 'Information Science and Engineering', 'Electronics and Communication Engineering'],
        maxBacklogsAllowed: 0,
        graduationYear: 2026,
      },
      requiredSkills: ['DSA', 'Java', 'C++', 'Distributed Systems', 'SQL'],
      preferredSkills: ['Kafka', 'Redis', 'Spring Boot'],
      interviewRounds: ['Coding Challenge', 'System Design', 'Core Algorithmic Round', 'Director Round'],
      extractedByAgent: true,
    }),
    JobDescription.create({
      company: companies[2]._id,
      title: 'Applied AI & Data Scientist',
      role: 'Associate Machine Learning Engineer',
      packageLpa: 16.0,
      location: 'Hyderabad, India (Hybrid)',
      jobType: 'FULL_TIME',
      eligibility: {
        minCgpa: 7.5,
        allowedBranches: ['Computer Science and Engineering', 'Information Science and Engineering', 'Artificial Intelligence and Data Science'],
        maxBacklogsAllowed: 0,
        graduationYear: 2026,
      },
      requiredSkills: ['Python', 'PyTorch', 'Machine Learning', 'SQL'],
      preferredSkills: ['NLP', 'Transformers', 'FastAPI'],
      interviewRounds: ['ML Assessment', 'Deep Learning Architecture', 'Behavioral'],
      extractedByAgent: true,
    }),
    JobDescription.create({
      company: companies[3]._id,
      title: 'Cloud Infrastructure & SRE Engineer',
      role: 'Cloud Platform Engineer',
      packageLpa: 12.5,
      location: 'Pune, India',
      jobType: 'FULL_TIME',
      eligibility: {
        minCgpa: 7.0,
        allowedBranches: ['Computer Science and Engineering', 'Information Science and Engineering', 'Electronics and Communication Engineering'],
        maxBacklogsAllowed: 0,
        graduationYear: 2026,
      },
      requiredSkills: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'Python'],
      preferredSkills: ['Terraform', 'CI/CD'],
      interviewRounds: ['Hands-on Lab Test', 'Platform Architecture', 'HR'],
      extractedByAgent: true,
    }),
    JobDescription.create({
      company: companies[4]._id,
      title: 'Embedded Systems & Firmware Engineer',
      role: 'IoT Firmware Engineer',
      packageLpa: 10.0,
      location: 'Chennai, India',
      jobType: 'FULL_TIME',
      eligibility: {
        minCgpa: 7.0,
        allowedBranches: ['Electronics and Communication Engineering', 'Electrical and Electronics Engineering', 'Mechanical Engineering'],
        maxBacklogsAllowed: 0,
        graduationYear: 2026,
      },
      requiredSkills: ['Embedded C', 'IoT', 'Microcontrollers', 'C++'],
      preferredSkills: ['RTOS', 'PCB Design'],
      interviewRounds: ['Hardware Simulation', 'Embedded Coding', 'Managerial'],
      extractedByAgent: true,
    }),
  ]);

  const drives = await Promise.all([
    PlacementDrive.create({
      company: companies[0]._id,
      jobDescription: jds[0]._id,
      title: 'TechNova Solutions — Campus SDE Drive 2026',
      role: 'Software Development Engineer - I',
      packageLpa: 18.5,
      location: 'Bengaluru, India',
      status: 'ACTIVE',
      applicationDeadline: new Date(Date.now() + 5 * 86400000),
      driveDate: new Date(Date.now() + 1 * 86400000),
      applicationCount: 42,
      eligibleCount: 36,
      shortlistedCount: 20,
      interviewScheduledCount: 16,
      selectedCount: 0,
    }),
    PlacementDrive.create({
      company: companies[1]._id,
      jobDescription: jds[1]._id,
      title: 'FinEdge Global — Quant Systems Drive',
      role: 'Member of Technical Staff - FinTech',
      packageLpa: 24.0,
      location: 'Mumbai, India',
      status: 'ACTIVE',
      applicationDeadline: new Date(Date.now() + 3 * 86400000),
      driveDate: new Date(Date.now() + 4 * 86400000),
      applicationCount: 38,
      eligibleCount: 28,
      shortlistedCount: 12,
      interviewScheduledCount: 8,
      selectedCount: 0,
    }),
    PlacementDrive.create({
      company: companies[2]._id,
      jobDescription: jds[2]._id,
      title: 'DataBridge Analytics — Applied AI Recruitment',
      role: 'Associate Machine Learning Engineer',
      packageLpa: 16.0,
      location: 'Hyderabad, India',
      status: 'ACTIVE',
      applicationDeadline: new Date(Date.now() + 7 * 86400000),
      driveDate: new Date(Date.now() + 8 * 86400000),
      applicationCount: 35,
      eligibleCount: 30,
      shortlistedCount: 15,
      interviewScheduledCount: 10,
      selectedCount: 0,
    }),
    PlacementDrive.create({
      company: companies[3]._id,
      jobDescription: jds[3]._id,
      title: 'CloudScale Systems — DevOps & Cloud Hiring',
      role: 'Cloud Platform Engineer',
      packageLpa: 12.5,
      location: 'Pune, India',
      status: 'ACTIVE',
      applicationDeadline: new Date(Date.now() + 10 * 86400000),
      driveDate: new Date(Date.now() + 12 * 86400000),
      applicationCount: 45,
      eligibleCount: 40,
      shortlistedCount: 22,
      interviewScheduledCount: 12,
      selectedCount: 0,
    }),
    PlacementDrive.create({
      company: companies[4]._id,
      jobDescription: jds[4]._id,
      title: 'NexaHealth — Embedded IoT & Diagnostics Drive',
      role: 'IoT Firmware Engineer',
      packageLpa: 10.0,
      location: 'Chennai, India',
      status: 'UPCOMING',
      applicationDeadline: new Date(Date.now() + 14 * 86400000),
      driveDate: new Date(Date.now() + 16 * 86400000),
      applicationCount: 20,
      eligibleCount: 18,
      shortlistedCount: 0,
      interviewScheduledCount: 0,
      selectedCount: 0,
    }),
  ]);

  // 5. Applications
  for (let i = 0; i < createdStudents.length; i++) {
    const s = createdStudents[i].student;

    if (['Computer Science and Engineering', 'Information Science and Engineering', 'Artificial Intelligence and Data Science'].includes(s.branch)) {
      const isEligible = s.cgpa >= 7.5 && s.activeBacklogs === 0;
      await Application.create({
        student: s._id,
        placementDrive: drives[0]._id,
        company: companies[0]._id,
        status: i === 0 ? 'INTERVIEW_SCHEDULED' : i < 15 ? 'SHORTLISTED' : isEligible ? 'ELIGIBLE' : 'NOT_ELIGIBLE',
        isEligible,
        eligibilityReason: isEligible ? 'CGPA and branch criteria met' : 'CGPA below 7.5 threshold',
        matchScore: Math.floor(70 + Math.random() * 25),
        matchedSkills: ['DSA', 'React', 'Node.js'],
        missingSkills: s.cgpa < 8.0 ? ['Docker', 'AWS'] : [],
      });
    }

    if (s.cgpa >= 7.5 && ['Computer Science and Engineering', 'Information Science and Engineering', 'Electronics and Communication Engineering'].includes(s.branch)) {
      const isEligible = s.cgpa >= 8.0 && s.activeBacklogs === 0;
      await Application.create({
        student: s._id,
        placementDrive: drives[1]._id,
        company: companies[1]._id,
        status: i === 1 ? 'INTERVIEW_SCHEDULED' : i < 10 ? 'ASSESSMENT' : isEligible ? 'ELIGIBLE' : 'NOT_ELIGIBLE',
        isEligible,
        eligibilityReason: isEligible ? 'CGPA >= 8.0 and no active backlogs' : 'CGPA 7.5-7.9 below 8.0 requirement',
        matchScore: Math.floor(65 + Math.random() * 30),
        matchedSkills: ['DSA', 'Java', 'SQL'],
        missingSkills: ['Kafka', 'Distributed Systems'],
      });
    }

    if (['Computer Science and Engineering', 'Information Science and Engineering', 'Artificial Intelligence and Data Science'].includes(s.branch) && i % 2 === 0) {
      const isEligible = s.cgpa >= 7.5;
      await Application.create({
        student: s._id,
        placementDrive: drives[2]._id,
        company: companies[2]._id,
        status: i === 0 ? 'INTERVIEW_SCHEDULED' : isEligible ? 'SHORTLISTED' : 'NOT_ELIGIBLE',
        isEligible,
        matchScore: Math.floor(60 + Math.random() * 35),
        matchedSkills: ['Python', 'SQL'],
        missingSkills: ['PyTorch'],
      });
    }

    if (['Electronics and Communication Engineering', 'Mechanical Engineering', 'Electrical and Electronics Engineering'].includes(s.branch)) {
      const isEligible = s.cgpa >= 7.0;
      await Application.create({
        student: s._id,
        placementDrive: drives[4]._id,
        company: companies[4]._id,
        status: isEligible ? 'APPLIED' : 'NOT_ELIGIBLE',
        isEligible,
        matchScore: Math.floor(60 + Math.random() * 30),
        matchedSkills: ['Embedded C', 'IoT'],
      });
    }
  }

  // 6. 12 Panels (Including Panel A with UNAVAILABLE status)
  const todayStr = new Date().toISOString().split('T')[0];

  const panelA = await Panel.create({
    name: 'Panel A - Core Systems & Architecture',
    code: 'PANEL_A',
    members: [
      { name: 'Dr. Sandeep Kulkarni', email: 'sandeep.k@technova.ai', designation: 'Principal Architect', companyOrDept: 'TechNova' },
      { name: 'Vikram Joshi', email: 'v.joshi@technova.ai', designation: 'Staff SDE', companyOrDept: 'TechNova' },
    ],
    specialization: ['DSA', 'Distributed Systems', 'Backend Architecture'],
    maxDailyInterviews: 10,
    status: 'UNAVAILABLE',
    statusReason: 'Panel lead Dr. Sandeep Kulkarni reported sudden medical emergency / flight delay.',
    availability: [
      { date: todayStr, startTime: '09:30', endTime: '13:00', isAvailable: false },
    ],
  });

  const panelB = await Panel.create({
    name: 'Panel B - Fullstack & Cloud Engineering',
    code: 'PANEL_B',
    members: [
      { name: 'Rajesh Varma', email: 'r.varma@technova.ai', designation: 'Senior Engineering Manager', companyOrDept: 'TechNova' },
      { name: 'Sneha Hegde', email: 's.hegde@technova.ai', designation: 'Lead Cloud Architect', companyOrDept: 'TechNova' },
    ],
    specialization: ['Full Stack', 'Cloud Architecture', 'React / Node.js'],
    maxDailyInterviews: 12,
    status: 'ACTIVE',
    availability: [
      { date: todayStr, startTime: '11:00', endTime: '18:00', isAvailable: true },
    ],
  });

  const panelC = await Panel.create({
    name: 'Panel C - Quantitative & Algorithms',
    code: 'PANEL_C',
    members: [
      { name: 'Aman Singhal', email: 'aman@finedgeglobal.com', designation: 'VP Quantitative Research', companyOrDept: 'FinEdge Global' },
    ],
    specialization: ['DSA', 'C++', 'Algorithmic Optimization'],
    maxDailyInterviews: 8,
    status: 'ACTIVE',
    availability: [
      { date: todayStr, startTime: '10:00', endTime: '16:00', isAvailable: true },
    ],
  });

  const otherPanels = await Panel.create([
    {
      name: 'Panel D - Machine Learning & Big Data',
      code: 'PANEL_D',
      members: [{ name: 'Dr. Kavita Murthy', email: 'kavita@databridge.io', designation: 'Lead Data Scientist', companyOrDept: 'DataBridge' }],
      specialization: ['ML', 'PyTorch', 'Data Pipelines'],
      maxDailyInterviews: 8,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '10:00', endTime: '17:00', isAvailable: true }],
    },
    {
      name: 'Panel E - DevOps & Site Reliability',
      code: 'PANEL_E',
      members: [{ name: 'Nikhil Prabhu', email: 'n.prabhu@cloudscale.dev', designation: 'Head of Infrastructure', companyOrDept: 'CloudScale' }],
      specialization: ['Kubernetes', 'AWS', 'CI/CD'],
      maxDailyInterviews: 8,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '10:00', endTime: '17:00', isAvailable: true }],
    },
    {
      name: 'Panel F - Embedded IoT & Firmware',
      code: 'PANEL_F',
      members: [{ name: 'Karthik S', email: 'karthik@nexahealth.org', designation: 'Director of Hardware', companyOrDept: 'NexaHealth' }],
      specialization: ['Embedded C', 'Microcontrollers', 'RTOS'],
      maxDailyInterviews: 8,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '10:00', endTime: '17:00', isAvailable: true }],
    },
    {
      name: 'Panel G - System Design & High Scale',
      code: 'PANEL_G',
      members: [{ name: 'Harish Nair', email: 'harish@technova.ai', designation: 'Principal Architect', companyOrDept: 'TechNova' }],
      specialization: ['System Design', 'Databases'],
      maxDailyInterviews: 8,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '11:00', endTime: '17:00', isAvailable: true }],
    },
    {
      name: 'Panel H - HR & Behavioral Assessment',
      code: 'PANEL_H',
      members: [{ name: 'Meenakshi Iyer', email: 'hr.talent@technova.ai', designation: 'Campus HR Lead', companyOrDept: 'TechNova' }],
      specialization: ['Culture Fit', 'HR', 'Communication'],
      maxDailyInterviews: 15,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '09:00', endTime: '18:00', isAvailable: true }],
    },
    {
      name: 'Panel I - Frontend & Mobile Systems',
      code: 'PANEL_I',
      members: [{ name: 'Tarun Sethi', email: 'tarun@technova.ai', designation: 'Staff UI Engineer', companyOrDept: 'TechNova' }],
      specialization: ['React', 'Next.js', 'Mobile'],
      maxDailyInterviews: 10,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '10:00', endTime: '16:00', isAvailable: true }],
    },
    {
      name: 'Panel J - Security & Cloud Compliance',
      code: 'PANEL_J',
      members: [{ name: 'Siddharth Roy', email: 'sid@finedgeglobal.com', designation: 'InfoSec Lead', companyOrDept: 'FinEdge Global' }],
      specialization: ['Cybersecurity', 'Networks'],
      maxDailyInterviews: 8,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '10:00', endTime: '16:00', isAvailable: true }],
    },
    {
      name: 'Panel K - Database & Storage Engines',
      code: 'PANEL_K',
      members: [{ name: 'Pooja Bhat', email: 'pooja@databridge.io', designation: 'Lead Data Architect', companyOrDept: 'DataBridge' }],
      specialization: ['PostgreSQL', 'Redis', 'NoSQL'],
      maxDailyInterviews: 8,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '10:00', endTime: '16:00', isAvailable: true }],
    },
    {
      name: 'Panel L - Executive Leadership',
      code: 'PANEL_L',
      members: [{ name: 'Arunav Ganguly', email: 'arunav@technova.ai', designation: 'VP Engineering', companyOrDept: 'TechNova' }],
      specialization: ['Final Selection', 'Leadership'],
      maxDailyInterviews: 6,
      status: 'ACTIVE',
      availability: [{ date: todayStr, startTime: '14:00', endTime: '18:00', isAvailable: true }],
    },
  ]);

  // 7. 10 Rooms
  const rooms = await Room.create([
    { roomNumber: 'Room 201', building: 'Aryabhata Block', floor: 2, capacity: 6, equipment: ['Whiteboard', 'LAN Cable', 'Projector', 'Power Backup'] },
    { roomNumber: 'Room 202', building: 'Aryabhata Block', floor: 2, capacity: 6, equipment: ['Whiteboard', 'LAN Cable', 'Video Conference'] },
    { roomNumber: 'Room 301', building: 'Aryabhata Block', floor: 3, capacity: 8, equipment: ['Smart TV', 'LAN Cable', 'Soundbar'] },
    { roomNumber: 'Lab 401', building: 'Turing Computing Complex', floor: 4, capacity: 12, equipment: ['Dual Monitors', 'High-Speed Wi-Fi', 'LAN'] },
    { roomNumber: 'Lab 402', building: 'Turing Computing Complex', floor: 4, capacity: 12, equipment: ['Workstations', 'LAN Ethernet'] },
    { roomNumber: 'Turing Hall A', building: 'Turing Computing Complex', floor: 1, capacity: 15, equipment: ['Projector', 'Mic System', 'Air Conditioning'] },
    { roomNumber: 'Ramanujan Room 1', building: 'Science & Tech Tower', floor: 3, capacity: 6, equipment: ['Whiteboard', 'Webcam'] },
    { roomNumber: 'Ramanujan Room 2', building: 'Science & Tech Tower', floor: 3, capacity: 6, equipment: ['Whiteboard', 'Dual Display'] },
    { roomNumber: 'Kalam Innovation Hub', building: 'Central Academic Block', floor: 1, capacity: 20, equipment: ['Executive Table', 'Video Polycom'] },
    { roomNumber: 'Bhabha Seminar Suite', building: 'Central Academic Block', floor: 2, capacity: 10, equipment: ['Presentation Display', 'Mic'] },
  ]);

  // 8. 12 Interviews (8 assigned to Panel A -> Exception)
  const timeSlots = [
    { start: '09:30', end: '10:15' },
    { start: '10:15', end: '11:00' },
    { start: '11:00', end: '11:45' },
    { start: '11:45', end: '12:30' },
    { start: '13:30', end: '14:15' },
    { start: '14:15', end: '15:00' },
    { start: '15:00', end: '15:45' },
    { start: '15:45', end: '16:30' },
  ];

  const panelAInterviews = [];
  for (let i = 0; i < 8; i++) {
    const student = createdStudents[i].student;
    panelAInterviews.push({
      student: student._id,
      placementDrive: drives[0]._id,
      company: companies[0]._id,
      panel: panelA._id,
      room: rooms[0]._id,
      roundName: 'Technical Round 1',
      interviewDate: todayStr,
      startTime: timeSlots[i].start,
      endTime: timeSlots[i].end,
      durationMinutes: 45,
      status: 'EXCEPTION_AFFECTED',
      isException: true,
      exceptionType: 'PANEL_UNAVAILABLE',
      exceptionMessage: 'Panel A became unavailable. 8 interviews require re-allocation to Panel B or alternative slot.',
    });
  }

  const otherInterviews = [
    {
      student: createdStudents[8].student._id,
      placementDrive: drives[1]._id,
      company: companies[1]._id,
      panel: panelC._id,
      room: rooms[1]._id,
      roundName: 'Core Algorithmic Round',
      interviewDate: todayStr,
      startTime: '10:00',
      endTime: '10:45',
      durationMinutes: 45,
      status: 'SCHEDULED',
      isException: false,
    },
    {
      student: createdStudents[9].student._id,
      placementDrive: drives[1]._id,
      company: companies[1]._id,
      panel: panelC._id,
      room: rooms[1]._id,
      roundName: 'Core Algorithmic Round',
      interviewDate: todayStr,
      startTime: '11:00',
      endTime: '11:45',
      durationMinutes: 45,
      status: 'SCHEDULED',
      isException: false,
    },
    {
      student: createdStudents[10].student._id,
      placementDrive: drives[2]._id,
      company: companies[2]._id,
      panel: otherPanels[0]._id,
      room: rooms[2]._id,
      roundName: 'Deep Learning Architecture',
      interviewDate: todayStr,
      startTime: '10:30',
      endTime: '11:15',
      durationMinutes: 45,
      status: 'SCHEDULED',
      isException: false,
    },
    {
      student: createdStudents[11].student._id,
      placementDrive: drives[2]._id,
      company: companies[2]._id,
      panel: otherPanels[0]._id,
      room: rooms[2]._id,
      roundName: 'Deep Learning Architecture',
      interviewDate: todayStr,
      startTime: '11:30',
      endTime: '12:15',
      durationMinutes: 45,
      status: 'SCHEDULED',
      isException: false,
    },
  ];

  await Interview.insertMany([...panelAInterviews, ...otherInterviews]);

  // 9. Approvals
  await Approval.create([
    {
      type: 'EXCEPTION_RESOLUTION',
      title: 'Emergency Panel Reallocation: Move 8 TechNova Interviews to Panel B',
      description: 'Panel A lead reported sudden unavailability. Autonomous conflict resolution engine found Panel B available from 11:00 AM with zero time overlap.',
      affectedEntityType: 'SCHEDULE',
      affectedEntityName: 'TechNova Round 1 (8 Candidates)',
      impactSummary: '8 students affected (Aarav Sharma, Ananya Verma, Rohit Kumar, Sneha Patel, Vikram Aditya, Tanvi Deshmukh, Rahul Sundaram, Priya Nambiar).',
      status: 'PENDING',
      requestedByAgent: 'Autonomous Exception Handler',
      proposedResolution: {
        targetPanel: 'Panel B - Fullstack & Cloud Engineering',
        targetRoom: 'Room 202 (Aryabhata Block)',
        rescheduledStartTime: '11:00 AM',
      },
    },
    {
      type: 'SHORTLIST',
      title: 'Approve Final Shortlist for FinEdge Quant Drive',
      description: '12 candidates shortlisted out of 28 eligible based on DSA (90%+) and System Architecture skills.',
      affectedEntityType: 'DRIVE',
      affectedEntityId: drives[1]._id,
      affectedEntityName: 'FinEdge Global — Quant Systems Drive',
      impactSummary: '12 students will receive assessment invites and scheduled technical rounds.',
      status: 'PENDING',
      requestedByAgent: 'Candidate Matching Agent',
    },
    {
      type: 'SCHEDULE_CHANGE',
      title: 'DataBridge ML Assessment Slot Adjustment',
      description: 'Shift ML coding round by 30 minutes to accommodate campus network maintenance.',
      affectedEntityType: 'DRIVE',
      affectedEntityId: drives[2]._id,
      affectedEntityName: 'DataBridge Analytics',
      impactSummary: '15 shortlisted students notified via in-app & email.',
      status: 'PENDING',
      requestedByAgent: 'Scheduling Agent',
    },
    {
      type: 'FINAL_SELECTION',
      title: 'CloudScale Systems Final Offer Letter Release',
      description: '4 candidates approved by VP of Engineering for 12.5 LPA Full-Time Offer.',
      affectedEntityType: 'DRIVE',
      affectedEntityId: drives[3]._id,
      affectedEntityName: 'CloudScale Systems',
      impactSummary: '4 offers to be disbursed to candidates.',
      status: 'APPROVED',
      requestedByAgent: 'Agent Orchestrator',
      decidedBy: officer1._id,
      decisionNotes: 'Verified background checks and student consent. Approved for release.',
      decidedAt: new Date(Date.now() - 3600000),
    },
  ]);

  // 10. Agent Actions
  await AgentAction.create([
    {
      agentName: 'Exception Handler Agent',
      actionType: 'DETECT_CONFLICT',
      reason: 'Detected Panel A marked UNAVAILABLE during scheduled interview window.',
      status: 'REQUIRES_APPROVAL',
      affectedEntitiesCount: 8,
      affectedSummary: '8 interviews affected for TechNova SDE-1 drive.',
      inputData: { panel: 'PANEL_A', date: todayStr },
      outputData: { recommendedReplacement: 'PANEL_B', availableSlots: 8 },
      timestamp: new Date(Date.now() - 15 * 60000),
    },
    {
      agentName: 'Scheduling Agent',
      actionType: 'GENERATE_SCHEDULE',
      reason: 'Scheduled 12 technical interviews for TechNova and FinEdge drives.',
      status: 'SUCCESS',
      affectedEntitiesCount: 12,
      affectedSummary: '12 interview slots confirmed with rooms 201, 202, and 301.',
      timestamp: new Date(Date.now() - 60 * 60000),
    },
    {
      agentName: 'Candidate Matching Agent',
      actionType: 'RANK_CANDIDATES',
      reason: 'Evaluated 42 applicants against TechNova required skills (DSA, React, Node.js).',
      status: 'SUCCESS',
      affectedEntitiesCount: 42,
      affectedSummary: '36 eligible, top 20 shortlisted based on 85%+ match score.',
      timestamp: new Date(Date.now() - 120 * 60000),
    },
    {
      agentName: 'Eligibility Engine',
      actionType: 'BULK_CHECK_ELIGIBILITY',
      reason: 'Verified deterministic criteria (CGPA >= 7.5, zero backlogs, CSE/ISE/AIDS) for 50+ students.',
      status: 'SUCCESS',
      affectedEntitiesCount: 52,
      affectedSummary: '38 eligible students verified with zero policy violations.',
      timestamp: new Date(Date.now() - 180 * 60000),
    },
    {
      agentName: 'JD Analysis Agent',
      actionType: 'PARSE_JD',
      reason: 'Analyzed TechNova SDE-1 JD document and extracted structured JSON criteria.',
      status: 'SUCCESS',
      affectedEntitiesCount: 1,
      affectedSummary: 'Extracted package: 18.5 LPA, min CGPA: 7.5, 4 interview rounds.',
      timestamp: new Date(Date.now() - 240 * 60000),
    },
  ]);

  // 11. Notifications
  await Notification.create([
    {
      recipientUser: officer1._id,
      title: '🚨 Urgent Scheduling Exception: Panel A Unavailable',
      message: 'Panel A reported unavailability for today. 8 interviews need approval for re-allocation to Panel B.',
      type: 'ALERT',
      isRead: false,
    },
    {
      recipientUser: officer1._id,
      title: 'New Drive Published: TechNova Solutions (18.5 LPA)',
      message: 'Autonomous eligibility engine processed 52 candidates. 36 eligible for immediate application.',
      type: 'SUCCESS',
      isRead: true,
    },
    {
      recipientUser: createdStudents[0].user._id,
      title: 'Interview Scheduled — TechNova Solutions',
      message: 'Your Technical Round 1 is scheduled for today at 09:30 AM in Room 201 (Aryabhata Block).',
      type: 'INTERVIEW_INVITE',
      isRead: false,
    },
    {
      recipientUser: createdStudents[0].user._id,
      title: 'Shortlisted for FinEdge Quant Drive',
      message: 'Congratulations! Your profile matched 88% with FinEdge Quantitative Systems requirements.',
      type: 'SUCCESS',
      isRead: true,
    },
    {
      recipientUser: createdStudents[1].user._id,
      title: 'Shortlisted for DataBridge ML Drive',
      message: 'You have been shortlisted for Associate Machine Learning Engineer (16.0 LPA).',
      type: 'SUCCESS',
      isRead: false,
    },
  ]);

  // 12. Skill Analytics
  await SkillAnalytics.create([
    { skillName: 'Data Structures & Algorithms', category: 'Core', demandCount: 5, avgOfferedPackageLpa: 18.2, studentsProficientCount: 42, skillGapPercentage: 15 },
    { skillName: 'System Design & Architecture', category: 'Core', demandCount: 4, avgOfferedPackageLpa: 21.0, studentsProficientCount: 18, skillGapPercentage: 58 },
    { skillName: 'React & Next.js', category: 'Framework', demandCount: 4, avgOfferedPackageLpa: 16.5, studentsProficientCount: 35, skillGapPercentage: 22 },
    { skillName: 'Node.js & Express', category: 'Framework', demandCount: 3, avgOfferedPackageLpa: 15.8, studentsProficientCount: 31, skillGapPercentage: 28 },
    { skillName: 'Distributed Systems & Go', category: 'Programming', demandCount: 2, avgOfferedPackageLpa: 24.0, studentsProficientCount: 8, skillGapPercentage: 74 },
    { skillName: 'Python & PyTorch / ML', category: 'Programming', demandCount: 3, avgOfferedPackageLpa: 17.5, studentsProficientCount: 24, skillGapPercentage: 38 },
    { skillName: 'Docker & Kubernetes', category: 'Cloud', demandCount: 4, avgOfferedPackageLpa: 17.0, studentsProficientCount: 19, skillGapPercentage: 52 },
    { skillName: 'AWS & Cloud Architecture', category: 'Cloud', demandCount: 4, avgOfferedPackageLpa: 18.0, studentsProficientCount: 22, skillGapPercentage: 45 },
    { skillName: 'Embedded C & RTOS', category: 'Core', demandCount: 1, avgOfferedPackageLpa: 10.0, studentsProficientCount: 14, skillGapPercentage: 30 },
  ]);

  return {
    students: createdStudents.length,
    companies: companies.length,
    drives: drives.length,
    panels: 12,
    rooms: rooms.length,
    interviews: 12,
  };
}
