const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000/api';

// Test data for creating an employee
const testEmployeeData = {
  name: "أحمد محمد علي",
  username: "ahmed_test",
  password: "password123",
  personalPhone: "01234567890",
  position: "مندوب مبيعات",
  employmentDate: "2024-01-15",
  baseSalary: 5000,
  commissionRate: 10,
  managedPhones: ["01234567891", "01234567892"],
  role: "موظف"
};

async function testEmployeeCreation() {
  try {
    console.log('🧪 Testing Employee Creation API...');
    console.log('📝 Test data:', JSON.stringify(testEmployeeData, null, 2));
    
    // First, try to login to get a token (you'll need to provide valid credentials)
    console.log('\n🔐 Attempting to login...');
    const loginResponse = await axios.post(`${API_BASE_URL}/v1/employees/login`, {
      username: "Sasa", // Replace with actual admin username
      password: "12345678" // Replace with actual admin password
    });
    
    const token = loginResponse.data.data.token;
    console.log('✅ Login successful, token received');
    
    // Test employee creation
    console.log('\n👤 Creating employee...');
    const createResponse = await axios.post(`${API_BASE_URL}/v1/employees/register`, testEmployeeData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Employee created successfully!');
    console.log('📊 Response:', JSON.stringify(createResponse.data, null, 2));
    
    // Test getting all employees
    console.log('\n📋 Fetching all employees...');
    const employeesResponse = await axios.get(`${API_BASE_URL}/v1/employees`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Employees fetched successfully!');
    console.log(`📊 Total employees: ${employeesResponse.data.data.employees.length}`);
    
    // Test dashboard stats
    console.log('\n📊 Testing dashboard stats...');
    const statsResponse = await axios.get(`${API_BASE_URL}/v1/employees/dashboard/stats`);
    
    console.log('✅ Dashboard stats fetched successfully!');
    console.log('📊 Stats:', JSON.stringify(statsResponse.data, null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    if (error.response?.status === 401) {
      console.log('💡 Tip: Make sure you have valid admin credentials');
    }
  }
}

// Run the test
testEmployeeCreation(); 