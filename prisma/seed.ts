import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const permissions = [
  ["users.read", "View user information"],
  ["users.manage", "Manage user accounts"],
  ["institutes.read", "View institute information"],
  ["institutes.manage", "Manage institutes"],
  ["branches.manage", "Manage institute branches"],
  ["students.read", "View student information"],
  ["students.manage", "Manage students"],
  ["courses.manage", "Manage courses and learning content"],
  ["assessments.manage", "Manage assessments"],
  ["assessments.take", "Take assessments"],
  ["mentoring.manage", "Manage mentoring activities"],
  ["mentoring.access", "Access mentoring services"],
  ["reports.read", "View academic reports"],
  ["learning.access", "Access learning resources"],
] as const;

const roles = [
  {
    name: "Platform Administrator",
    code: "PLATFORM_ADMIN",
    scope: "PLATFORM" as const,
    description: "Manages the TestNova platform.",
  },
  {
    name: "Platform Support",
    code: "PLATFORM_SUPPORT",
    scope: "PLATFORM" as const,
    description: "Provides platform support.",
  },
  {
    name: "Institute Owner",
    code: "INSTITUTE_OWNER",
    scope: "INSTITUTE" as const,
    description: "Manages an institute.",
  },
  {
    name: "Faculty",
    code: "FACULTY",
    scope: "INSTITUTE" as const,
    description: "Manages teaching and assessments.",
  },
  {
    name: "Mentor",
    code: "MENTOR",
    scope: "INSTITUTE" as const,
    description: "Supports and mentors students.",
  },
  {
    name: "Student",
    code: "STUDENT",
    scope: "INSTITUTE" as const,
    description: "Accesses learning and assessments.",
  },
];

const rolePermissions: Record<string, string[]> = {
  PLATFORM_ADMIN: permissions.map(([code]) => code),

  PLATFORM_SUPPORT: ["users.read", "institutes.read"],

  INSTITUTE_OWNER: [
    "users.read",
    "users.manage",
    "institutes.read",
    "institutes.manage",
    "branches.manage",
    "students.read",
    "students.manage",
    "courses.manage",
    "assessments.manage",
    "mentoring.manage",
    "reports.read",
  ],

  FACULTY: [
    "students.read",
    "courses.manage",
    "assessments.manage",
    "reports.read",
  ],

  MENTOR: ["students.read", "mentoring.manage", "reports.read"],

  STUDENT: ["assessments.take", "mentoring.access", "learning.access"],
};

async function main() {
  console.log("Creating TestNova permissions...");

  const permissionRecords = new Map<string, string>();

  for (const [code, description] of permissions) {
    const permission = await prisma.permission.upsert({
      where: { code },
      update: { description },
      create: { code, description },
    });

    permissionRecords.set(code, permission.id);
  }

  console.log("Creating TestNova roles...");

  const roleRecords = new Map<string, string>();

  for (const roleData of roles) {
    const role = await prisma.role.upsert({
      where: {
        code_scope: {
          code: roleData.code,
          scope: roleData.scope,
        },
      },
      update: {
        name: roleData.name,
        description: roleData.description,
      },
      create: roleData,
    });

    roleRecords.set(roleData.code, role.id);
  }

  console.log("Connecting roles and permissions...");

  for (const [roleCode, permissionCodes] of Object.entries(rolePermissions)) {
    const roleId = roleRecords.get(roleCode);

    if (!roleId) {
      throw new Error(`Role not found: ${roleCode}`);
    }

    for (const permissionCode of permissionCodes) {
      const permissionId = permissionRecords.get(permissionCode);

      if (!permissionId) {
        throw new Error(`Permission not found: ${permissionCode}`);
      }

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId,
            permissionId,
          },
        },
        update: {},
        create: {
          roleId,
          permissionId,
        },
      });
    }
  }

  console.log("TestNova roles and permissions created successfully.");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
