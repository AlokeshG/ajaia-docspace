# DocSpace – Collaborative Document Editor

DocSpace is a lightweight, full-stack collaborative document editor inspired by Google Docs. It helps users create, organize, edit, import, and share documents through a clean and simple interface.

The project was built as part of the **Full Stack Product Engineer Assignment for Ajaia**.

## Live Demo

- **Frontend:** https://ajaia-docspace-git-main-alokesh.vercel.app
- **Backend API:** https://docspace-api-6qom.onrender.com
- **API Documentation:** https://docspace-api-6qom.onrender.com/docs

## Features

### 1. Document Management
- Create new documents.
- Rename existing documents.
- Edit document content.
- Delete documents.
- Save and reopen documents.
- Automatically save document changes.

### 2. Rich Text Editing
The editor supports:
- Bold
- Italic
- Underline
- Heading 1 and Heading 2
- Bulleted lists
- Numbered lists

### 3. File Upload
- Import `.txt` and `.md` files.
- Convert uploaded file content into editable documents.
- Continue editing imported documents within DocSpace.

### 4. Document Sharing
- Share documents with other users through their email addresses.
- Distinguish between owned and shared documents.
- Allow users with access to view and edit shared documents.
- Restrict sharing and deletion actions to document owners.

### 5. Data Persistence
- Documents and sharing information are stored in SQLite.
- Document content and formatting are preserved as HTML.
- Documents remain available after refreshing the application.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Rich Text Editor | TipTap |
| Styling | CSS |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Database | SQLite |
| ORM | SQLAlchemy |
| API Communication | Axios |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

## Project Structure

```text
ajaia-docspace/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── package-lock.json
│
├── backend/
│   ├── main.py
│   ├── docspace.db
│   ├── requirements.txt
│   └── tests/
│
└── README.md
```

## Local Installation and Setup

### Prerequisites
- Node.js and npm
- Python 3.11 or later
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/AlokeshG/ajaia-docspace.git
cd ajaia-docspace
```

### 2. Set Up the Backend

Open a terminal:

```bash
cd backend
```

Create a virtual environment:

**Windows:**
```powershell
python -m venv venv
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Set Up the Frontend

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

Start the frontend:

```bash
npm run dev
```

Open the application:

```text
http://localhost:5173
```

## Demo Accounts

DocSpace uses a simulated user-selection mechanism for demonstrating document ownership and sharing.

| Role | Email |
|---|---|
| Owner | owner@docspace.com |
| Collaborator | collaborator@docspace.com |
| Reviewer | reviewer@docspace.com |

No password is required for the demo accounts.

**Note:** This is simulated authentication for demonstration purposes, not production-grade authentication.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend health |
| GET | `/api/documents` | Retrieve accessible documents |
| POST | `/api/documents` | Create a document |
| GET | `/api/documents/{id}` | Retrieve a document |
| PUT | `/api/documents/{id}` | Update a document |
| DELETE | `/api/documents/{id}` | Delete an owned document |
| POST | `/api/documents/{id}/share` | Share a document |
| GET | `/api/documents/{id}/shares` | Retrieve sharing information |
| POST | `/api/upload` | Upload a TXT or Markdown file |

## Testing

Run the backend automated tests from the backend directory:

```bash
pytest
```

The application can also be verified manually by:
1. Creating and renaming documents.
2. Editing and formatting document content.
3. Refreshing and reopening saved documents.
4. Importing TXT and Markdown files.
5. Sharing documents with another demo account.
6. Switching accounts to verify document access.

## Architecture Overview

DocSpace uses a React frontend connected to a FastAPI backend through REST APIs.

- **Frontend:** Handles the dashboard, document editor, user selection, formatting controls, file import, and sharing interface.
- **Backend:** Handles document operations, access checks, file uploads, and API requests.
- **Database:** SQLite stores document and sharing records through SQLAlchemy.
- **Rich Text Editor:** TipTap provides structured HTML-based document editing.

The architecture keeps frontend presentation, backend business logic, and database persistence separate.

## Scope and Future Improvements

The assignment prioritizes a working document-management workflow within a limited development time.

The following enhancements could be considered in future iterations:

- Production-grade authentication and authorization.
- Real-time simultaneous editing using WebSockets.
- Document version history.
- Comments and suggestions.
- Export documents to PDF and Markdown.
- More advanced sharing permissions.
- Migration from SQLite to PostgreSQL for production use.

## AI-Assisted Development

ChatGPT was used as an AI development assistant for:
- Understanding and planning the assignment.
- Implementation guidance.
- Debugging frontend and backend integration.
- Troubleshooting deployment and CORS issues.
- Reviewing functionality and preparing documentation.

AI-generated suggestions were reviewed and adapted to the project. Application functionality was verified through manual testing and API checks.

## Author

**Alokesh Ghosh**

Full Stack Developer | Computer Science (AI & ML)

- GitHub: https://github.com/AlokeshG
- Project Repository: https://github.com/AlokeshG/ajaia-docspace

---

**DocSpace – A lightweight workspace for creating, editing, and sharing documents.**
