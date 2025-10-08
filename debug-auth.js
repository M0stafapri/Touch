/**
 * Debug script to test authentication flow
 * Run this script to check if the backend is working and tokens are valid
 */

const API_BASE_URL = 'http://localhost:3000/api/v1';

async function testBackendConnection() {
  console.log('🔍 Testing backend connection...');
  
  try {
    const response = await fetch(`${API_BASE_URL}/employees/health`);
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Backend is running:', data);
      return true;
    } else {
      console.log('❌ Backend health check failed:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Backend connection failed:', error.message);
    return false;
  }
}

async function testLogin() {
  console.log('\n🔐 Testing login...');
  
  try {
    const response = await fetch(`${API_BASE_URL}/employees/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123'
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Login successful');
      console.log('📝 Token preview:', data.data.token.substring(0, 50) + '...');
      console.log('📝 Refresh token preview:', data.data.refreshToken.substring(0, 50) + '...');
      return data.data;
    } else {
      const errorData = await response.json();
      console.log('❌ Login failed:', errorData.message);
      return null;
    }
  } catch (error) {
    console.log('❌ Login request failed:', error.message);
    return null;
  }
}

async function testTokenValidation(token) {
  console.log('\n🔍 Testing token validation...');
  
  try {
    const response = await fetch(`${API_BASE_URL}/employees`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      }
    });
    
    if (response.ok) {
      console.log('✅ Token is valid');
      return true;
    } else {
      const errorData = await response.json();
      console.log('❌ Token validation failed:', errorData.message);
      return false;
    }
  } catch (error) {
    console.log('❌ Token validation request failed:', error.message);
    return false;
  }
}

async function testTokenRefresh(refreshToken) {
  console.log('\n🔄 Testing token refresh...');
  
  try {
    const response = await fetch(`${API_BASE_URL}/employees/refresh-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Token refresh successful');
      console.log('📝 New token preview:', data.data.token.substring(0, 50) + '...');
      return data.data;
    } else {
      const errorData = await response.json();
      console.log('❌ Token refresh failed:', errorData.message);
      return null;
    }
  } catch (error) {
    console.log('❌ Token refresh request failed:', error.message);
    return null;
  }
}

async function main() {
  console.log('🚀 Starting authentication debug...\n');
  
  // Test backend connection
  const isBackendRunning = await testBackendConnection();
  if (!isBackendRunning) {
    console.log('\n❌ Backend is not running. Please start the backend server first.');
    console.log('   Run: cd backend && npm start');
    return;
  }
  
  // Test login
  const loginData = await testLogin();
  if (!loginData) {
    console.log('\n❌ Login failed. Please check your credentials.');
    return;
  }
  
  // Test token validation
  const isTokenValid = await testTokenValidation(loginData.token);
  if (!isTokenValid) {
    console.log('\n❌ Token validation failed. This might be the source of your "Invalid token" error.');
    return;
  }
  
  // Test token refresh
  const refreshData = await testTokenRefresh(loginData.refreshToken);
  if (!refreshData) {
    console.log('\n❌ Token refresh failed. This might cause authentication issues.');
    return;
  }
  
  console.log('\n✅ All authentication tests passed!');
  console.log('💡 If you\'re still seeing "Invalid token" errors, check:');
  console.log('   1. Frontend localStorage for corrupted tokens');
  console.log('   2. Browser console for network errors');
  console.log('   3. Backend logs for authentication errors');
}

// Run the debug script
main().catch(console.error); 