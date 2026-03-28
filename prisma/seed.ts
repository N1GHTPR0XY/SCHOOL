import "dotenv/config";
import {
  PrismaClient,
  Role,
  AnnouncementAudience,
  FeeInvoiceStatus,
  SubmissionStatus,
} from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const passwordHash = bcrypt.hashSync("DemoSchool123!", 12);

  await prisma.$transaction([
    prisma.message.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.feeInvoice.deleteMany(),
    prisma.grade.deleteMany(),
    prisma.exam.deleteMany(),
    prisma.submission.deleteMany(),
    prisma.assignment.deleteMany(),
    prisma.attendance.deleteMany(),
    prisma.timetableSlot.deleteMany(),
    prisma.enrollment.deleteMany(),
    prisma.classSectionSubject.deleteMany(),
    prisma.parentStudent.deleteMany(),
    prisma.studentProfile.deleteMany(),
    prisma.teacherProfile.deleteMany(),
    prisma.parentProfile.deleteMany(),
    prisma.classSection.deleteMany(),
    prisma.subject.deleteMany(),
    prisma.schoolGrade.deleteMany(),
    prisma.academicYear.deleteMany(),
    prisma.announcement.deleteMany(),
    prisma.siteContent.deleteMany(),
    prisma.inquiry.deleteMany(),
    prisma.user.deleteMany(),
    prisma.school.deleteMany(),
  ]);

  const school = await prisma.school.create({
    data: {
      name: "Riverside Academy",
      tagline: "One campus. One system. Every learner connected.",
    },
  });

  const year = await prisma.academicYear.create({
    data: {
      label: "2025-2026",
      startsOn: new Date("2025-09-01"),
      endsOn: new Date("2026-06-30"),
      isCurrent: true,
      schoolId: school.id,
    },
  });

  await prisma.schoolGrade.create({
    data: { name: "Grade 9", order: 9, schoolId: school.id },
  });
  const g10 = await prisma.schoolGrade.create({
    data: { name: "Grade 10", order: 10, schoolId: school.id },
  });

  const class10a = await prisma.classSection.create({
    data: {
      sectionName: "A",
      academicYearId: year.id,
      schoolGradeId: g10.id,
    },
  });

  const math = await prisma.subject.create({
    data: { code: "MATH", name: "Mathematics", schoolId: school.id },
  });
  const eng = await prisma.subject.create({
    data: { code: "ENG", name: "English", schoolId: school.id },
  });
  const sci = await prisma.subject.create({
    data: { code: "SCI", name: "Science", schoolId: school.id },
  });

  const adminUser = await prisma.user.create({
    data: {
      email: "admin@school.local",
      passwordHash,
      name: "System Admin",
      role: Role.ADMIN,
      schoolId: school.id,
    },
  });

  const teacherUser = await prisma.user.create({
    data: {
      email: "teacher@school.local",
      passwordHash,
      name: "Alex Morgan",
      role: Role.TEACHER,
      schoolId: school.id,
    },
  });
  const teacher = await prisma.teacherProfile.create({
    data: { userId: teacherUser.id, staffId: "T-1001" },
  });

  const studentUser = await prisma.user.create({
    data: {
      email: "student@school.local",
      passwordHash,
      name: "Jamie Lee",
      role: Role.STUDENT,
      schoolId: school.id,
    },
  });
  const student = await prisma.studentProfile.create({
    data: { userId: studentUser.id, admissionNo: "STU-5001" },
  });

  const parentUser = await prisma.user.create({
    data: {
      email: "parent@school.local",
      passwordHash,
      name: "Taylor Lee",
      role: Role.PARENT,
      schoolId: school.id,
    },
  });
  const parent = await prisma.parentProfile.create({
    data: { userId: parentUser.id },
  });

  await prisma.parentStudent.create({
    data: { parentId: parent.id, studentId: student.id },
  });

  await prisma.enrollment.create({
    data: {
      studentId: student.id,
      classSectionId: class10a.id,
      academicYearId: year.id,
    },
  });

  await prisma.classSectionSubject.createMany({
    data: [
      { classSectionId: class10a.id, subjectId: math.id, teacherId: teacher.id },
      { classSectionId: class10a.id, subjectId: eng.id, teacherId: teacher.id },
      { classSectionId: class10a.id, subjectId: sci.id, teacherId: teacher.id },
    ],
  });

  await prisma.timetableSlot.createMany({
    data: [
      { dayOfWeek: 1, period: 1, startTime: "08:00", endTime: "08:45", classSectionId: class10a.id, subjectId: math.id },
      { dayOfWeek: 1, period: 2, startTime: "08:50", endTime: "09:35", classSectionId: class10a.id, subjectId: eng.id },
      { dayOfWeek: 2, period: 1, startTime: "08:00", endTime: "08:45", classSectionId: class10a.id, subjectId: sci.id },
    ],
  });

  const assignment = await prisma.assignment.create({
    data: {
      title: "Linear equations problem set",
      description: "Complete exercises 1–12 from chapter 3.",
      dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      classSectionId: class10a.id,
      teacherId: teacher.id,
    },
  });

  await prisma.submission.create({
    data: {
      assignmentId: assignment.id,
      studentId: student.id,
      content: "Submitted via portal — see workbook pages 45–46.",
      status: SubmissionStatus.SUBMITTED,
    },
  });

  const exam = await prisma.exam.create({
    data: {
      name: "Midterm Mathematics",
      term: "Fall",
      maxScore: 100,
      heldAt: new Date(),
      classSectionId: class10a.id,
      academicYearId: year.id,
    },
  });

  await prisma.grade.create({
    data: { examId: exam.id, studentId: student.id, score: 88, remarks: "Strong analytical work." },
  });

  const invoice = await prisma.feeInvoice.create({
    data: {
      label: "Tuition — Term 1",
      amountCents: 450_00,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: FeeInvoiceStatus.PENDING,
      studentId: student.id,
    },
  });

  await prisma.payment.create({
    data: {
      invoiceId: invoice.id,
      amountCents: 150_00,
      method: "Bank transfer",
      reference: "DEMO-PAY-1",
    },
  });

  await prisma.announcement.create({
    data: {
      title: "Welcome to the new academic year",
      body: "All portals are live. Parents can track attendance and fees in real time.",
      audience: AnnouncementAudience.ALL,
      authorId: adminUser.id,
    },
  });

  await prisma.siteContent.createMany({
    data: [
      {
        key: "home.hero",
        title: "Welcome",
        body: "A centralized campus experience for students, teachers, parents, and staff.",
        schoolId: school.id,
      },
      {
        key: "about.mission",
        title: "Mission",
        body: "We nurture curiosity, integrity, and community through rigorous academics and supportive relationships.",
        schoolId: school.id,
      },
      {
        key: "academics.overview",
        title: "Academics",
        body: "STEM-forward curriculum with arts and athletics, supported by digital assignments and transparent grading.",
        schoolId: school.id,
      },
      {
        key: "admissions.process",
        title: "Admissions",
        body: "Submit an inquiry through the contact form. Our registrar responds within two business days.",
        schoolId: school.id,
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorId: adminUser.id,
      action: "SEED",
      entity: "Database",
      entityId: school.id,
      meta: { version: 1 },
    },
  });

  console.info("Seed complete. Demo password for all accounts: DemoSchool123!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
