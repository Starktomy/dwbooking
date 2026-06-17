// Seed: Chinese statutory holidays (current & next year), 1 admin, 3 branches, 1 counter + 1 account manager for testing.
// Run via: `npx prisma db seed`
// Idempotent: re-running is safe (upserts).

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ChineseHolidays = require("chinese-holidays");

const prisma = new PrismaClient();

const ROLE_ADMIN = "ADMIN";
const ROLE_COUNTER = "COUNTER";
const ROLE_ACCOUNT_MANAGER = "ACCOUNT_MANAGER";

// UTC midnight of a local calendar day. We treat the server's local TZ (TZ=Asia/Shanghai) as the booking TZ.
// `new Date(y, mIdx, d)` constructs a Date in the server's local timezone at 00:00:00; the underlying
// UTC instant is then TZ-dependent. Since TZ is fixed via env, this is deterministic.
function localMidnight(year: number, month1to12: number, day: number): Date {
  return new Date(year, month1to12 - 1, day, 0, 0, 0, 0);
}

async function seedHolidays() {
  const years = [new Date().getFullYear(), new Date().getFullYear() + 1];
  const book = await ChineseHolidays.ready();

  let added = 0;
  for (const year of years) {
    const all = book.all() as Array<{ name: string; range: [string, string] }>;
    const yearHolidays = all.filter((h) => h.range?.[0]?.startsWith(String(year)));
    for (const h of yearHolidays) {
      const [startStr, endStr] = h.range;
      // Parse YYYY-MM-DD strings into the local Y/M/D triple.
      const [sy, sm, sd] = startStr.split("-").map(Number);
      const [ey, em, ed] = endStr.split("-").map(Number);
      // Iterate local-day-by-local-day.
      const cursor = new Date(sy, sm - 1, sd);
      const endDate = new Date(ey, em - 1, ed);
      while (cursor <= endDate) {
        // Store UTC midnight of the local calendar day. This is the canonical
        // representation so that reading back via .toISOString().slice(0,10)
        // returns the intended local date regardless of server TZ.
        const utcMidnight = new Date(Date.UTC(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
        await prisma.holiday.upsert({
          where: { date: utcMidnight },
          update: { name: h.name },
          create: { date: utcMidnight, name: h.name },
        });
        added++;
        cursor.setDate(cursor.getDate() + 1);
      }
    }
  }
  console.log(`  holidays: ${added} day(s) upserted`);
}

async function seedBranches() {
  const branches = [
    { name: "网点A", address: "人民路 1 号" },
    { name: "网点B", address: "中山路 88 号" },
    { name: "网点C", address: "解放路 200 号" },
  ];
  for (const b of branches) {
    await prisma.branch.upsert({
      where: { name: b.name },
      update: { address: b.address },
      create: b,
    });
  }
  console.log(`  branches: ${branches.length} upserted`);
}

async function seedUsers() {
  const adminHash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { employeeId: "admin" },
    update: { passwordHash: adminHash, role: ROLE_ADMIN, branchId: null },
    create: {
      employeeId: "admin",
      passwordHash: adminHash,
      name: "系统管理员",
      role: ROLE_ADMIN,
      branchId: null,
    },
  });

  // A test counter and account manager in 网点A so step 2+ can log in.
  const branchA = await prisma.branch.findUnique({ where: { name: "网点A" } });
  if (!branchA) throw new Error("branch 网点A not seeded");

  const counterHash = await bcrypt.hash("counter123", 10);
  await prisma.user.upsert({
    where: { employeeId: "10001" },
    update: { passwordHash: counterHash, role: ROLE_COUNTER, branchId: branchA.id },
    create: {
      employeeId: "10001",
      passwordHash: counterHash,
      name: "李柜台",
      role: ROLE_COUNTER,
      branchId: branchA.id,
    },
  });

  const mgrHash = await bcrypt.hash("manager123", 10);
  await prisma.user.upsert({
    where: { employeeId: "20001" },
    update: { passwordHash: mgrHash, role: ROLE_ACCOUNT_MANAGER, branchId: branchA.id },
    create: {
      employeeId: "20001",
      passwordHash: mgrHash,
      name: "王经理",
      role: ROLE_ACCOUNT_MANAGER,
      branchId: branchA.id,
    },
  });

  // A user with a leading-zero 6-digit ID, to demonstrate that leading zeros are preserved.
  // (Column is String, not Int, so "012345" round-trips as "012345".)
  const leadHash = await bcrypt.hash("lead1234", 10);
  await prisma.user.upsert({
    where: { employeeId: "012345" },
    update: { passwordHash: leadHash, role: ROLE_ACCOUNT_MANAGER, branchId: branchA.id },
    create: {
      employeeId: "012345",
      passwordHash: leadHash,
      name: "李零(前导零示例)",
      role: ROLE_ACCOUNT_MANAGER,
      branchId: branchA.id,
    },
  });

  console.log("  users: 4 upserted (admin/admin123, 10001/counter123, 20001/manager123, 012345/lead1234)");
}

async function main() {
  console.log("Seeding database…");
  await seedHolidays();
  await seedBranches();
  await seedUsers();
  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
