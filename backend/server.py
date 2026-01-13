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
client = AsyncIOMotorClient(MONGO_URL)
db = client.cloud_mining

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
    admin = await users_collection.find_one({"email": "admin@cloudmining.com"})
    if not admin:
        admin_data = {
            "name": "Admin",
            "email": "admin@cloudmining.com",
            "password": hash_password("admin123"),
            "role": "admin",
            "balance": 0,
            "total_earnings": 0,
            "referral_code": "ADMIN",
            "referred_by": None,
            "recovery_question": "What is your admin code?",
            "recovery_answer": "admin123",
            "created_at": datetime.utcnow()
        }
        await users_collection.insert_one(admin_data)
    
    # Create sample plans if none exist
    plans_count = await plans_collection.count_documents({})
    if plans_count == 0:
        sample_plans = [
            {
                "name": "خطة المبتدئين",
                "price": 100,
                "duration_days": 30,
                "hash_rate": "10 TH/s",
                "daily_return": 3.5,
                "description": "خطة مثالية للمبتدئين",
                "features": ["دعم فني 24/7", "سحب يومي", "عوائد مضمونة"],
                "is_active": True,
                "created_at": datetime.utcnow()
            },
            {
                "name": "خطة المحترفين",
                "price": 500,
                "duration_days": 90,
                "hash_rate": "50 TH/s",
                "daily_return": 18,
                "description": "للمستثمرين المحترفين",
                "features": ["قوة تعدين عالية", "عوائد يومية أكبر", "دعم مميز"],
                "is_active": True,
                "created_at": datetime.utcnow()
            },
            {
                "name": "خطة VIP",
                "price": 2000,
                "duration_days": 180,
                "hash_rate": "200 TH/s",
                "daily_return": 75,
                "description": "خطة VIP للمستثمرين الكبار",
                "features": ["أعلى عوائد", "دعم VIP حصري", "أولوية في السحب", "بونص إحالة 10%"],
                "is_active": True,
                "created_at": datetime.utcnow()
            }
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