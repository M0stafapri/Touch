const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Simple Employee schema
const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  personalPhone: { type: String, required: true },
  username: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  position: { type: String, required: true },
  role: { type: String, required: true },
  baseSalary: { type: Number, required: true },
  employmentDate: { type: Date, required: true },
  status: { type: String, default: 'نشط' }
});

// Hash password before saving
employeeSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
employeeSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const Employee = mongoose.model('Employee', employeeSchema);

const createAdmin = async () => {
  try {
    console.log('👑 Creating Admin User');
    console.log('====================\n');
    
    // Connect to database
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect('mongodb+srv://innovati:1923036e@innovaticluster.fxm3i6t.mongodb.net/tourism_website?retryWrites=true&w=majority');
    console.log('✅ Connected to MongoDB');
    
    // Delete existing admin if any
    await Employee.deleteMany({ username: 'touch' });
    console.log('🗑️  Deleted any existing admin user(s)');
    
    // Create admin user
    console.log('👤 Creating admin user...');
    const adminUser = await Employee.create({
      username: 'touch',
      password: 'touch123',
      name: 'Touch Elzenouki',
      personalPhone: '+201281197479',
      position: 'مدير عام',
      role: 'مدير',
      baseSalary: 10000,
      employmentDate: new Date(),
      status: 'نشط',
    });
    
    console.log('✅ Admin user created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('   Username: touch');
    console.log('   Password: touch123');
    
    // Test the password
    console.log('\n🧪 Testing password...');
    const testUser = await Employee.findOne({ username: 'touch' }).select('+password');
    const isPasswordValid = await testUser.comparePassword('touch123');
    console.log(`   Password test: ${isPasswordValid ? '✅ VALID' : '❌ INVALID'}`);
    
    if (isPasswordValid) {
      console.log('\n🎉 SUCCESS! Admin user is ready!');
      console.log('\n📝 Next steps:');
      console.log('   1. Create a .env file with JWT secrets');
      console.log('   2. Start your backend server');
      console.log('   3. Login with: touch / touch123');
    }
    
  } catch (error) {
    console.error('🔴 Error:', error.message);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
      console.log('\n🔌 Disconnected from MongoDB');
    }
    process.exit(0);
  }
};

// Run the admin creation
createAdmin();
