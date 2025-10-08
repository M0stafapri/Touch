require('dotenv').config();
const connectDB = require('./config/db');
const Employee = require('./models/Employee');

const checkLokiEmployee = async () => {
  try {
    // Connect to database
    await connectDB();
    
    console.log('🔍 Checking for employee with username "loki"...');
    
    // Search for employee with username "loki"
    const employee = await Employee.findOne({ username: 'marwan' }).select('-password');
    
    if (employee) {
      console.log('✅ Employee found!');
      console.log('📋 Employee Details:');
      console.log(`   Name: ${employee.name}`);
      console.log(`   Username: ${employee.username}`);
      console.log(`   Position: ${employee.position}`);
      console.log(`   Role: ${employee.role}`);
      console.log(`   Status: ${employee.status}`);
      console.log(`   Personal Phone: ${employee.personalPhone}`);
      console.log(`   Base Salary: ${employee.baseSalary}`);
      console.log(`   Employment Date: ${employee.employmentDate}`);
      console.log(`   Created At: ${employee.createdAt}`);
      console.log(`   Updated At: ${employee.updatedAt}`);
      
      if (employee.managedPhones && employee.managedPhones.length > 0) {
        console.log(`   Managed Phones: ${employee.managedPhones.join(', ')}`);
      }
      
      if (employee.linkedEmployee) {
        console.log(`   Linked Employee ID: ${employee.linkedEmployee}`);
      }
      
      if (employee.executedTrips && employee.executedTrips.length > 0) {
        console.log(`   Executed Trips Count: ${employee.executedTrips.length}`);
      }
    } else {
      console.log('❌ Employee with username "loki" not found in database');
      
      // Let's also check what employees exist
      const allEmployees = await Employee.find({}).select('name username').limit(10);
      console.log('\n📝 Recent employees in database:');
      allEmployees.forEach(emp => {
        console.log(`   - ${emp.name} (${emp.username})`);
      });
    }
    
  } catch (error) {
    console.error('🔴 Error checking employee:', error);
  } finally {
    // Close database connection
    process.exit(0);
  }
};

// Run the check
checkLokiEmployee(); 