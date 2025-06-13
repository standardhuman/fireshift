const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    console.log('Creating admin user...');
    
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const admin = await prisma.user.create({
      data: {
        email: 'admin@fireshift.app',
        name: 'Admin User',
        password: hashedPassword,
        userProfile: {
          create: {
            isAdmin: true,
          },
        },
        shiftLead: {
          create: {
            name: 'Admin User',
            email: 'admin@fireshift.app',
            requiredShifts: 0,
            isActive: true,
          },
        },
      },
      include: {
        userProfile: true,
      },
    });
    
    console.log('✅ Admin user created successfully!');
    console.log('Email: admin@fireshift.app');
    console.log('Password: admin123');
    console.log('User ID:', admin.id);
    
  } catch (error) {
    if (error.code === 'P2002') {
      console.log('Admin user already exists');
    } else {
      console.error('Error creating admin:', error);
    }
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();