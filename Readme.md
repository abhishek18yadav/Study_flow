# StudyFlow
StudyFlow is a full-stack learning application that converts study materials into flashcards and multiple-choice quizzes. Users can upload PDF, DOCX, or image files, and the application extracts the content, divides it into topics, and generates revision material for each topic.

Features-
    User registration and sign-in
    Secure session authentication using HTTP-only cookies
    Upload PDF, DOCX, PNG, JPG, or WEBP files
    15 MB maximum file size
    Drag-and-drop or file-browser uploads
    Custom material titles
    Automatic topic and heading detection
    Flashcards containing key points and examples
    Ten-question multiple-choice quiz for every topic
    Server-side quiz grading
    Detailed quiz results and answer review
    Best score and attempt count for each quiz
    Material search by title or topic
    Material and attempt deletion
    Loading, validation, processing, and error states
    Local file storage fallback and optional Cloudinary storage
    Rule-based study generation fallback with optional AI generation

Application Flow
    A user registers or signs in.
    The user uploads a PDF, DOCX, or image.
    The backend extracts text and font or line-size information.
    The text is divided into topics based on headings.
    For each topic, StudyFlow creates:
        Key points
        A practical example
        Ten multiple-choice questions
    The user reviews topic flashcards.
    The user selects a quiz and answers all questions.
    The backend calculates the score.
    The user can review correct and incorrect answers.

Tech Stack

Frontend
    React 19
    React Router
    Vite
    Tailwind CSS
    Axios
    Lucide React
    React Hot Toast
Backend
    Node.js 20 or newer
    Express
    MongoDB
    Mongoose
    JWT authentication
    bcrypt password hashing
    Multer
    PDF.js
    Mammoth
    Tesseract.js
    JSZip
    Cloudinary
    OpenAI-compatible Chat Completions APIs
    

Requirements
    Node.js 20 or newer
    npm
    MongoDB
    Optional: Cloudinary account
    Optional: OpenAI or another OpenAI-compatible AI API

Installation
1. Clone the repository
2. Install backend dependencies
3. Install frontend dependencies

Backend Environment Variables
    Create backend/.env:
    PORT=5000
    MONGODB_URI=mongodb://127.0.0.1:27017/studyflow
    JWT_SECRET=replace-with-a-long-random-secret
    CLIENT_URL=http://localhost:5173
    COOKIE_SECURE=false

    CLOUDINARY_CLOUD_NAME=
    CLOUDINARY_API_KEY=
    CLOUDINARY_API_SECRET=

    AI_API_KEY=
    AI_BASE_URL=https://api.openai.com/v1
    AI_MODEL=gpt-4o-mini

Environment variable descriptions
    PORT: Express server port. The default is 5000.
    MONGODB_URI: MongoDB connection string.
    JWT_SECRET: Secret used to sign JWT session cookies.
    CLIENT_URL: Allowed frontend origin. Multiple origins can be separated by commas.
    COOKIE_SECURE: Set to false for local HTTP development. Secure cookies are used by default.
    CLOUDINARY_CLOUD_NAME: Cloudinary cloud name.
    CLOUDINARY_API_KEY: Cloudinary API key.
    CLOUDINARY_API_SECRET: Cloudinary API secret.
    AI_API_KEY: API key for an OpenAI-compatible service.
    AI_BASE_URL: OpenAI-compatible API base URL.
    AI_MODEL: Chat model used to generate study content. The model should support JSON and image input if image vision fallback is used.

Frontend Environment Variables
    Create frontend/.env.local when the frontend is not using Vite's default proxy:
    VITE_API_URL=/api
    BACKEND_URL=http://localhost:5000

VITE_API_URL defines the API base URL used by Axios.
BACKEND_URL tells the Vite development server where the Express backend is running.

Running the Application
Start MongoDB locally or provide a remote MongoDB connection.

Start the backend:
cd backend
node server.js

The API runs at: http://localhost:5000

Start the frontend in another terminal:
cd frontend
npm run dev

The frontend runs at: http://localhost:5173

Building the Frontend
    cd frontend
    npm run build

The production build is created in:

Preview the production build:
    cd frontend
    npm run preview

API Routes
Health
    GET /api/health
Authentication
    POST /api/auth/signup
    POST /api/auth/signin
    POST /api/auth/logout
    GET  /api/auth/me

    Sign-up body
    {
  "name": "Student Name",
  "email": "student@example.com",
  "password": "minimum-8-characters"
    }
    Sign-in body
    {
  "email": "student@example.com",
  "password": "minimum-8-characters"
    }


Materials
    POST   /api/materials/upload
    GET    /api/materials
    GET    /api/materials/:id
    DELETE /api/materials/:id
    GET    /api/materials/:id/flashcards
    GET    /api/materials/:id/quizzes

The upload route accepts multipart form data:
    file: PDF, DOCX, PNG, JPG, or WEBP
    title: Optional custom title

Quizzes and Attempts
    GET  /api/quizzes/:id
    POST /api/quizzes/:id/attempt
    GET  /api/attempts/:id
Attempt body:
    {
    "answers": [0, 2, 1, 3, 0, 1, 2, 3, 1, 0]
    }

The answers array must contain ten valid option indexes from 0 to 3.

Text Extraction
    PDF files are parsed using PDF.js while preserving text font sizes.

    DOCX files are parsed from Word document XML, including run sizes and heading styles.

    Images are processed through Tesseract OCR. If OCR cannot find usable text and AI is configured, StudyFlow sends the image to the configured vision-capable AI model as a fallback.

    Extracted text is segmented into topics:

    Noticeably larger text is treated as a heading.
    Text following a heading belongs to that topic.
    The application can create up to 15 topics.
    Topic content is limited to 6,000 characters.
    Documents without detectable headings can be processed as a single topic.

AI Generation
    With AI_API_KEY configured, the backend sends topic content to an OpenAI-compatible Chat Completions API.

    The AI mode:

    Generates three to six key points
    Generates one practical example
    Generates exactly ten multiple-choice questions
    Requires exactly four options for each question
    Grades answers on the backend
    Falls back to locally generated content if the API request fails
    Fills incomplete AI responses with rule-based questions
    Without AI_API_KEY, the application uses the built-in rule-based generator and continues working.

Storage

    Cloudinary
        When all Cloudinary environment variables are configured, uploaded files are stored in the studyflow folder as:

        image resources for images
        raw resources for PDF and DOCX files
    Local storage
        When Cloudinary is not configured, uploaded files are written to:backend/uploads

    They are served from:/api/uploads

    Local storage is intended for development and may require a persistent volume in hosted deployments.

Authentication
    The backend uses signed JWTs stored in HTTP-only cookies.

    The cookie name is studyflow_token
    The default session lifetime is seven days
    Passwords are hashed with bcrypt using 12 rounds
    Protected API routes require a valid cookie
    Every material, quiz, and attempt is associated with the authenticated user
    Cross-user access is prevented by ownership checks
    For separate frontend and backend domains, both deployment domains must support secure cross-origin cookies. Configure CLIENT_URL and COOKIE_SECURE correctly.



project/
├── backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── materialController.js
│   │   └── quizController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── error.js
│   │   └── upload.js
│   ├── models/
│   │   ├── Flashcard.js
│   │   ├── Material.js
│   │   ├── Quiz.js
│   │   ├── QuizAttempt.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── materialRoutes.js
│   │   └── quizRoutes.js
│   ├── services/
│   │   ├── aiService.js
│   │   ├── extractor.js
│   │   ├── fallbackGenerator.js
│   │   ├── storageService.js
│   │   └── topicParser.js
│   ├── eng.traineddata
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── images/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── Readme.md

## Live Demo

- **Frontend (Netlify):** [https://easystdy.netlify.app]
- **Backend API (Render):** [https://study-flow-oj51.onrender.com]
