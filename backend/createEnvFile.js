const fs = require('fs');

const envContent = `# JWT Configuration
JWT_SECRET=tourism-management-system-jwt-secret-key-2024-very-secure-random-string-12345abcdefghijklmnopqrstuvwxyz
REFRESH_TOKEN_SECRET=tourism-management-system-refresh-token-secret-key-2024-very-secure-random-string-67890abcdefghijklmnopqrstuvwxyz
JWT_EXPIRES_IN=1d

# MongoDB Configuration
MONGODB_URI=mongodb+srv://innovati:1923036e@innovaticluster.fxm3i6t.mongodb.net/tourism_website?retryWrites=true&w=majority

# Server Configuration
PORT=3000
NODE_ENV=development

# Cloudinary Configuration (optional)
# CLOUDINARY_CLOUD_NAME=your-cloud-name
# CLOUDINARY_API_KEY=your-api-key
# CLOUDINARY_API_SECRET=your-api-secret`;

try {
  fs.writeFileSync('.env', envContent);
  console.log('✅ .env file created successfully!');
  console.log('📁 Location: backend/.env');
  console.log('\n📋 Environment variables set:');
  console.log('   ✅ JWT_SECRET');
  console.log('   ✅ REFRESH_TOKEN_SECRET');
  console.log('   ✅ MONGODB_URI');
  console.log('   ✅ PORT');
  console.log('   ✅ NODE_ENV');
} catch (error) {
  console.error('❌ Error creating .env file:', error.message);
}
