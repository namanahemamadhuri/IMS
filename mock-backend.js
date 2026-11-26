/**
 * Zero-Dependency Node.js Reference API Backend for University Flight System
 * Listens on http://localhost:5000
 * Implements all endpoints required by the specification.
 */

const http = require('http');

const PORT = 5000;

// In-Memory Database for Academic Demonstrations
let users = [
  { id: 'usr-1', name: 'Alexander Wright', email: 'traveler@skywings.com', password: 'password123', phone: '+1 (555) 019-2834', role: 'user' },
  { id: 'admin-1', name: 'Operations Chief', email: 'admin@skywings.com', password: 'admin123', phone: '+1 (800) 555-0100', role: 'admin' }
];

let flights = [
  {
    id: 'FL-801',
    flightNumber: 'SW-801',
    airline: 'SkyWings Airline',
    from: 'JFK',
    fromCity: 'New York (JFK)',
    to: 'LHR',
    toCity: 'London Heathrow (LHR)',
    departureTime: '08:30 AM',
    arrivalTime: '08:45 PM',
    duration: '7h 15m',
    price: 520,
    availableSeats: 14,
    totalSeats: 220,
    cabinClass: 'Economy',
    stops: 0,
    aircraft: 'Airbus A350-900',
    amenities: ['High-speed Wi-Fi', 'Hot Meal & Beverages', 'USB Power', '2x 23kg Checked Bags']
  },
  {
    id: 'FL-402',
    flightNumber: 'EK-204',
    airline: 'Emirates Express',
    from: 'JFK',
    fromCity: 'New York (JFK)',
    to: 'DXB',
    toCity: 'Dubai Intl (DXB)',
    departureTime: '11:15 AM',
    arrivalTime: '07:45 AM',
    duration: '12h 30m',
    price: 780,
    availableSeats: 8,
    totalSeats: 350,
    cabinClass: 'Economy',
    stops: 0,
    aircraft: 'Boeing 777-300ER',
    amenities: ['Award-winning ICE Entertainment', 'Gourmet Meals', 'Free Wi-Fi', 'Baggage 30kg']
  },
  {
    id: 'FL-103',
    flightNumber: 'QR-702',
    airline: 'Qatar Airways',
    from: 'LHR',
    fromCity: 'London Heathrow (LHR)',
    to: 'SIN',
    toCity: 'Singapore Changi (SIN)',
    departureTime: '02:00 PM',
    arrivalTime: '09:30 AM',
    duration: '13h 30m',
    price: 690,
    availableSeats: 5,
    totalSeats: 280,
    cabinClass: 'Economy',
    stops: 0,
    aircraft: 'Boeing 787-9 Dreamliner',
    amenities: ['Oryx One Screen', 'Signature Cuisine', 'AC Power Outlet', 'Baggage 30kg']
  },
  {
    id: 'FL-504',
    flightNumber: 'SQ-026',
    airline: 'Singapore Airlines',
    from: 'SIN',
    fromCity: 'Singapore Changi (SIN)',
    to: 'HND',
    toCity: 'Tokyo Haneda (HND)',
    departureTime: '09:40 AM',
    arrivalTime: '05:25 PM',
    duration: '6h 45m',
    price: 430,
    availableSeats: 22,
    totalSeats: 260,
    cabinClass: 'Economy',
    stops: 0,
    aircraft: 'Airbus A350-900',
    amenities: ['KrisWorld Cinema', 'Complimentary Meal', 'Wi-Fi Available', 'Baggage 25kg']
  },
  {
    id: 'FL-305',
    flightNumber: 'BA-178',
    airline: 'British Airways',
    from: 'JFK',
    fromCity: 'New York (JFK)',
    to: 'CDG',
    toCity: 'Paris Charles de Gaulle (CDG)',
    departureTime: '06:45 PM',
    arrivalTime: '07:50 AM',
    duration: '7h 05m',
    price: 495,
    availableSeats: 18,
    totalSeats: 210,
    cabinClass: 'Economy',
    stops: 0,
    aircraft: 'Boeing 777-200',
    amenities: ['Full Bar & Dining', 'In-seat Power', 'Personal HD Touchscreen']
  },
  {
    id: 'FL-906',
    flightNumber: 'DL-440',
    airline: 'Delta Air Lines',
    from: 'LAX',
    fromCity: 'Los Angeles (LAX)',
    to: 'HND',
    toCity: 'Tokyo Haneda (HND)',
    departureTime: '12:20 PM',
    arrivalTime: '04:55 PM',
    duration: '11h 35m',
    price: 610,
    availableSeats: 3,
    totalSeats: 290,
    cabinClass: 'Economy',
    stops: 0,
    aircraft: 'Airbus A330-900neo',
    amenities: ['Delta Studio Media', 'Free Mobile Messaging', 'Starbucks Coffee']
  }
];

let bookings = [
  {
    id: 'BK-948102',
    bookingReference: 'SKW-78291',
    flight: flights[0],
    passengers: [
      { name: 'Alexander Wright', age: 29, gender: 'Male', seatNumber: '12A' }
    ],
    totalAmount: 520,
    status: 'CONFIRMED',
    travelDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
    bookingDate: new Date(Date.now() - 86400000 * 2).toISOString(),
    paymentStatus: 'PAID'
  }
];

let payments = [];
let reviews = [];

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        resolve({});
      }
    });
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // --- 1. Authentication Endpoints ---
  // POST /api/auth/register
  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await parseBody(req);
    const existing = users.find(u => u.email === body.email);
    if (existing) {
      return sendJson(res, 400, { success: false, message: 'Email address already in use.' });
    }
    const newUser = {
      id: 'usr-' + (users.length + 1),
      name: body.name,
      email: body.email,
      phone: body.phone,
      password: body.password,
      role: 'user'
    };
    users.push(newUser);
    return sendJson(res, 201, {
      success: true,
      message: 'Account registered successfully!',
      user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role }
    });
  }

  // POST /api/auth/login
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await parseBody(req);
    const user = users.find(u => u.email === body.email && u.password === body.password);
    if (!user) {
      return sendJson(res, 401, { success: false, message: 'Invalid email or password.' });
    }
    return sendJson(res, 200, {
      success: true,
      token: 'jwt-token-commercial-' + user.id + '-' + Date.now(),
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  }

  // GET /api/auth/profile
  if (pathname === '/api/auth/profile' && method === 'GET') {
    // Return sample profile or decoded user
    return sendJson(res, 200, {
      success: true,
      user: users[0]
    });
  }

  // --- 2. Flights Endpoints ---
  // GET /api/flights
  if (pathname === '/api/flights' && method === 'GET') {
    const from = parsedUrl.searchParams.get('from');
    const to = parsedUrl.searchParams.get('to');
    let results = flights;
    if (from) {
      results = results.filter(f => f.from.toLowerCase().includes(from.toLowerCase()));
    }
    if (to) {
      results = results.filter(f => f.to.toLowerCase().includes(to.toLowerCase()));
    }
    return sendJson(res, 200, { success: true, flights: results, count: results.length });
  }

  // GET /api/flights/:id
  if (pathname.startsWith('/api/flights/') && method === 'GET') {
    const id = pathname.split('/')[3];
    const flight = flights.find(f => f.id === id);
    if (!flight) {
      return sendJson(res, 404, { success: false, message: 'Flight not found.' });
    }
    return sendJson(res, 200, { success: true, flight });
  }

  // POST /api/flights (Admin add flight)
  if (pathname === '/api/flights' && method === 'POST') {
    const body = await parseBody(req);
    const newFlight = {
      ...body,
      id: 'FL-' + (flights.length + 100),
      stops: body.stops || 0
    };
    flights.unshift(newFlight);
    return sendJson(res, 201, { success: true, flight: newFlight, message: 'Flight schedule added successfully.' });
  }

  // --- 3. Bookings Endpoints ---
  // POST /api/bookings
  if (pathname === '/api/bookings' && method === 'POST') {
    const body = await parseBody(req);
    const newBooking = {
      id: 'BK-' + Math.floor(100000 + Math.random() * 900000),
      bookingReference: 'SKW-' + Math.floor(10000 + Math.random() * 90000),
      flight: body.flight || flights[0],
      passengers: body.passengers || [],
      totalAmount: body.totalAmount || 520,
      status: 'CONFIRMED',
      travelDate: body.travelDate || new Date().toISOString().split('T')[0],
      bookingDate: new Date().toISOString(),
      paymentStatus: 'PAID'
    };
    bookings.unshift(newBooking);
    return sendJson(res, 201, { success: true, booking: newBooking, message: 'Reservation confirmed.' });
  }

  // GET /api/bookings/my
  if (pathname === '/api/bookings/my' && method === 'GET') {
    return sendJson(res, 200, { success: true, bookings });
  }

  // GET /api/bookings/:id
  if (pathname.startsWith('/api/bookings/') && !pathname.endsWith('/cancel') && method === 'GET') {
    const id = pathname.split('/')[3];
    const booking = bookings.find(b => b.id === id);
    if (!booking) return sendJson(res, 404, { success: false, message: 'Booking not found.' });
    return sendJson(res, 200, { success: true, booking });
  }

  // PATCH /api/bookings/:id/cancel
  if (pathname.startsWith('/api/bookings/') && pathname.endsWith('/cancel') && (method === 'PATCH' || method === 'POST')) {
    const id = pathname.split('/')[3];
    const booking = bookings.find(b => b.id === id);
    if (booking) {
      booking.status = 'CANCELLED';
      return sendJson(res, 200, { success: true, message: 'Booking cancelled successfully.', booking });
    }
    return sendJson(res, 404, { success: false, message: 'Booking not found.' });
  }

  // --- 4. Payments Endpoints ---
  // POST /api/payments
  if (pathname === '/api/payments' && method === 'POST') {
    const body = await parseBody(req);
    const payment = {
      id: 'TXN-' + Math.floor(10000000 + Math.random() * 90000000),
      bookingId: body.bookingId,
      amount: body.amount,
      paymentMethod: body.paymentMethod || 'CARD',
      status: 'COMPLETED',
      timestamp: new Date().toISOString()
    };
    payments.push(payment);
    return sendJson(res, 200, {
      success: true,
      transactionId: payment.id,
      amount: payment.amount,
      message: 'Payment received and cleared.'
    });
  }

  // GET /api/payments/my
  if (pathname === '/api/payments/my' && method === 'GET') {
    return sendJson(res, 200, { success: true, payments });
  }

  // --- 5. Reviews Endpoints ---
  if (pathname === '/api/reviews' && method === 'POST') {
    const body = await parseBody(req);
    reviews.push(body);
    return sendJson(res, 201, { success: true, message: 'Review recorded.' });
  }

  if (pathname.startsWith('/api/reviews/flight/') && method === 'GET') {
    const flightId = pathname.split('/')[4];
    const flightReviews = reviews.filter(r => r.flightId === flightId);
    return sendJson(res, 200, { success: true, reviews: flightReviews });
  }

  // 404 for unknown endpoints
  sendJson(res, 404, { success: false, message: `Route ${method} ${pathname} not found.` });
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 SkyWings API Reference Backend Running`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`✅ All endpoints ready for university testing`);
  console.log(`=======================================================`);
});
