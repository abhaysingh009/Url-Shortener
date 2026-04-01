import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const blockedDomains = [
  {
    domain: "phishing-example.test",
    reason: "Test phishing domain for local validation checks."
  },
  {
    domain: "malware-download.test",
    reason: "Test malware domain for safety pipeline verification."
  },
  {
    domain: "login-verify-alert.test",
    reason: "Test suspicious login lure domain."
  }
];

async function main() {
  for (const entry of blockedDomains) {
    await prisma.blockedDomain.upsert({
      where: { domain: entry.domain },
      update: {
        reason: entry.reason,
        isActive: true
      },
      create: {
        domain: entry.domain,
        reason: entry.reason,
        isActive: true
      }
    });
  }

  console.log(`Seed complete. Upserted ${blockedDomains.length} blocked test domains.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

