from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import asyncio
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="NurseHub API", description="Nursing collaboration platform API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Authentication setup
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

# Gemini AI Setup
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY")

# ===============================
# MODELS
# ===============================

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    specialization: Optional[str] = None
    bio: Optional[str] = None
    experience_years: Optional[int] = None
    location: Optional[str] = None
    verified: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    specialization: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class ResearchPost(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    abstract: Optional[str] = None
    categories: List[str] = []
    tags: List[str] = []
    author_id: str
    author_name: str
    google_scholar_link: Optional[str] = None
    attachments: List[str] = []
    upvotes: int = 0
    downvotes: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ResearchPostCreate(BaseModel):
    title: str
    content: str
    abstract: Optional[str] = None
    categories: List[str] = []
    tags: List[str] = []
    google_scholar_link: Optional[str] = None
    attachments: List[str] = []

class SocialPost(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    author_id: str
    author_name: str
    categories: List[str] = []
    upvotes: int = 0
    downvotes: int = 0
    comments_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SocialPostCreate(BaseModel):
    title: str
    content: str
    categories: List[str] = []

class Comment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    content: str
    author_id: str
    author_name: str
    post_id: str
    post_type: str  # 'research' or 'social'
    upvotes: int = 0
    downvotes: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommentCreate(BaseModel):
    content: str
    post_id: str
    post_type: str

class Course(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    instructor: str
    duration: str
    level: str
    categories: List[str] = []
    rating: float = 0.0
    enrolled_count: int = 0
    external_link: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CourseCreate(BaseModel):
    title: str
    description: str
    instructor: str
    duration: str
    level: str
    categories: List[str] = []
    external_link: Optional[str] = None

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    message: str
    response: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    message: str

class Vote(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    post_id: str
    post_type: str  # 'research', 'social', 'comment'
    vote_type: str  # 'up' or 'down'
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VoteRequest(BaseModel):
    post_id: str
    post_type: str
    vote_type: str

# ===============================
# UTILITY FUNCTIONS
# ===============================

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user)

# ===============================
# AUTHENTICATION ROUTES
# ===============================

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        specialization=user_data.specialization
    )
    
    # Store user and password separately for security
    user_dict = user.dict()
    await db.users.insert_one(user_dict)
    await db.user_credentials.insert_one({
        "user_id": user.id,
        "email": user_data.email,
        "hashed_password": hashed_password
    })
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id}, expires_delta=access_token_expires
    )
    
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    # Find user credentials
    credentials = await db.user_credentials.find_one({"email": user_data.email})
    if not credentials or not verify_password(user_data.password, credentials["hashed_password"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    # Get user data
    user = await db.users.find_one({"id": credentials["user_id"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["id"]}, expires_delta=access_token_expires
    )
    
    return Token(access_token=access_token, token_type="bearer", user=User(**user))

# ===============================
# RESEARCH COLLABORATION ROUTES
# ===============================

@api_router.post("/research", response_model=ResearchPost)
async def create_research_post(post_data: ResearchPostCreate, current_user: User = Depends(get_current_user)):
    research_post = ResearchPost(
        **post_data.dict(),
        author_id=current_user.id,
        author_name=current_user.full_name
    )
    
    research_dict = research_post.dict()
    research_dict['created_at'] = research_dict['created_at'].isoformat()
    research_dict['updated_at'] = research_dict['updated_at'].isoformat()
    
    await db.research_posts.insert_one(research_dict)
    return research_post

@api_router.get("/research", response_model=List[ResearchPost])
async def get_research_posts(skip: int = 0, limit: int = 20, category: Optional[str] = None):
    query = {}
    if category:
        query["categories"] = category
    
    posts = await db.research_posts.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(length=None)
    
    for post in posts:
        if isinstance(post.get('created_at'), str):
            post['created_at'] = datetime.fromisoformat(post['created_at'])
        if isinstance(post.get('updated_at'), str):
            post['updated_at'] = datetime.fromisoformat(post['updated_at'])
    
    return [ResearchPost(**post) for post in posts]

@api_router.get("/research/{post_id}", response_model=ResearchPost)
async def get_research_post(post_id: str):
    post = await db.research_posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Research post not found")
    
    if isinstance(post.get('created_at'), str):
        post['created_at'] = datetime.fromisoformat(post['created_at'])
    if isinstance(post.get('updated_at'), str):
        post['updated_at'] = datetime.fromisoformat(post['updated_at'])
    
    return ResearchPost(**post)

# ===============================
# SOCIAL INTERACTION ROUTES
# ===============================

@api_router.post("/social", response_model=SocialPost)
async def create_social_post(post_data: SocialPostCreate, current_user: User = Depends(get_current_user)):
    social_post = SocialPost(
        **post_data.dict(),
        author_id=current_user.id,
        author_name=current_user.full_name
    )
    
    social_dict = social_post.dict()
    social_dict['created_at'] = social_dict['created_at'].isoformat()
    
    await db.social_posts.insert_one(social_dict)
    return social_post

@api_router.get("/social", response_model=List[SocialPost])
async def get_social_posts(skip: int = 0, limit: int = 20, category: Optional[str] = None):
    query = {}
    if category:
        query["categories"] = category
    
    posts = await db.social_posts.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(length=None)
    
    for post in posts:
        if isinstance(post.get('created_at'), str):
            post['created_at'] = datetime.fromisoformat(post['created_at'])
    
    return [SocialPost(**post) for post in posts]

# ===============================
# COMMENTS ROUTES
# ===============================

@api_router.post("/comments", response_model=Comment)
async def create_comment(comment_data: CommentCreate, current_user: User = Depends(get_current_user)):
    comment = Comment(
        **comment_data.dict(),
        author_id=current_user.id,
        author_name=current_user.full_name
    )
    
    comment_dict = comment.dict()
    comment_dict['created_at'] = comment_dict['created_at'].isoformat()
    
    await db.comments.insert_one(comment_dict)
    
    # Update comment count
    collection_name = "research_posts" if comment_data.post_type == "research" else "social_posts"
    await db[collection_name].update_one(
        {"id": comment_data.post_id},
        {"$inc": {"comments_count": 1}}
    )
    
    return comment

@api_router.get("/comments/{post_id}")
async def get_comments(post_id: str, post_type: str):
    comments = await db.comments.find({"post_id": post_id, "post_type": post_type}).sort("created_at", 1).to_list(length=None)
    
    for comment in comments:
        if isinstance(comment.get('created_at'), str):
            comment['created_at'] = datetime.fromisoformat(comment['created_at'])
    
    return [Comment(**comment) for comment in comments]

# ===============================
# VOTING ROUTES
# ===============================

@api_router.post("/vote")
async def vote_post(vote_data: VoteRequest, current_user: User = Depends(get_current_user)):
    # Check if user already voted
    existing_vote = await db.votes.find_one({
        "user_id": current_user.id,
        "post_id": vote_data.post_id,
        "post_type": vote_data.post_type
    })
    
    collection_map = {
        "research": "research_posts",
        "social": "social_posts",
        "comment": "comments"
    }
    
    collection_name = collection_map.get(vote_data.post_type)
    if not collection_name:
        raise HTTPException(status_code=400, detail="Invalid post type")
    
    if existing_vote:
        # Update existing vote
        old_vote_type = existing_vote["vote_type"]
        if old_vote_type != vote_data.vote_type:
            # Change vote
            await db.votes.update_one(
                {"id": existing_vote["id"]},
                {"$set": {"vote_type": vote_data.vote_type}}
            )
            
            # Update post counts
            if old_vote_type == "up":
                await db[collection_name].update_one({"id": vote_data.post_id}, {"$inc": {"upvotes": -1}})
            else:
                await db[collection_name].update_one({"id": vote_data.post_id}, {"$inc": {"downvotes": -1}})
            
            if vote_data.vote_type == "up":
                await db[collection_name].update_one({"id": vote_data.post_id}, {"$inc": {"upvotes": 1}})
            else:
                await db[collection_name].update_one({"id": vote_data.post_id}, {"$inc": {"downvotes": 1}})
    else:
        # Create new vote
        vote = Vote(
            user_id=current_user.id,
            post_id=vote_data.post_id,
            post_type=vote_data.post_type,
            vote_type=vote_data.vote_type
        )
        
        vote_dict = vote.dict()
        vote_dict['created_at'] = vote_dict['created_at'].isoformat()
        
        await db.votes.insert_one(vote_dict)
        
        # Update post counts
        if vote_data.vote_type == "up":
            await db[collection_name].update_one({"id": vote_data.post_id}, {"$inc": {"upvotes": 1}})
        else:
            await db[collection_name].update_one({"id": vote_data.post_id}, {"$inc": {"downvotes": 1}})
    
    return {"message": "Vote recorded successfully"}

# ===============================
# COURSES ROUTES
# ===============================

@api_router.post("/courses", response_model=Course)
async def create_course(course_data: CourseCreate, current_user: User = Depends(get_current_user)):
    course = Course(**course_data.dict())
    
    course_dict = course.dict()
    course_dict['created_at'] = course_dict['created_at'].isoformat()
    
    await db.courses.insert_one(course_dict)
    return course

@api_router.get("/courses", response_model=List[Course])
async def get_courses(skip: int = 0, limit: int = 20, category: Optional[str] = None, level: Optional[str] = None):
    query = {}
    if category:
        query["categories"] = category
    if level:
        query["level"] = level
    
    courses = await db.courses.find(query).sort("rating", -1).skip(skip).limit(limit).to_list(length=None)
    
    for course in courses:
        if isinstance(course.get('created_at'), str):
            course['created_at'] = datetime.fromisoformat(course['created_at'])
    
    return [Course(**course) for course in courses]

# ===============================
# AI CHATBOT ROUTES
# ===============================

@api_router.post("/chat")
async def chat_with_ai(chat_request: ChatRequest, current_user: User = Depends(get_current_user)):
    try:
        # Initialize Gemini chat
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"nurse_chat_{current_user.id}",
            system_message="You are a knowledgeable nursing assistant AI. You provide helpful, accurate, and evidence-based information about nursing practices, patient care, medical procedures, and healthcare topics. Always emphasize the importance of following proper protocols and consulting with supervisors or physicians when needed. Be supportive and professional in your responses."
        ).with_model("gemini", "gemini-2.5-pro")
        
        # Create user message
        user_message = UserMessage(text=chat_request.message)
        
        # Get AI response
        response = await chat.send_message(user_message)
        
        # Store chat history
        chat_message = ChatMessage(
            user_id=current_user.id,
            message=chat_request.message,
            response=response
        )
        
        chat_dict = chat_message.dict()
        chat_dict['created_at'] = chat_dict['created_at'].isoformat()
        
        await db.chat_messages.insert_one(chat_dict)
        
        return {"response": response, "message_id": chat_message.id}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error communicating with AI: {str(e)}")

@api_router.get("/chat/history")
async def get_chat_history(current_user: User = Depends(get_current_user), limit: int = 50):
    messages = await db.chat_messages.find({"user_id": current_user.id}).sort("created_at", -1).limit(limit).to_list(length=None)
    
    for message in messages:
        if isinstance(message.get('created_at'), str):
            message['created_at'] = datetime.fromisoformat(message['created_at'])
    
    return [ChatMessage(**message) for message in reversed(messages)]

# ===============================
# DASHBOARD & STATS ROUTES
# ===============================

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    # Get user's post counts
    research_count = await db.research_posts.count_documents({"author_id": current_user.id})
    social_count = await db.social_posts.count_documents({"author_id": current_user.id})
    comments_count = await db.comments.count_documents({"author_id": current_user.id})
    
    # Get total platform stats
    total_users = await db.users.count_documents({})
    total_research = await db.research_posts.count_documents({})
    total_social = await db.social_posts.count_documents({})
    total_courses = await db.courses.count_documents({})
    
    return {
        "user_stats": {
            "research_posts": research_count,
            "social_posts": social_count,
            "comments": comments_count
        },
        "platform_stats": {
            "total_users": total_users,
            "total_research_posts": total_research,
            "total_social_posts": total_social,
            "total_courses": total_courses
        }
    }

# ===============================
# CATEGORIES ROUTES
# ===============================

@api_router.get("/categories")
async def get_categories():
    return {
        "nursing_specializations": [
            "ICU/Critical Care",
            "Emergency Nursing",
            "Pediatric Nursing",
            "Oncology Nursing",
            "Mental Health Nursing",
            "Geriatric Nursing",
            "Operating Room",
            "Labor & Delivery",
            "Community Health",
            "Nursing Education",
            "Nurse Leadership",
            "General Practice"
        ],
        "research_categories": [
            "Evidence-Based Practice",
            "Patient Safety",
            "Quality Improvement",
            "Nursing Education",
            "Technology in Nursing",
            "Public Health",
            "Clinical Research",
            "Healthcare Policy"
        ],
        "course_levels": [
            "Beginner",
            "Intermediate",
            "Advanced",
            "Expert"
        ]
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()