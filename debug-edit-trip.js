const fetch = require('node-fetch');

const API_BASE_URL = 'http://localhost:3000/api/v1';

async function debugEditTrip() {
  try {
    console.log('🔄 Starting comprehensive edit trip debugging...');
    
    // Step 1: Login
    console.log('\n1️⃣ Testing login...');
    const loginResponse = await fetch(`${API_BASE_URL}/employees/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'admin123'
      })
    });

    if (!loginResponse.ok) {
      const errorText = await loginResponse.text();
      console.error('❌ Login failed:', errorText);
      return;
    }

    const loginData = await loginResponse.json();
    const token = loginData.token;
    console.log('✅ Login successful, token received');

    // Step 2: Get trips
    console.log('\n2️⃣ Getting trips...');
    const tripsResponse = await fetch(`${API_BASE_URL}/trips/AllTrips`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!tripsResponse.ok) {
      const errorText = await tripsResponse.text();
      console.error('❌ Get trips failed:', errorText);
      return;
    }

    const tripsData = await tripsResponse.json();
    const trips = tripsData.data?.trips || [];

    if (trips.length === 0) {
      console.log('❌ No trips found');
      return;
    }

    const tripToEdit = trips[0];
    console.log('✅ Found trip to edit:', tripToEdit.tripNumber);
    console.log('✅ Trip ID:', tripToEdit.id);
    console.log('✅ Current trip data:', {
      customerName: tripToEdit.customerName,
      tripDate: tripToEdit.tripDate,
      tripType: tripToEdit.tripType,
      path: tripToEdit.path,
      supplier: tripToEdit.supplier,
      carType: tripToEdit.carType
    });

    // Step 3: Test different update scenarios
    console.log('\n3️⃣ Testing different update scenarios...');
    
    // Test 1: Minimal update (only customer name)
    console.log('\n🔄 Test 1: Minimal update (customer name only)');
    const minimalUpdate = {
      customerName: 'Test Customer Updated ' + Date.now()
    };
    
    const minimalResponse = await fetch(`${API_BASE_URL}/trips/${tripToEdit.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(minimalUpdate)
    });
    
    console.log('🔄 Minimal update response status:', minimalResponse.status);
    if (!minimalResponse.ok) {
      const errorText = await minimalResponse.text();
      console.error('❌ Minimal update failed:', errorText);
    } else {
      const minimalResult = await minimalResponse.json();
      console.log('✅ Minimal update successful:', minimalResult);
    }

    // Test 2: Full update with all fields
    console.log('\n🔄 Test 2: Full update with all fields');
    const fullUpdate = {
      customerName: 'Full Test Customer ' + Date.now(),
      customerPhone: '1234567890',
      customerWhatsApp: '0987654321',
      tripDate: new Date().toISOString(),
      tripType: 'ذهاب',
      path: 'Test Route Full Update',
      carType: 'H1',
      commercialPrice: 100,
      tripPrice: 150,
      paidAmount: 50,
      quantity: 1,
      commission: 50,
      driverName: 'Test Driver Full',
      driverPhone: '1111111111',
      isSettled: false
    };
    
    const fullResponse = await fetch(`${API_BASE_URL}/trips/${tripToEdit.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(fullUpdate)
    });
    
    console.log('🔄 Full update response status:', fullResponse.status);
    if (!fullResponse.ok) {
      const errorText = await fullResponse.text();
      console.error('❌ Full update failed:', errorText);
    } else {
      const fullResult = await fullResponse.json();
      console.log('✅ Full update successful:', fullResult);
    }

    // Test 3: Update with supplier ID
    console.log('\n🔄 Test 3: Update with supplier ID');
    const supplierUpdate = {
      customerName: 'Supplier Test Customer ' + Date.now(),
      supplier: tripToEdit.supplier?.id || tripToEdit.supplier // Use existing supplier
    };
    
    const supplierResponse = await fetch(`${API_BASE_URL}/trips/${tripToEdit.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(supplierUpdate)
    });
    
    console.log('🔄 Supplier update response status:', supplierResponse.status);
    if (!supplierResponse.ok) {
      const errorText = await supplierResponse.text();
      console.error('❌ Supplier update failed:', errorText);
    } else {
      const supplierResult = await supplierResponse.json();
      console.log('✅ Supplier update successful:', supplierResult);
    }

    // Step 4: Verify final state
    console.log('\n4️⃣ Verifying final state...');
    const verifyResponse = await fetch(`${API_BASE_URL}/trips/trip/${tripToEdit.id}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (verifyResponse.ok) {
      const verifyData = await verifyResponse.json();
      const finalTrip = verifyData.data.trip;
      console.log('✅ Final trip state:', {
        customerName: finalTrip.customerName,
        tripDate: finalTrip.tripDate,
        tripType: finalTrip.tripType,
        path: finalTrip.path,
        supplier: finalTrip.supplier
      });
    }

    console.log('\n✅ Debugging completed!');

  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

debugEditTrip(); 