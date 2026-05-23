# StyleScan Backend API 🛍️

Node.js + Express + TypeScript + MongoDB + Gemini AI

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Framework | Express.js |
| Language | TypeScript |
| Database | MongoDB + Mongoose |
| AI | Google Gemini 1.5 Flash |
| Storage | Cloudinary |
| Auth | JWT (Access + Refresh tokens) |
| Logging | Winston |

---

## Project Structure

```
src/
├── config/
│   ├── db.ts              ← MongoDB connection
│   ├── cloudinary.ts      ← Cloudinary setup
│   └── gemini.ts          ← Gemini AI setup
├── models/
│   ├── User.ts            ← User schema
│   ├── Look.ts            ← Celebrity look schema
│   ├── Product.ts         ← Product + prices schema
│   └── index.ts           ← PriceHistory, Notification, Wishlist, Influencer
├── controllers/
│   ├── authController.ts
│   ├── looksController.ts
│   ├── uploadController.ts
│   ├── productsController.ts
│   ├── stylistController.ts
│   └── userController.ts
├── services/
│   ├── geminiService.ts       ← All Gemini AI calls
│   ├── cloudinaryService.ts   ← Image upload/delete
│   └── notificationService.ts ← Push notifications
├── middleware/
│   ├── auth.ts            ← JWT protection
│   ├── upload.ts          ← Multer file handling
│   └── rateLimiter.ts     ← Rate limiting
├── routes/
│   ├── auth.ts
│   ├── looks.ts
│   ├── upload.ts
│   ├── products.ts
│   ├── stylist.ts
│   └── user.ts
├── utils/
│   ├── logger.ts          ← Winston logger
│   ├── response.ts        ← API response helpers
│   └── jwt.ts             ← JWT helpers
├── types/
│   └── index.ts           ← All TypeScript types
├── app.ts                 ← Express app
└── server.ts              ← Entry point
```

---

## Setup Instructions

### Step 1 — Install dependencies
```bash
npm install
```

### Step 2 — Create .env file
```bash
cp .env.example .env
```

Then fill in your values in `.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your_secret_here
JWT_REFRESH_SECRET=your_refresh_secret
GEMINI_API_KEY=your_gemini_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### Step 3 — Get your API keys

**Gemini API Key (Free):**
1. Go to https://aistudio.google.com
2. Click "Get API Key"
3. Copy the key

**MongoDB Atlas (Free):**
1. Go to https://mongodb.com/atlas
2. Create free cluster
3. Click "Connect" → "Connect your application"
4. Copy connection string

**Cloudinary (Free):**
1. Go to https://cloudinary.com
2. Create free account
3. Dashboard → Copy Cloud Name, API Key, API Secret

### Step 4 — Run development server
```bash
npm run dev
```

### Step 5 — Build for production
```bash
npm run build
npm start
```

---

## API Endpoints

### Auth
```
POST   /api/auth/register          Create account
POST   /api/auth/login             Login
POST   /api/auth/refresh           Refresh access token
GET    /api/auth/me                Get my profile
PUT    /api/auth/update-profile    Update profile
PUT    /api/auth/change-password   Change password
```

### Looks (Celebrity Feed)
```
GET    /api/looks/trending         Get trending looks
GET    /api/looks/search?q=...     Search looks
GET    /api/looks/:id              Get look by ID
POST   /api/looks                  Create look (influencer/admin)
POST   /api/looks/:id/like         Toggle like
POST   /api/looks/:id/save         Toggle save
```

### Upload & AI Analysis
```
POST   /api/upload/analyze         Upload image → AI analysis
POST   /api/upload/analyze-url     Analyze from URL
```

### Products
```
GET    /api/products/search        Search products
GET    /api/products/alternatives  Budget alternatives
GET    /api/products/:id           Get product
GET    /api/products/:id/price-compare   Price comparison
GET    /api/products/:id/price-history   Price history
POST   /api/products               Create product (admin)
PUT    /api/products/:id           Update product (admin)
```

### AI Stylist
```
GET    /api/stylist/suggestions         Quick suggestions
POST   /api/stylist/chat                Chat with AI stylist
POST   /api/stylist/celebrity-style     Get celebrity style
POST   /api/stylist/check-outfit        Check outfit compatibility
DELETE /api/stylist/clear-session       Clear chat history
```

### User
```
GET    /api/user/wishlist               Get wishlist
POST   /api/user/wishlist               Add to wishlist
DELETE /api/user/wishlist/:productId    Remove from wishlist
GET    /api/user/notifications          Get notifications
PUT    /api/user/notifications/read-all Mark all read
PUT    /api/user/notifications/:id/read Mark one read
PUT    /api/user/avatar                 Update avatar
GET    /api/user/style-profile          Get style profile
```

---

## Example API Calls

### Register
```json
POST /api/auth/register
{
  "name": "Aryan Sharma",
  "email": "aryan@example.com",
  "password": "password123"
}
```

### Analyze Outfit (multipart/form-data)
```
POST /api/upload/analyze
Authorization: Bearer <token>
Body: form-data → image: <file>
```

### Chat with AI Stylist
```json
POST /api/stylist/chat
Authorization: Bearer <token>
{
  "message": "Show me Virat Kohli style under ₹3000",
  "sessionId": "optional-session-id"
}
```

### Get Celebrity Style
```json
POST /api/stylist/celebrity-style
Authorization: Bearer <token>
{
  "celebrity": "Deepika Padukone",
  "occasion": "Airport Look",
  "budget": 6000
}
```

---

## Health Check
```
GET /health
```
Returns server status, environment, and timestamp.

---

## Rate Limits

| Endpoint Type | Limit |
|---|---|
| General API | 100 requests / 15 min |
| Auth endpoints | 10 requests / 15 min |
| AI endpoints | 20 requests / hour |
