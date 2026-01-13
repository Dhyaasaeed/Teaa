from fastapi import FastAPI, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timedelta
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import bcrypt
import jwt
import os
from dotenv import load_dotenv
import secrets
import base64

load_dotenv()

app = FastAPI(title="Cloud Mining API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "cloud_mining")
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Collections
users_collection = db.users
plans_collection = db.plans
purchases_collection = db.purchases
earnings_collection = db.earnings
withdrawals_collection = db.withdrawals
maintenance_collection = db.maintenance

# JWT Config
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30

security = HTTPBearer()

# Helper Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def generate_referral_code() -> str:
    return secrets.token_urlsafe(6).upper()

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await users_collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        user["_id"] = str(user["_id"])
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token")

# Pydantic Models
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    recovery_question: str
    recovery_answer: str
    referral_code: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class PlanCreate(BaseModel):
    name: str
    price: float
    duration_days: int
    hash_rate: str
    daily_return: float
    description: str
    features: List[str]

class PurchaseCreate(BaseModel):
    plan_id: str
    payment_proof: str  # base64 image

class PurchaseApprove(BaseModel):
    purchase_id: str
    device_id: str

class EarningCreate(BaseModel):
    purchase_id: str
    amount: float

class WithdrawalCreate(BaseModel):
    amount: float
    wallet_address: str

class WithdrawalProcess(BaseModel):
    withdrawal_id: str
    status: str  # approved/rejected
    transaction_proof: Optional[str] = None

class MaintenanceCreate(BaseModel):
    purchase_id: str
    issue: str
    cost: float

class PasswordRecovery(BaseModel):
    email: EmailStr
    recovery_answer: str
    new_password: str

# Initialize Admin User and Sample Plans
@app.on_event("startup")
async def startup_db():
    # Create admin user if not exists
    admin = await users_collection.find_one({"email": "teaa.saeed@gmail.com"})
    if not admin:
        admin_data = {
            "name": "Admin",
            "email": "teaa.saeed@gmail.com",
            "password": hash_password("T1E2A3A4"),
            "role": "admin",
            "balance": 0,
            "total_earnings": 0,
            "referral_code": "ADMIN",
            "referred_by": None,
            "recovery_question": "ما هو كود الأدمن؟",
            "recovery_answer": "admin2025",
            "created_at": datetime.utcnow()
        }
        await users_collection.insert_one(admin_data)
    
    # Create sample plans if none exist
    plans_count = await plans_collection.count_documents({})
    if plans_count == 0:
        sample_plans = [
            # خطط المبتدئين (1-10)
            {"name": "خطة البداية", "price": 50, "duration_days": 15, "hash_rate": "5 TH/s", "daily_return": 1.8, "description": "أفضل خطة للتجربة", "features": ["دعم فني", "سحب يومي", "عوائد ثابتة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة المبتدئين", "price": 100, "duration_days": 30, "hash_rate": "10 TH/s", "daily_return": 3.5, "description": "خطة مثالية للمبتدئين", "features": ["دعم فني 24/7", "سحب يومي", "عوائد مضمونة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الأساسية", "price": 150, "duration_days": 30, "hash_rate": "15 TH/s", "daily_return": 5.2, "description": "استثمار آمن ومضمون", "features": ["دعم فني", "عوائد يومية", "ضمان شامل"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة النمو", "price": 200, "duration_days": 45, "hash_rate": "20 TH/s", "daily_return": 7, "description": "لنمو استثمارك", "features": ["قوة تعدين عالية", "دعم مميز", "عوائد أعلى"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة التطور", "price": 250, "duration_days": 60, "hash_rate": "25 TH/s", "daily_return": 8.8, "description": "تطور مستمر للأرباح", "features": ["استثمار آمن", "عوائد متزايدة", "دعم متواصل"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الطاقة", "price": 300, "duration_days": 60, "hash_rate": "30 TH/s", "daily_return": 10.5, "description": "طاقة تعدين قوية", "features": ["أداء عالي", "استقرار تام", "عوائد ممتازة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الإنجاز", "price": 350, "duration_days": 75, "hash_rate": "35 TH/s", "daily_return": 12.5, "description": "حقق إنجازاتك المالية", "features": ["تعدين مستقر", "أرباح متزايدة", "دعم VIP"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الذهبية", "price": 400, "duration_days": 90, "hash_rate": "40 TH/s", "daily_return": 14.5, "description": "استثمار ذهبي مربح", "features": ["قوة ذهبية", "عوائد ممتازة", "أولوية السحب"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة التميز", "price": 450, "duration_days": 90, "hash_rate": "45 TH/s", "daily_return": 16.2, "description": "تميز في الاستثمار", "features": ["أداء متميز", "دعم حصري", "عوائد مميزة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة المحترفين", "price": 500, "duration_days": 90, "hash_rate": "50 TH/s", "daily_return": 18, "description": "للمستثمرين المحترفين", "features": ["قوة تعدين عالية", "عوائد يومية أكبر", "دعم مميز"], "is_active": True, "created_at": datetime.utcnow()},
            
            # خطط المتوسطة (11-30)
            {"name": "خطة الماسية", "price": 600, "duration_days": 120, "hash_rate": "60 TH/s", "daily_return": 22, "description": "استثمار ماسي", "features": ["قوة هائلة", "عوائد ماسية", "دعم VIP"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة البلاتينية", "price": 700, "duration_days": 120, "hash_rate": "70 TH/s", "daily_return": 26, "description": "مستوى بلاتيني", "features": ["تعدين احترافي", "أرباح كبيرة", "دعم مخصص"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة النخبة", "price": 800, "duration_days": 150, "hash_rate": "80 TH/s", "daily_return": 30, "description": "للنخبة فقط", "features": ["قوة استثنائية", "عوائد ضخمة", "خدمة متميزة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة السريعة", "price": 900, "duration_days": 150, "hash_rate": "90 TH/s", "daily_return": 34, "description": "أرباح سريعة", "features": ["سرعة فائقة", "عوائد سريعة", "استقرار عالي"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة القوة", "price": 1000, "duration_days": 180, "hash_rate": "100 TH/s", "daily_return": 38, "description": "قوة تعدين كبيرة", "features": ["أداء قوي", "ربح مضاعف", "أمان تام"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الطاقة الكبرى", "price": 1200, "duration_days": 180, "hash_rate": "120 TH/s", "daily_return": 46, "description": "طاقة هائلة", "features": ["قوة كبيرة", "عوائد ضخمة", "دعم كامل"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الإمبراطورية", "price": 1400, "duration_days": 180, "hash_rate": "140 TH/s", "daily_return": 54, "description": "بناء إمبراطوريتك", "features": ["قوة إمبراطورية", "أرباح ملكية", "خدمة ملكية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الملوك", "price": 1600, "duration_days": 180, "hash_rate": "160 TH/s", "daily_return": 62, "description": "للملوك فقط", "features": ["قوة ملكية", "عوائد ملكية", "معاملة خاصة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الأساطير", "price": 1800, "duration_days": 180, "hash_rate": "180 TH/s", "daily_return": 70, "description": "كن أسطورة", "features": ["قوة أسطورية", "أرباح خيالية", "دعم أسطوري"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة VIP", "price": 2000, "duration_days": 180, "hash_rate": "200 TH/s", "daily_return": 78, "description": "خطة VIP للمستثمرين الكبار", "features": ["أعلى عوائد", "دعم VIP حصري", "أولوية في السحب", "بونص إحالة 10%"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الأبطال", "price": 2200, "duration_days": 240, "hash_rate": "220 TH/s", "daily_return": 87, "description": "للأبطال الحقيقيين", "features": ["قوة خارقة", "عوائد بطولية", "امتيازات خاصة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة المليونير", "price": 2500, "duration_days": 240, "hash_rate": "250 TH/s", "daily_return": 100, "description": "طريقك للمليون", "features": ["استثمار ضخم", "أرباح مليونية", "دعم متكامل"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة العظمة", "price": 2800, "duration_days": 270, "hash_rate": "280 TH/s", "daily_return": 112, "description": "عظمة الاستثمار", "features": ["قوة عظيمة", "عوائد عظيمة", "خدمة عظيمة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الانتصار", "price": 3000, "duration_days": 270, "hash_rate": "300 TH/s", "daily_return": 120, "description": "انتصر باستثمارك", "features": ["قوة منتصرة", "أرباح منتصرة", "نجاح مضمون"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة السلطان", "price": 3500, "duration_days": 300, "hash_rate": "350 TH/s", "daily_return": 140, "description": "سلطنة الأرباح", "features": ["حكم الأرباح", "قوة سلطانية", "معاملة خاصة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الإمبراطور", "price": 4000, "duration_days": 300, "hash_rate": "400 TH/s", "daily_return": 160, "description": "كن إمبراطوراً", "features": ["سلطة مطلقة", "أرباح إمبراطورية", "خدمة إمبراطورية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة التاج", "price": 4500, "duration_days": 330, "hash_rate": "450 TH/s", "daily_return": 180, "description": "ضع التاج", "features": ["التاج الذهبي", "أرباح ملكية", "امتيازات التاج"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة العرش", "price": 5000, "duration_days": 365, "hash_rate": "500 TH/s", "daily_return": 200, "description": "اجلس على العرش", "features": ["عرش الأرباح", "قوة مطلقة", "مكانة عالية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الأسد", "price": 5500, "duration_days": 365, "hash_rate": "550 TH/s", "daily_return": 220, "description": "كن أسد السوق", "features": ["قوة الأسد", "شجاعة الأرباح", "هيبة خاصة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الصقر", "price": 6000, "duration_days": 365, "hash_rate": "600 TH/s", "daily_return": 240, "description": "حلق عالياً", "features": ["رؤية ثاقبة", "سرعة الصقر", "أرباح محلقة"], "is_active": True, "created_at": datetime.utcnow()},
            
            # خطط المتقدمة (31-50)
            {"name": "خطة النسر", "price": 7000, "duration_days": 365, "hash_rate": "700 TH/s", "daily_return": 280, "description": "نسر الاستثمار", "features": ["قوة النسر", "أرباح هائلة", "سيطرة كاملة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الفهد", "price": 8000, "duration_days": 365, "hash_rate": "800 TH/s", "daily_return": 320, "description": "سرعة الفهد", "features": ["سرعة خاطفة", "قوة مدمرة", "أرباح سريعة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة التنين", "price": 10000, "duration_days": 365, "hash_rate": "1000 TH/s", "daily_return": 400, "description": "قوة التنين", "features": ["قوة تنين", "نار الأرباح", "سلطة مطلقة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة العملاق", "price": 12000, "duration_days": 365, "hash_rate": "1200 TH/s", "daily_return": 480, "description": "عملاق الأرباح", "features": ["حجم ضخم", "قوة عملاقة", "أرباح عملاقة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الجبار", "price": 15000, "duration_days": 365, "hash_rate": "1500 TH/s", "daily_return": 600, "description": "جبروت الاستثمار", "features": ["جبروت مطلق", "قوة لا تقهر", "أرباح جبارة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الأبدية", "price": 18000, "duration_days": 365, "hash_rate": "1800 TH/s", "daily_return": 720, "description": "استثمار أبدي", "features": ["دوام الأرباح", "قوة أبدية", "نجاح دائم"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة اللانهائية", "price": 20000, "duration_days": 365, "hash_rate": "2000 TH/s", "daily_return": 800, "description": "لا نهاية للأرباح", "features": ["قوة لا نهائية", "أرباح لا محدودة", "نجاح مستمر"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة السوبر", "price": 25000, "duration_days": 365, "hash_rate": "2500 TH/s", "daily_return": 1000, "description": "سوبر الأرباح", "features": ["قوة خارقة", "سرعة فائقة", "أرباح سوبر"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الألترا", "price": 30000, "duration_days": 365, "hash_rate": "3000 TH/s", "daily_return": 1200, "description": "ألترا باور", "features": ["قوة ألترا", "تقنية متقدمة", "أرباح ألترا"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الميجا", "price": 35000, "duration_days": 365, "hash_rate": "3500 TH/s", "daily_return": 1400, "description": "ميجا استثمار", "features": ["قوة ميجا", "حجم ضخم", "أرباح ميجا"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الجيجا", "price": 40000, "duration_days": 365, "hash_rate": "4000 TH/s", "daily_return": 1600, "description": "جيجا باور", "features": ["قوة جيجا", "سرعة هائلة", "أرباح جيجا"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة التيرا", "price": 50000, "duration_days": 365, "hash_rate": "5000 TH/s", "daily_return": 2000, "description": "تيرا هاش", "features": ["قوة تيرا", "استثمار ضخم", "أرباح تيرا"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة البيتا", "price": 60000, "duration_days": 365, "hash_rate": "6000 TH/s", "daily_return": 2400, "description": "بيتا هاش", "features": ["تقنية متقدمة", "أداء عالي", "عوائد ضخمة"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الإكزا", "price": 75000, "duration_days": 365, "hash_rate": "7500 TH/s", "daily_return": 3000, "description": "إكزا هاش", "features": ["قوة إكزا", "تكنولوجيا فائقة", "أرباح خيالية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الزيتا", "price": 100000, "duration_days": 365, "hash_rate": "10000 TH/s", "daily_return": 4000, "description": "زيتا باور", "features": ["قوة زيتا", "مستوى فلكي", "أرباح فلكية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة اليوتا", "price": 150000, "duration_days": 365, "hash_rate": "15000 TH/s", "daily_return": 6000, "description": "يوتا هاش", "features": ["قوة يوتا", "أعلى مستوى", "أرباح قياسية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الكوانتوم", "price": 200000, "duration_days": 365, "hash_rate": "20000 TH/s", "daily_return": 8000, "description": "كوانتوم باور", "features": ["تقنية كوانتوم", "قوة كوانتوم", "عصر جديد"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الكون", "price": 250000, "duration_days": 365, "hash_rate": "25000 TH/s", "daily_return": 10000, "description": "قوة الكون", "features": ["قوة كونية", "استثمار كوني", "أرباح كونية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة المجرة", "price": 300000, "duration_days": 365, "hash_rate": "30000 TH/s", "daily_return": 12000, "description": "مجرة الأرباح", "features": ["قوة مجرية", "نطاق واسع", "أرباح مجرية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة الكوزمو", "price": 400000, "duration_days": 365, "hash_rate": "40000 TH/s", "daily_return": 16000, "description": "كوزمو باور", "features": ["قوة كوزمو", "بلا حدود", "أرباح كوزمية"], "is_active": True, "created_at": datetime.utcnow()},
            {"name": "خطة المطلقة", "price": 500000, "duration_days": 365, "hash_rate": "50000 TH/s", "daily_return": 20000, "description": "القوة المطلقة", "features": ["قوة مطلقة", "سلطة كاملة", "أرباح مطلقة"], "is_active": True, "created_at": datetime.utcnow()},
        ]
        await plans_collection.insert_many(sample_plans)

# Auth Endpoints
@app.post("/api/auth/register")
async def register(user_data: UserRegister):
    # Check if email exists
    existing_user = await users_collection.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="البريد الإلكتروني مسجل مسبقاً")
    
    # Generate referral code
    referral_code = generate_referral_code()
    
    # Create user
    user = {
        "name": user_data.name,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "role": "user",
        "balance": 0,
        "total_earnings": 0,
        "referral_code": referral_code,
        "referred_by": user_data.referral_code,
        "recovery_question": user_data.recovery_question,
        "recovery_answer": user_data.recovery_answer,
        "created_at": datetime.utcnow()
    }
    
    result = await users_collection.insert_one(user)
    user["_id"] = str(result.inserted_id)
    
    token = create_access_token({"user_id": str(result.inserted_id)})
    
    return {
        "message": "تم التسجيل بنجاح",
        "token": token,
        "user": {
            "id": user["_id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "referral_code": user["referral_code"]
        }
    }

@app.post("/api/auth/login")
async def login(credentials: UserLogin):
    user = await users_collection.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="بيانات الدخول غير صحيحة")
    
    token = create_access_token({"user_id": str(user["_id"])})
    
    return {
        "message": "تم تسجيل الدخول بنجاح",
        "token": token,
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "referral_code": user.get("referral_code", "")
        }
    }

@app.post("/api/auth/recover-password")
async def recover_password(data: PasswordRecovery):
    user = await users_collection.find_one({"email": data.email})
    if not user:
        raise HTTPException(status_code=404, detail="البريد الإلكتروني غير موجود")
    
    if user["recovery_answer"] != data.recovery_answer:
        raise HTTPException(status_code=401, detail="إجابة السؤال السري غير صحيحة")
    
    # Update password
    await users_collection.update_one(
        {"_id": user["_id"]},
        {"$set": {"password": hash_password(data.new_password)}}
    )
    
    return {"message": "تم تغيير كلمة المرور بنجاح"}

@app.get("/api/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

# Plans Endpoints
@app.get("/api/plans")
async def get_plans():
    plans = await plans_collection.find({"is_active": True}).to_list(100)
    for plan in plans:
        plan["_id"] = str(plan["_id"])
    return plans

@app.post("/api/plans")
async def create_plan(plan_data: PlanCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    plan = {
        **plan_data.dict(),
        "is_active": True,
        "created_at": datetime.utcnow()
    }
    
    result = await plans_collection.insert_one(plan)
    plan["_id"] = str(result.inserted_id)
    
    return {"message": "تم إنشاء الخطة بنجاح", "plan": plan}

# Purchase Endpoints
@app.post("/api/purchases")
async def create_purchase(purchase_data: PurchaseCreate, current_user: dict = Depends(get_current_user)):
    # Verify plan exists
    plan = await plans_collection.find_one({"_id": ObjectId(purchase_data.plan_id)})
    if not plan:
        raise HTTPException(status_code=404, detail="الخطة غير موجودة")
    
    purchase = {
        "user_id": current_user["_id"],
        "plan_id": purchase_data.plan_id,
        "plan_name": plan["name"],
        "plan_price": plan["price"],
        "plan_duration": plan["duration_days"],
        "daily_return": plan["daily_return"],
        "payment_proof": purchase_data.payment_proof,
        "status": "pending",
        "device_id": None,
        "start_date": None,
        "end_date": None,
        "created_at": datetime.utcnow()
    }
    
    result = await purchases_collection.insert_one(purchase)
    purchase["_id"] = str(result.inserted_id)
    
    return {"message": "تم إرسال الطلب بنجاح، سيتم مراجعته خلال 24 ساعة", "purchase": purchase}

@app.get("/api/purchases/my")
async def get_my_purchases(current_user: dict = Depends(get_current_user)):
    purchases = await purchases_collection.find({"user_id": current_user["_id"]}).to_list(100)
    for purchase in purchases:
        purchase["_id"] = str(purchase["_id"])
    return purchases

@app.get("/api/purchases/pending")
async def get_pending_purchases(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    purchases = await purchases_collection.find({"status": "pending"}).to_list(100)
    for purchase in purchases:
        purchase["_id"] = str(purchase["_id"])
        # Get user info
        user = await users_collection.find_one({"_id": ObjectId(purchase["user_id"])})
        if user:
            purchase["user_name"] = user["name"]
            purchase["user_email"] = user["email"]
    return purchases

@app.post("/api/purchases/approve")
async def approve_purchase(data: PurchaseApprove, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    purchase = await purchases_collection.find_one({"_id": ObjectId(data.purchase_id)})
    if not purchase:
        raise HTTPException(status_code=404, detail="الطلب غير موجود")
    
    start_date = datetime.utcnow()
    end_date = start_date + timedelta(days=purchase["plan_duration"])
    
    await purchases_collection.update_one(
        {"_id": ObjectId(data.purchase_id)},
        {
            "$set": {
                "status": "active",
                "device_id": data.device_id,
                "start_date": start_date,
                "end_date": end_date
            }
        }
    )
    
    return {"message": "تم الموافقة على الطلب وتفعيل الجهاز"}

@app.post("/api/purchases/{purchase_id}/stop")
async def stop_purchase(purchase_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    await purchases_collection.update_one(
        {"_id": ObjectId(purchase_id)},
        {"$set": {"status": "stopped"}}
    )
    
    return {"message": "تم إيقاف الجهاز"}

# Earnings Endpoints
@app.post("/api/earnings")
async def add_earning(earning_data: EarningCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    purchase = await purchases_collection.find_one({"_id": ObjectId(earning_data.purchase_id)})
    if not purchase:
        raise HTTPException(status_code=404, detail="الشراء غير موجود")
    
    earning = {
        "purchase_id": earning_data.purchase_id,
        "user_id": purchase["user_id"],
        "amount": earning_data.amount,
        "date": datetime.utcnow()
    }
    
    await earnings_collection.insert_one(earning)
    
    # Update user balance
    await users_collection.update_one(
        {"_id": ObjectId(purchase["user_id"])},
        {
            "$inc": {
                "balance": earning_data.amount,
                "total_earnings": earning_data.amount
            }
        }
    )
    
    return {"message": "تم إضافة الأرباح بنجاح"}

@app.get("/api/earnings/my")
async def get_my_earnings(current_user: dict = Depends(get_current_user)):
    earnings = await earnings_collection.find({"user_id": current_user["_id"]}).sort("date", -1).to_list(100)
    for earning in earnings:
        earning["_id"] = str(earning["_id"])
    return earnings

# Withdrawal Endpoints
@app.post("/api/withdrawals")
async def create_withdrawal(withdrawal_data: WithdrawalCreate, current_user: dict = Depends(get_current_user)):
    user = await users_collection.find_one({"_id": ObjectId(current_user["_id"])})
    
    if user["balance"] < withdrawal_data.amount:
        raise HTTPException(status_code=400, detail="الرصيد غير كافي")
    
    if withdrawal_data.amount < 10:
        raise HTTPException(status_code=400, detail="الحد الأدنى للسحب هو 10 USDT")
    
    withdrawal = {
        "user_id": current_user["_id"],
        "amount": withdrawal_data.amount,
        "wallet_address": withdrawal_data.wallet_address,
        "status": "pending",
        "transaction_proof": None,
        "created_at": datetime.utcnow()
    }
    
    result = await withdrawals_collection.insert_one(withdrawal)
    
    # Deduct from balance
    await users_collection.update_one(
        {"_id": ObjectId(current_user["_id"])},
        {"$inc": {"balance": -withdrawal_data.amount}}
    )
    
    withdrawal["_id"] = str(result.inserted_id)
    
    return {"message": "تم إرسال طلب السحب، سيتم معالجته خلال 24 ساعة", "withdrawal": withdrawal}

@app.get("/api/withdrawals/my")
async def get_my_withdrawals(current_user: dict = Depends(get_current_user)):
    withdrawals = await withdrawals_collection.find({"user_id": current_user["_id"]}).sort("created_at", -1).to_list(100)
    for withdrawal in withdrawals:
        withdrawal["_id"] = str(withdrawal["_id"])
    return withdrawals

@app.get("/api/withdrawals/pending")
async def get_pending_withdrawals(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    withdrawals = await withdrawals_collection.find({"status": "pending"}).to_list(100)
    for withdrawal in withdrawals:
        withdrawal["_id"] = str(withdrawal["_id"])
        # Get user info
        user = await users_collection.find_one({"_id": ObjectId(withdrawal["user_id"])})
        if user:
            withdrawal["user_name"] = user["name"]
            withdrawal["user_email"] = user["email"]
    return withdrawals

@app.post("/api/withdrawals/process")
async def process_withdrawal(data: WithdrawalProcess, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    update_data = {
        "status": data.status,
        "processed_at": datetime.utcnow()
    }
    
    if data.transaction_proof:
        update_data["transaction_proof"] = data.transaction_proof
    
    # If rejected, return money to user
    if data.status == "rejected":
        withdrawal = await withdrawals_collection.find_one({"_id": ObjectId(data.withdrawal_id)})
        if withdrawal:
            await users_collection.update_one(
                {"_id": ObjectId(withdrawal["user_id"])},
                {"$inc": {"balance": withdrawal["amount"]}}
            )
    
    await withdrawals_collection.update_one(
        {"_id": ObjectId(data.withdrawal_id)},
        {"$set": update_data}
    )
    
    return {"message": "تم معالجة طلب السحب"}

# Maintenance Endpoints
@app.post("/api/maintenance")
async def create_maintenance(maintenance_data: MaintenanceCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    # Stop the purchase
    await purchases_collection.update_one(
        {"_id": ObjectId(maintenance_data.purchase_id)},
        {"$set": {"status": "maintenance"}}
    )
    
    maintenance = {
        "purchase_id": maintenance_data.purchase_id,
        "issue": maintenance_data.issue,
        "cost": maintenance_data.cost,
        "status": "pending",
        "created_at": datetime.utcnow()
    }
    
    result = await maintenance_collection.insert_one(maintenance)
    maintenance["_id"] = str(result.inserted_id)
    
    return {"message": "تم إنشاء طلب الصيانة", "maintenance": maintenance}

@app.get("/api/maintenance/my")
async def get_my_maintenance(current_user: dict = Depends(get_current_user)):
    # Get user's purchases
    purchases = await purchases_collection.find({"user_id": current_user["_id"]}).to_list(100)
    purchase_ids = [str(p["_id"]) for p in purchases]
    
    maintenance = await maintenance_collection.find({"purchase_id": {"$in": purchase_ids}}).to_list(100)
    for m in maintenance:
        m["_id"] = str(m["_id"])
    return maintenance

@app.post("/api/maintenance/{maintenance_id}/pay")
async def pay_maintenance(maintenance_id: str, payment_proof: str, current_user: dict = Depends(get_current_user)):
    maintenance = await maintenance_collection.find_one({"_id": ObjectId(maintenance_id)})
    if not maintenance:
        raise HTTPException(status_code=404, detail="طلب الصيانة غير موجود")
    
    await maintenance_collection.update_one(
        {"_id": ObjectId(maintenance_id)},
        {
            "$set": {
                "status": "paid",
                "payment_proof": payment_proof,
                "paid_at": datetime.utcnow()
            }
        }
    )
    
    return {"message": "تم إرسال إثبات الدفع، سيتم إعادة تشغيل الجهاز قريباً"}

@app.post("/api/maintenance/{maintenance_id}/resolve")
async def resolve_maintenance(maintenance_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح")
    
    maintenance = await maintenance_collection.find_one({"_id": ObjectId(maintenance_id)})
    if not maintenance:
        raise HTTPException(status_code=404, detail="طلب الصيانة غير موجود")
    
    # Reactivate purchase
    await purchases_collection.update_one(
        {"_id": ObjectId(maintenance["purchase_id"])},
        {"$set": {"status": "active"}}
    )
    
    await maintenance_collection.update_one(
        {"_id": ObjectId(maintenance_id)},
        {"$set": {"status": "resolved", "resolved_at": datetime.utcnow()}}
    )
    
    return {"message": "تم حل المشكلة وإعادة تشغيل الجهاز"}

# Dashboard Stats
@app.get("/api/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "admin":
        # Admin stats
        total_users = await users_collection.count_documents({"role": "user"})
        total_purchases = await purchases_collection.count_documents({})
        active_purchases = await purchases_collection.count_documents({"status": "active"})
        pending_purchases = await purchases_collection.count_documents({"status": "pending"})
        pending_withdrawals = await withdrawals_collection.count_documents({"status": "pending"})
        
        # Calculate total revenue
        purchases = await purchases_collection.find({"status": {"$in": ["active", "stopped", "maintenance"]}}).to_list(1000)
        total_revenue = sum([p["plan_price"] for p in purchases])
        
        return {
            "total_users": total_users,
            "total_purchases": total_purchases,
            "active_purchases": active_purchases,
            "pending_purchases": pending_purchases,
            "pending_withdrawals": pending_withdrawals,
            "total_revenue": total_revenue
        }
    else:
        # User stats
        user = await users_collection.find_one({"_id": ObjectId(current_user["_id"])})
        active_purchases = await purchases_collection.count_documents({
            "user_id": current_user["_id"],
            "status": "active"
        })
        total_purchases = await purchases_collection.count_documents({"user_id": current_user["_id"]})
        
        # Get today's earnings
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        today_earnings = await earnings_collection.find({
            "user_id": current_user["_id"],
            "date": {"$gte": today_start}
        }).to_list(100)
        today_total = sum([e["amount"] for e in today_earnings])
        
        return {
            "balance": user.get("balance", 0),
            "total_earnings": user.get("total_earnings", 0),
            "active_purchases": active_purchases,
            "total_purchases": total_purchases,
            "today_earnings": today_total,
            "referral_code": user.get("referral_code", "")
        }

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "Cloud Mining API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)