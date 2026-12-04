import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding in-depth sample data...");

  const salt = await bcrypt.genSalt(10);
  const adminHashedPassword = await bcrypt.hash("Admin@123456", salt);
  const defaultHashedPassword = await bcrypt.hash("123", salt);

  // 1. Create a sample admin (as requested)
  const admin = await prisma.users.upsert({
    where: { email: "admin@crowdfunding.vn" },
    update: {
      password: adminHashedPassword,
      isAdmin: true,
      name: "Admin",
      role: "ADMIN"
    },
    create: {
      id: crypto.randomUUID(),
      email: "admin@crowdfunding.vn",
      name: "Admin",
      isAdmin: true,
      role: "ADMIN",
      password: adminHashedPassword,
      updatedAt: new Date(),
    },
  });

  // 2. Create the other sample users (password "123")
  const backer = await prisma.users.upsert({
    where: { email: "test1@gmail.com" },
    update: { password: defaultHashedPassword },
    create: {
      id: crypto.randomUUID(),
      email: "test1@gmail.com",
      name: "Test Backer",
      role: "BACKER",
      password: defaultHashedPassword,
      updatedAt: new Date(),
    },
  });

  const creator = await prisma.users.upsert({
    where: { email: "test2@gmail.com" },
    update: { password: defaultHashedPassword },
    create: {
      id: crypto.randomUUID(),
      email: "test2@gmail.com",
      name: "Test Creator",
      role: "CREATOR",
      password: defaultHashedPassword,
      updatedAt: new Date(),
    },
  });

  const creatorPro = await prisma.users.upsert({
    where: { email: "test3@gmail.com" },
    update: { password: defaultHashedPassword },
    create: {
      id: crypto.randomUUID(),
      email: "test3@gmail.com",
      name: "Test Creator Pro",
      role: "CREATOR",
      status: "PRO",
      password: defaultHashedPassword,
      updatedAt: new Date(),
    },
  });

  // 3. Create a sample campaign for the creator
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
  const campaign = await prisma.campaigns.upsert({
    where: { slug: "sach-giao-duc-vung-cao" },
    update: {},
    create: {
      id: crypto.randomUUID(),
      campaignCode: `CF-${dateStr}-SEED1`,
      slug: "sach-giao-duc-vung-cao",
      title: "A mobile education book series for children in the highlands",
      description: "Helping thousands of children access knowledge through mobile devices.",
      longDescription: "We are building a set of ebooks that can run offline on any older mobile device...",
      goalAmount: 150000000,
      currentAmount: 45200000,
      status: "ACTIVE",
      creatorId: creator.id,
      imageUrl: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80",
      category: "Giáo dục",
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(),
      rewards: {
        create: [
          { id: crypto.randomUUID(), title: "Thank-you tier", minAmount: 50000, description: "Your name will appear on the project's thank-you list.", updatedAt: new Date() },
          { id: crypto.randomUUID(), title: "Print-book tier", minAmount: 250000, description: "Receive one limited-edition printed book set.", updatedAt: new Date() },
        ]
      }
    }
  });

  console.log(`✅ Seeded admin: ${admin.email}`);
  console.log(`✅ Seeded backer: ${backer.email}`);
  console.log(`✅ Seeded creator: ${creator.email}`);
  console.log(`✅ Seeded creator pro: ${creatorPro.email}`);
  console.log(`✅ Created/updated campaign: ${campaign.title}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
