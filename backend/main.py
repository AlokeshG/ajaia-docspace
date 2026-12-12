
from datetime import datetime, timezone

from fastapi import FastAPI, Depends, HTTPException, Header, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import declarative_base, sessionmaker, Session

# ---------------- DATABASE ----------------

DATABASE_URL = "sqlite:///./docspace.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, default="")
    owner_email = Column(String(255), nullable=False, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class DocumentShare(Base):
    __tablename__ = "document_shares"
    __table_args__ = (
        UniqueConstraint("document_id", "shared_with"),
    )

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"))
    shared_with = Column(String(255), nullable=False)


Base.metadata.create_all(bind=engine)

# ---------------- APPLICATION ----------------

app = FastAPI(
    title="DocSpace API",
    description="Collaborative document management API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://ajaia-docspace.vercel.app",
        "https://ajaia-docspace-git-main-alokesh.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_user(
    x_user_email: str = Header(default="owner@docspace.com")
):
    email = x_user_email.strip().lower()

    if "@" not in email:
        raise HTTPException(status_code=400, detail="Invalid user email")

    return email


def get_accessible_document(db, document_id, email):
    document = db.query(Document).filter(
        Document.id == document_id
    ).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    shared = db.query(DocumentShare).filter(
        DocumentShare.document_id == document_id,
        DocumentShare.shared_with == email
    ).first()

    if document.owner_email != email and not shared:
        raise HTTPException(status_code=403, detail="Access denied")

    return document


def document_response(document, current_user):
    return {
        "id": document.id,
        "title": document.title,
        "content": document.content,
        "owner_email": document.owner_email,
        "created_at": document.created_at.isoformat(),
        "updated_at": document.updated_at.isoformat(),
        "is_owner": document.owner_email == current_user
    }


# ---------------- HEALTH CHECK ----------------

@app.get("/")
def home():
    return {
        "message": "Welcome to DocSpace API",
        "status": "running"
    }


@app.get("/api/health")
def health():
    return {"status": "healthy"}


# ---------------- DOCUMENT CRUD ----------------

@app.post("/api/documents", status_code=201)
def create_document(
    data: dict,
    db: Session = Depends(get_db),
    email: str = Depends(get_user)
):
    title = str(data.get("title", "Untitled Document")).strip()

    if not title or len(title) > 200:
        raise HTTPException(status_code=400, detail="Invalid document title")

    document = Document(
        title=title,
        content=str(data.get("content", "")),
        owner_email=email
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return document_response(document, email)


@app.get("/api/documents")
def list_documents(
    db: Session = Depends(get_db),
    email: str = Depends(get_user)
):
    owned = db.query(Document).filter(
        Document.owner_email == email
    ).all()

    shared_ids = db.query(DocumentShare.document_id).filter(
        DocumentShare.shared_with == email
    ).all()

    ids = [item[0] for item in shared_ids]

    shared = db.query(Document).filter(
        Document.id.in_(ids)
    ).all() if ids else []

    documents = owned + shared

    return [
        {
            **document_response(doc, email),
            "access_type": "owned" if doc.owner_email == email else "shared"
        }
        for doc in documents
    ]


@app.get("/api/documents/{document_id}")
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    email: str = Depends(get_user)
):
    document = get_accessible_document(db, document_id, email)
    return document_response(document, email)


@app.put("/api/documents/{document_id}")
def update_document(
    document_id: int,
    data: dict,
    db: Session = Depends(get_db),
    email: str = Depends(get_user)
):
    document = get_accessible_document(db, document_id, email)

    if "title" in data:
        title = str(data["title"]).strip()
        if not title or len(title) > 200:
            raise HTTPException(status_code=400, detail="Invalid title")
        document.title = title

    if "content" in data:
        document.content = str(data["content"])

    document.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(document)

    return document_response(document, email)


@app.delete("/api/documents/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    email: str = Depends(get_user)
):
    document = get_accessible_document(db, document_id, email)

    if document.owner_email != email:
        raise HTTPException(status_code=403, detail="Only owner can delete")

    db.query(DocumentShare).filter(
        DocumentShare.document_id == document_id
    ).delete()

    db.delete(document)
    db.commit()

    return {"message": "Document deleted successfully"}


# ---------------- DOCUMENT SHARING ----------------

@app.post("/api/documents/{document_id}/share")
def share_document(
    document_id: int,
    data: dict,
    db: Session = Depends(get_db),
    email: str = Depends(get_user)
):
    document = get_accessible_document(db, document_id, email)

    if document.owner_email != email:
        raise HTTPException(
            status_code=403,
            detail="Only the document owner can share it"
        )

    shared_email = str(data.get("email", "")).strip().lower()

    if "@" not in shared_email:
        raise HTTPException(status_code=400, detail="Valid email required")

    if shared_email == email:
        raise HTTPException(status_code=400, detail="Cannot share with yourself")

    existing = db.query(DocumentShare).filter(
        DocumentShare.document_id == document_id,
        DocumentShare.shared_with == shared_email
    ).first()

    if existing:
        raise HTTPException(status_code=409, detail="Already shared")

    share = DocumentShare(
        document_id=document_id,
        shared_with=shared_email
    )

    db.add(share)
    db.commit()

    return {
        "message": "Document shared successfully",
        "shared_with": shared_email
    }


@app.get("/api/documents/{document_id}/shares")
def get_shares(
    document_id: int,
    db: Session = Depends(get_db),
    email: str = Depends(get_user)
):
    document = get_accessible_document(db, document_id, email)

    if document.owner_email != email:
        raise HTTPException(status_code=403, detail="Owner access required")

    shares = db.query(DocumentShare).filter(
        DocumentShare.document_id == document_id
    ).all()

    return [{"email": share.shared_with} for share in shares]


# ---------------- FILE UPLOAD ----------------

@app.post("/api/upload", status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    email: str = Depends(get_user)
):
    filename = file.filename or ""

    if not filename.lower().endswith((".txt", ".md")):
        raise HTTPException(
            status_code=400,
            detail="Only TXT and Markdown files are supported"
        )

    if file.content_type not in (
        "text/plain",
        "text/markdown",
        "application/octet-stream",
        "text/x-markdown"
    ):
        raise HTTPException(status_code=400, detail="Unsupported file type")

    content_bytes = await file.read(1024 * 1024 + 1)

    if len(content_bytes) > 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds 1 MB")

    try:
        content = content_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF-8 encoded")

    document = Document(
        title=filename.rsplit(".", 1)[0][:200] or "Imported Document",
        content=content,
        owner_email=email
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return document_response(document, email)


# ---------------- RUN ----------------

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
