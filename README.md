# Campus Shuttle Tracker

A real-time shuttle tracking and pickup-request app for a college campus.

## The problem
Our campus has two shuttles, but students had no way to know where they were or when they would come, and drivers could not see who was waiting. This was hardest when carrying heavy luggage from the hostel to the main gate before holidays. I built this app to solve that.

## Features
- Live shuttle location on a map, updated in real time over WebSockets
- Shuttle status with reasons (running, charging, driver on lunch break, driver absent, other), shown to students instantly
- Students drop a pin and send a pickup request, with an option to flag luggage
- Drivers see waiting students live and mark them as picked up
- Requests are blocked when a shuttle is not running
- JWT login with separate student and driver roles
- Demo mode that simulates a shuttle moving along a route

## Tech stack
React (Vite), Node.js, Express, MongoDB Atlas, Mongoose, Socket.IO, Leaflet and OpenStreetMap

## How it works
- The driver's phone streams GPS coordinates to the server through Socket.IO.
- The server broadcasts each update to all connected students, and saves the location to the database only every 10 seconds to reduce writes.
- Pickup requests are pushed to the driver of the chosen shuttle through a dedicated Socket.IO room.

## Run locally

### Server
1. Go to the server folder: `cd server`
2. Create a file named `.env` with these settings:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string_here
JWT_SECRET=any_long_random_text
CLIENT_URL=http://localhost:5173
```

3. Install packages: `npm install`
4. Create the demo shuttles and drivers: `npm run seed`
5. Start the server: `npm run dev`

### Client
1. Go to the client folder: `cd client`
2. Create a file named `.env` with this setting:

```
VITE_API_URL=http://localhost:5000
```

3. Install packages: `npm install`
4. Start the app: `npm run dev`

Open http://localhost:5173

## Demo accounts
- Driver: `driver1@test.com` / `driver123`
- Student: sign up from the login page

## Testing away from campus
Real GPS only moves when a driver is travelling, so the driver page has a "Demo: simulate movement" button that moves the shuttle along a sample route.