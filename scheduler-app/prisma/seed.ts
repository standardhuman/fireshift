import { PrismaClient, ShiftType } from '@prisma/client';
import { addDays, setHours, setMinutes } from 'date-fns';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create test users
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@fireshift.com',
      name: 'Admin User',
      userProfile: {
        create: {
          isAdmin: true,
        },
      },
    },
  });

  const testUsers = await Promise.all(
    Array.from({ length: 5 }, (_, i) => 
      prisma.user.create({
        data: {
          email: `lead${i + 1}@fireshift.com`,
          name: `Shift Lead ${i + 1}`,
          shiftLead: {
            create: {
              name: `Shift Lead ${i + 1}`,
              email: `lead${i + 1}@fireshift.com`,
              phone: `555-000${i + 1}`,
              requiredShifts: 3 + i,
              isActive: true,
            },
          },
          userProfile: {
            create: {
              isAdmin: false,
            },
          },
        },
      })
    )
  );

  console.log('✅ Created users and shift leads');

  // Create shifts for the event period (August 17 - September 2, 2025)
  const startDate = new Date('2025-08-17');
  const endDate = new Date('2025-09-02');
  const shifts = [];

  for (let date = startDate; date <= endDate; date = addDays(date, 1)) {
    // Grave shift (00:00 - 06:00) - 1 position
    shifts.push({
      startTime: setMinutes(setHours(date, 0), 0),
      endTime: setMinutes(setHours(date, 6), 0),
      shiftType: ShiftType.GRAVE,
      positionsRequired: 1,
      isActive: true,
    });

    // Morning shift (06:00 - 12:00) - 2 positions
    shifts.push({
      startTime: setMinutes(setHours(date, 6), 0),
      endTime: setMinutes(setHours(date, 12), 0),
      shiftType: ShiftType.MORNING,
      positionsRequired: 2,
      isActive: true,
    });

    // Noon shift (12:00 - 18:00) - 2 positions
    shifts.push({
      startTime: setMinutes(setHours(date, 12), 0),
      endTime: setMinutes(setHours(date, 18), 0),
      shiftType: ShiftType.NOON,
      positionsRequired: 2,
      isActive: true,
    });

    // Swing shift (18:00 - 00:00) - 2 positions
    shifts.push({
      startTime: setMinutes(setHours(date, 18), 0),
      endTime: setMinutes(setHours(addDays(date, 1), 0), 0),
      shiftType: ShiftType.SWING,
      positionsRequired: 2,
      isActive: true,
    });
  }

  await prisma.shift.createMany({
    data: shifts,
  });

  console.log(`✅ Created ${shifts.length} shifts`);

  // Create some sample preferences
  const allShifts = await prisma.shift.findMany();
  const allLeads = await prisma.shiftLead.findMany();

  for (const lead of allLeads) {
    // Each lead sets preferences for random shifts
    const randomShifts = allShifts
      .sort(() => Math.random() - 0.5)
      .slice(0, 20);

    for (const shift of randomShifts) {
      const preferenceLevel = ['PREFERRED', 'NEUTRAL', 'NOT_PREFERRED', 'NOT_AVAILABLE'][
        Math.floor(Math.random() * 4)
      ] as any;

      await prisma.preference.create({
        data: {
          leadId: lead.id,
          shiftId: shift.id,
          preferenceLevel,
          isSubmitted: false,
        },
      });
    }
  }

  console.log('✅ Created sample preferences');

  // Log admin credentials
  console.log('\n📧 Admin credentials:');
  console.log('Email: admin@fireshift.com');
  console.log('Password: (set up in your auth system)');
  
  console.log('\n🎉 Database seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });