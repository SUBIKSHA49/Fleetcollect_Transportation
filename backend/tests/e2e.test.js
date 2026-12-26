const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const mongoose = require('mongoose');
const ExcelJS = require('exceljs');

// Isolate test DB and test Excel file
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/vehicle_collection_e2e_test';
process.env.JWT_SECRET = 'e2e_test_secret_2026';
process.env.EXCEL_FILE_PATH = path.resolve(__dirname, '../exports/e2e_test_collections.xlsx');

const { connectDB } = require('../src/config/db');
const { createApp } = require('../src/app');

function requestJson(server, method, urlPath, body, token) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (payload) headers['Content-Length'] = Buffer.byteLength(payload);
    if (token) headers.Authorization = `Bearer ${token}`;

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: urlPath,
        method,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let parsed = null;
          try {
            parsed = JSON.parse(raw);
          } catch {
            parsed = raw;
          }
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  let server;
  try {
    await connectDB(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();

    if (fs.existsSync(process.env.EXCEL_FILE_PATH)) {
      fs.unlinkSync(process.env.EXCEL_FILE_PATH);
    }

    const app = createApp();
    server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    console.log('1. Testing unauthenticated access protection...');
    const unauth = await requestJson(server, 'GET', '/api/vehicles');
    assert.strictEqual(unauth.status, 401);

    console.log('2. Testing Gmail-only registration/login and Indian mobile rules...');
    const nonGmailRes = await requestJson(server, 'POST', '/api/auth/register', {
      name: 'Invalid Domain',
      email: 'ops.manager@fleettest.com',
      password: 'SecurePassword123',
    });
    assert.strictEqual(nonGmailRes.status, 400, 'Non-Gmail domain must be rejected');

    const regRes = await requestJson(server, 'POST', '/api/auth/register', {
      name: 'Operations Manager',
      email: 'ops.manager@gmail.com',
      password: 'SecurePassword123',
    });
    assert.strictEqual(regRes.status, 201);
    const token = regRes.data.token;

    const badMobileRes = await requestJson(
      server,
      'POST',
      '/api/masters/drivers',
      { name: 'Invalid Mobile Driver', mobile: '1234567890' },
      token
    );
    assert.strictEqual(badMobileRes.status, 400, 'Non-Indian mobile starting with 1 must be rejected');

    console.log('3. Testing Page 1: One Trip per Day Lock Logic...');
    const vehiclePayload = {
      date: '2026-11-20',
      type: 'Truck',
      registrationNumber: 'tn01ab9876',
      ownerName: 'Rajesh Kumar',
      area: 'North Zone',
      driver: 'Murugan S',
      driverMobile: '9876543210',
      loaderTLName: 'Karthik R',
      loaderName: 'Suresh M',
      loaderMobile: '9876543211',
      loader2Name: 'Vignesh P',
      loader2Mobile: '9876543212',
      startingKilometer: 45000,
      idempotencyKey: 'veh-idem-test-001',
    };

    const vehRes = await requestJson(server, 'POST', '/api/vehicles', vehiclePayload, token);
    assert.strictEqual(vehRes.status, 201);
    const recordId = vehRes.data.data.recordId;
    assert.strictEqual(vehRes.data.data.isLocked, true, 'New vehicle trip must be locked for the day');

    // Attempting to create another trip on the same day should return the active locked trip
    const secondTripRes = await requestJson(server, 'POST', '/api/vehicles', {
      ...vehiclePayload,
      registrationNumber: 'TN02XY9999',
      idempotencyKey: 'different-trip',
    }, token);
    assert.strictEqual(secondTripRes.status, 200);
    assert.strictEqual(secondTripRes.data.alreadyLocked, true, 'Must enforce one active locked combo per day');

    console.log('4. Testing Page 2: Optional Lat/Long & Plan of the Day sorted ascending from Coimbatore...');
    // Shop 1: Gandhipuram, Coimbatore (lat: 11.0180, lng: 76.9650) -> ~1 km from Coimbatore center (11.0168, 76.9558)
    const shop1Res = await requestJson(
      server,
      'POST',
      '/api/collections',
      {
        vehicleRecordId: recordId,
        vehicleNumber: 'TN01AB9876',
        shopNumber: 'SHP-101',
        areaDetails: 'Gandhipuram, Coimbatore',
        supervisorName: 'Arun Prasad',
        supervisorMobile: '9123456780',
        latitude: 11.0180,
        longitude: 76.9650,
      },
      token
    );
    assert.strictEqual(shop1Res.status, 201);
    const col1Id = shop1Res.data.data.collectionId;
    assert.ok(shop1Res.data.data.distanceFromCoimbatore < 5, 'Shop 1 must be close to Coimbatore (~1 km)');

    // Shop 2: Tiruppur (lat: 11.1085, lng: 77.3411) -> ~43 km from Coimbatore center
    const shop2Res = await requestJson(
      server,
      'POST',
      '/api/collections',
      {
        vehicleRecordId: recordId,
        vehicleNumber: 'TN01AB9876',
        shopNumber: 'SHP-102',
        areaDetails: 'Kumaran Road, Tiruppur',
        supervisorName: 'Murugan P',
        supervisorMobile: '9123456781',
        latitude: 11.1085,
        longitude: 77.3411,
      },
      token
    );
    assert.strictEqual(shop2Res.status, 201);

    // Shop 3: Without latitude/longitude (OPTIONAL check)
    const shop3Res = await requestJson(
      server,
      'POST',
      '/api/collections',
      {
        vehicleRecordId: recordId,
        vehicleNumber: 'TN01AB9876',
        shopNumber: 'SHP-103',
        areaDetails: 'Avinashi Road Corner',
        supervisorName: 'Ramesh K',
        supervisorMobile: '9123456782',
        latitude: '',
        longitude: '',
      },
      token
    );
    assert.strictEqual(shop3Res.status, 201, 'Shop with empty coordinates must be accepted successfully');
    assert.strictEqual(shop3Res.data.data.latitude, null);
    assert.strictEqual(shop3Res.data.data.longitude, null);

    // Verify Plan of the Day sorting (ascending distance from Coimbatore)
    const listRes = await requestJson(server, 'GET', `/api/collections/vehicle/${recordId}`, null, token);
    assert.strictEqual(listRes.status, 200);
    const sortedShops = listRes.data.data;
    assert.strictEqual(sortedShops[0].shopNumber, 'SHP-101', 'First stop must be closest to Coimbatore (Gandhipuram)');
    assert.strictEqual(sortedShops[1].shopNumber, 'SHP-102', 'Second stop must be farther (Tiruppur)');
    assert.strictEqual(sortedShops[2].shopNumber, 'SHP-103', 'Third stop is without coordinates');

    console.log('5. Testing Page 3: Material Collection & Conversions...');
    const mat1Res = await requestJson(
      server,
      'PUT',
      `/api/collections/${col1Id}/materials`,
      {
        imfsActual: 100,
        beerActual: 200,
        iflActual: 100,
        wineActual: 50,
        scrapActual: 20,
      },
      token
    );
    assert.strictEqual(mat1Res.status, 200);
    assert.strictEqual(mat1Res.data.data.collection.totalCalculatedCollectionKg, 172);

    console.log('6. Testing Save and Exit (Releasing Lock)...');
    const releaseRes = await requestJson(server, 'POST', `/api/vehicles/${recordId}/release-lock`, {}, token);
    assert.strictEqual(releaseRes.status, 200);
    assert.strictEqual(releaseRes.data.data.isLocked, false);
    assert.strictEqual(releaseRes.data.data.tripStatus, 'completed');

    console.log('7. Testing Masters CRUD (Shops, Loaders, Drivers, Vehicles, Areas) & Change Area...');
    const shopMRes = await requestJson(
      server,
      'POST',
      '/api/masters/shops',
      { shopNumber: 'shp-23', area: 'cbe east' },
      token
    );
    assert.strictEqual(shopMRes.status, 201);

    const loaderMRes = await requestJson(
      server,
      'POST',
      '/api/masters/loaders',
      { name: 'Karthik TL', mobile: '9876543211' },
      token
    );
    assert.strictEqual(loaderMRes.status, 201);

    const driverMRes = await requestJson(
      server,
      'POST',
      '/api/masters/drivers',
      { name: 'Ram', mobile: '9876543210' },
      token
    );
    assert.strictEqual(driverMRes.status, 201);

    const vehMRes = await requestJson(
      server,
      'POST',
      '/api/masters/vehicles',
      { vehicleType: 'Truck', vehicleNumber: 'TN3445887', ownerName: 'Bala' },
      token
    );
    assert.strictEqual(vehMRes.status, 201);

    const zoneShopsRes = await requestJson(server, 'GET', '/api/masters/shops?area=cbe%20east', null, token);
    assert.strictEqual(zoneShopsRes.status, 200);
    assert.strictEqual(zoneShopsRes.data.data.length, 1);
    assert.strictEqual(zoneShopsRes.data.data[0].shopNumber, 'shp-23');

    const emptyZoneRes = await requestJson(server, 'GET', '/api/masters/shops?area=cbe%20west', null, token);
    assert.strictEqual(emptyZoneRes.status, 200);
    assert.strictEqual(emptyZoneRes.data.data.length, 0);

    const changeAreaRes = await requestJson(
      server,
      'PATCH',
      `/api/vehicles/${recordId}/area`,
      { area: 'cbe east' },
      token
    );
    assert.strictEqual(changeAreaRes.status, 200);
    assert.strictEqual(changeAreaRes.data.data.area, 'cbe east');

    console.log('8. Testing Excel Workbook Output with optional coordinates...');
    assert.ok(fs.existsSync(process.env.EXCEL_FILE_PATH), 'Excel file must exist');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(process.env.EXCEL_FILE_PATH);
    const novSheet = wb.getWorksheet('Nov 2026');
    assert.ok(novSheet, 'Nov 2026 worksheet must exist');

    console.log('\nALL TESTS PASSED: ONE TRIP PER DAY, LOCK RELEASE, OPTIONAL COORDS, & ASCENDING PLAN OF THE DAY FROM COIMBATORE!');
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
    if (fs.existsSync(process.env.EXCEL_FILE_PATH)) {
      fs.unlinkSync(process.env.EXCEL_FILE_PATH);
    }
  }
}

runTests().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});
