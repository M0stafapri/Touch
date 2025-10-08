// Usage: node fixSupplierAvailableCars.js
const mongoose = require('mongoose');
const Supplier = require('./models/Supplier');
const CarType = require('./models/CarType');
const connectDB = require('./config/db');

async function main() {
  // Connect to MongoDB
  await connectDB();
  console.log('Connected to MongoDB');

  // Fetch all valid car type names
  const validCarTypes = await CarType.find().distinct('name');
  console.log('Valid car types:', validCarTypes);

  // Fetch all suppliers
  const suppliers = await Supplier.find();
  let updatedCount = 0;

  for (const supplier of suppliers) {
    const original = supplier.availableCars || [];
    const filtered = original.filter(car => validCarTypes.includes(car));
    if (filtered.length !== original.length) {
      supplier.availableCars = filtered;
      await supplier.save();
      updatedCount++;
      console.log(`Updated supplier ${supplier.name} (${supplier._id}):`, {
        before: original,
        after: filtered
      });
    }
  }

  console.log(`Done. Updated ${updatedCount} suppliers.`);
  await mongoose.disconnect();
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
}); 