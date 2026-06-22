from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Cookie, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Literal
import uuid
import bcrypt
import jwt
import httpx
from datetime import datetime, timezone, timedelta, date

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRES_HOURS = int(os.environ.get('JWT_EXPIRES_HOURS', '168'))

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============== MODELS ==============

class UserPublic(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None

class SignupRequest(BaseModel):
    email: EmailStr
    name: str
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class SessionExchange(BaseModel):
    session_id: str

class CategoryCreate(BaseModel):
    name: str
    color: Optional[str] = "#78716C"

class Category(BaseModel):
    category_id: str
    user_id: str
    name: str
    color: str
    created_at: str

class InstitutionParticipant(BaseModel):
    name: str
    email: Optional[str] = None
    user_id: Optional[str] = None
    percentage: float = 0

class InstitutionCreate(BaseModel):
    name: str
    participants: List[InstitutionParticipant] = []

class Institution(BaseModel):
    institution_id: str
    owner_user_id: str
    name: str
    participants: List[InstitutionParticipant]
    created_at: str

class CreditCardCreate(BaseModel):
    name: str
    limit: float
    closing_day: int
    due_day: int

class CreditCard(BaseModel):
    card_id: str
    user_id: str
    name: str
    limit: float
    closing_day: int
    due_day: int
    created_at: str

class TransactionCreate(BaseModel):
    type: Literal["entrada", "saida"]
    name: str
    category_id: str
    amount_to_pay: float
    due_date: str  # YYYY-MM-DD
    is_recurring: bool = False
    payment_method: Optional[Literal["pix", "credito", "debito", "dinheiro"]] = None
    paid_date: Optional[str] = None
    amount_paid: Optional[float] = None
    status: Literal["pago", "nao_pago"] = "nao_pago"
    payer_name: Optional[str] = None
    notes: Optional[str] = None
    institution_id: Optional[str] = None
    credit_card_id: Optional[str] = None

class TransactionUpdate(BaseModel):
    type: Optional[Literal["entrada", "saida"]] = None
    name: Optional[str] = None
    category_id: Optional[str] = None
    amount_to_pay: Optional[float] = None
    due_date: Optional[str] = None
    is_recurring: Optional[bool] = None
    payment_method: Optional[Literal["pix", "credito", "debito", "dinheiro"]] = None
    paid_date: Optional[str] = None
    amount_paid: Optional[float] = None
    status: Optional[Literal["pago", "nao_pago"]] = None
    payer_name: Optional[str] = None
    notes: Optional[str] = None
    institution_id: Optional[str] = None
    credit_card_id: Optional[str] = None

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    transaction_id: str
    user_id: str
    type: str
    name: str
    category_id: str
    amount_to_pay: float
    due_date: str
    is_recurring: bool
    payment_method: Optional[str] = None
    paid_date: Optional[str] = None
    amount_paid: Optional[float] = None
    status: str
    payer_name: Optional[str] = None
    notes: Optional[str] = None
    institution_id: Optional[str] = None
    credit_card_id: Optional[str] = None
    created_at: str

# ============== HELPERS ==============

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def make_jwt(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRES_HOURS),
        "iat": datetime.now(timezone.utc),
        "type": "jwt"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_user_by_id(user_id: str) -> Optional[dict]:
    return await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})

async def get_current_user(
    request: Request,
    authorization: Optional[str] = Header(None),
    session_token: Optional[str] = Cookie(None)
) -> dict:
    """Validate via cookie session_token, then Bearer (session_token or JWT)."""
    # 1. Cookie session_token (Emergent Google)
    if session_token:
        sess = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if sess:
            expires_at = sess["expires_at"]
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at >= datetime.now(timezone.utc):
                user = await get_user_by_id(sess["user_id"])
                if user:
                    return user

    # 2. Authorization Bearer
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        # Try JWT first
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user = await get_user_by_id(payload["user_id"])
            if user:
                return user
        except jwt.InvalidTokenError:
            pass
        # Try as session_token
        sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
        if sess:
            user = await get_user_by_id(sess["user_id"])
            if user:
                return user

    raise HTTPException(status_code=401, detail="Não autenticado")

# ============== AUTH ENDPOINTS ==============

@api_router.post("/auth/signup")
async def signup(data: SignupRequest):
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    doc = {
        "user_id": user_id,
        "email": data.email.lower(),
        "name": data.name,
        "picture": None,
        "password_hash": hash_password(data.password),
        "created_at": now_iso()
    }
    await db.users.insert_one(doc)
    token = make_jwt(user_id)
    return {
        "token": token,
        "user": {"user_id": user_id, "email": data.email.lower(), "name": data.name, "picture": None}
    }

@api_router.post("/auth/login")
async def login(data: LoginRequest):
    user = await db.users.find_one({"email": data.email.lower()})
    if not user or not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    if not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    token = make_jwt(user["user_id"])
    return {
        "token": token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "picture": user.get("picture")
        }
    }

@api_router.post("/auth/google/session")
async def google_session(payload: SessionExchange, response: Response):
    """Exchange Emergent session_id for our session_token, set cookie."""
    async with httpx.AsyncClient(timeout=15) as http:
        r = await http.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": payload.session_id}
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Sessão Google inválida")
        data = r.json()

    email = data["email"].lower()
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": data.get("name", existing["name"]), "picture": data.get("picture")}}
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": data.get("name", email),
            "picture": data.get("picture"),
            "password_hash": None,
            "created_at": now_iso()
        })

    session_token = data["session_token"]
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": now_iso()
    })

    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="none",
        path="/"
    )
    user = await get_user_by_id(user_id)
    return {"user": user, "session_token": session_token}

@api_router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user

@api_router.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(None)):
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}

# ============== CATEGORIES ==============

@api_router.get("/categories")
async def list_categories(user=Depends(get_current_user)):
    items = await db.categories.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(500)
    return items

@api_router.post("/categories")
async def create_category(data: CategoryCreate, user=Depends(get_current_user)):
    cat_id = f"cat_{uuid.uuid4().hex[:12]}"
    doc = {
        "category_id": cat_id,
        "user_id": user["user_id"],
        "name": data.name,
        "color": data.color or "#78716C",
        "created_at": now_iso()
    }
    await db.categories.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/categories/{category_id}")
async def update_category(category_id: str, data: CategoryCreate, user=Depends(get_current_user)):
    res = await db.categories.update_one(
        {"category_id": category_id, "user_id": user["user_id"]},
        {"$set": {"name": data.name, "color": data.color or "#78716C"}}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Categoria não encontrada")
    return await db.categories.find_one({"category_id": category_id}, {"_id": 0})

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str, user=Depends(get_current_user)):
    in_use = await db.transactions.find_one({"category_id": category_id, "user_id": user["user_id"]})
    if in_use:
        raise HTTPException(400, "Não é possível excluir: categoria vinculada a transações")
    res = await db.categories.delete_one({"category_id": category_id, "user_id": user["user_id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Categoria não encontrada")
    return {"ok": True}

# ============== INSTITUTIONS ==============

@api_router.get("/institutions")
async def list_institutions(user=Depends(get_current_user)):
    items = await db.institutions.find({"owner_user_id": user["user_id"]}, {"_id": 0}).to_list(500)
    return items

@api_router.post("/institutions")
async def create_institution(data: InstitutionCreate, user=Depends(get_current_user)):
    inst_id = f"inst_{uuid.uuid4().hex[:12]}"
    doc = {
        "institution_id": inst_id,
        "owner_user_id": user["user_id"],
        "name": data.name,
        "participants": [p.model_dump() for p in data.participants],
        "created_at": now_iso()
    }
    await db.institutions.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/institutions/{institution_id}")
async def get_institution(institution_id: str, user=Depends(get_current_user)):
    inst = await db.institutions.find_one(
        {"institution_id": institution_id, "owner_user_id": user["user_id"]}, {"_id": 0}
    )
    if not inst:
        raise HTTPException(404, "Instituição não encontrada")
    return inst

@api_router.put("/institutions/{institution_id}")
async def update_institution(institution_id: str, data: InstitutionCreate, user=Depends(get_current_user)):
    res = await db.institutions.update_one(
        {"institution_id": institution_id, "owner_user_id": user["user_id"]},
        {"$set": {"name": data.name, "participants": [p.model_dump() for p in data.participants]}}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Instituição não encontrada")
    return await db.institutions.find_one({"institution_id": institution_id}, {"_id": 0})

@api_router.delete("/institutions/{institution_id}")
async def delete_institution(institution_id: str, user=Depends(get_current_user)):
    res = await db.institutions.delete_one(
        {"institution_id": institution_id, "owner_user_id": user["user_id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(404, "Instituição não encontrada")
    # detach transactions
    await db.transactions.update_many(
        {"institution_id": institution_id, "user_id": user["user_id"]},
        {"$set": {"institution_id": None}}
    )
    return {"ok": True}

# ============== CREDIT CARDS ==============

@api_router.get("/cards")
async def list_cards(user=Depends(get_current_user)):
    items = await db.credit_cards.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(100)
    return items

@api_router.post("/cards")
async def create_card(data: CreditCardCreate, user=Depends(get_current_user)):
    card_id = f"card_{uuid.uuid4().hex[:12]}"
    doc = {
        "card_id": card_id, "user_id": user["user_id"], "name": data.name,
        "limit": data.limit, "closing_day": data.closing_day, "due_day": data.due_day,
        "created_at": now_iso()
    }
    await db.credit_cards.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/cards/{card_id}")
async def update_card(card_id: str, data: CreditCardCreate, user=Depends(get_current_user)):
    res = await db.credit_cards.update_one(
        {"card_id": card_id, "user_id": user["user_id"]},
        {"$set": data.model_dump()}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Cartão não encontrado")
    return await db.credit_cards.find_one({"card_id": card_id}, {"_id": 0})

@api_router.delete("/cards/{card_id}")
async def delete_card(card_id: str, user=Depends(get_current_user)):
    res = await db.credit_cards.delete_one({"card_id": card_id, "user_id": user["user_id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Cartão não encontrado")
    return {"ok": True}

# ============== TRANSACTIONS ==============

def _month_range(year: int, month: int):
    start = date(year, month, 1)
    if month == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month + 1, 1)
    return start.isoformat(), end.isoformat()

async def _build_month_transactions(user_id: str, year: int, month: int) -> List[dict]:
    """Return all transactions visible in given month (own + recurring from past)."""
    start_iso, end_iso = _month_range(year, month)
    # Non-recurring in month
    in_month = await db.transactions.find({
        "user_id": user_id,
        "is_recurring": False,
        "due_date": {"$gte": start_iso, "$lt": end_iso}
    }, {"_id": 0}).to_list(2000)
    # Recurring: created on or before end of month → echo as instance of this month
    recurring = await db.transactions.find({
        "user_id": user_id,
        "is_recurring": True,
        "due_date": {"$lt": end_iso}
    }, {"_id": 0}).to_list(2000)
    result = list(in_month)
    for tx in recurring:
        # if original due_date falls within this month, keep as-is
        if start_iso <= tx["due_date"] < end_iso:
            result.append(tx)
            continue
        # otherwise, project a virtual instance for this month using same day
        try:
            orig = date.fromisoformat(tx["due_date"])
            day = min(orig.day, 28)
            virtual_due = date(year, month, day).isoformat()
            v = dict(tx)
            v["due_date"] = virtual_due
            v["transaction_id"] = f"{tx['transaction_id']}__{year}-{month:02d}"
            v["_virtual"] = True
            result.append(v)
        except Exception:
            pass
    return result

@api_router.get("/transactions")
async def list_transactions(
    year: int, month: int,
    institution_id: Optional[str] = None,
    user=Depends(get_current_user)
):
    items = await _build_month_transactions(user["user_id"], year, month)
    if institution_id is not None:
        items = [t for t in items if t.get("institution_id") == institution_id]
    items.sort(key=lambda x: x["due_date"])
    return items

@api_router.post("/transactions")
async def create_transaction(data: TransactionCreate, user=Depends(get_current_user)):
    cat = await db.categories.find_one({"category_id": data.category_id, "user_id": user["user_id"]})
    if not cat:
        raise HTTPException(400, "Categoria inválida")
    tx_id = f"tx_{uuid.uuid4().hex[:12]}"
    doc = {
        "transaction_id": tx_id,
        "user_id": user["user_id"],
        "created_at": now_iso(),
        **data.model_dump()
    }
    await db.transactions.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/transactions/{transaction_id}")
async def update_transaction(transaction_id: str, data: TransactionUpdate, user=Depends(get_current_user)):
    # strip virtual suffix if present
    real_id = transaction_id.split("__")[0]
    update = {k: v for k, v in data.model_dump().items() if v is not None}
    res = await db.transactions.update_one(
        {"transaction_id": real_id, "user_id": user["user_id"]},
        {"$set": update}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Transação não encontrada")
    return await db.transactions.find_one({"transaction_id": real_id}, {"_id": 0})

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str, user=Depends(get_current_user)):
    real_id = transaction_id.split("__")[0]
    res = await db.transactions.delete_one({"transaction_id": real_id, "user_id": user["user_id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Transação não encontrada")
    return {"ok": True}

# ============== DASHBOARD ==============

@api_router.get("/dashboard/summary")
async def dashboard_summary(year: int, month: int, institution_id: Optional[str] = None, user=Depends(get_current_user)):
    items = await _build_month_transactions(user["user_id"], year, month)
    if institution_id is not None:
        items = [t for t in items if t.get("institution_id") == institution_id]

    total_despesas = 0.0
    total_despesas_dinheiro = 0.0
    total_despesas_credito = 0.0
    total_entradas = 0.0
    total_pago = 0.0
    total_pendente = 0.0
    entradas_por_pessoa: dict = {}

    for t in items:
        amt_pay = float(t.get("amount_to_pay") or 0)
        amt_paid = float(t.get("amount_paid") or 0)
        if t["type"] == "saida":
            total_despesas += amt_pay
            pm = t.get("payment_method")
            if pm == "dinheiro":
                total_despesas_dinheiro += amt_pay
            elif pm == "credito":
                total_despesas_credito += amt_pay
            if t.get("status") == "pago":
                total_pago += (amt_paid or amt_pay)
            else:
                total_pendente += amt_pay
        else:
            total_entradas += amt_pay
            payer = t.get("payer_name") or "Não informado"
            entradas_por_pessoa[payer] = entradas_por_pessoa.get(payer, 0) + amt_pay

    diagnostico = total_entradas - total_despesas

    # Institution share split (per person amounts)
    institution_breakdown = None
    if institution_id:
        inst = await db.institutions.find_one(
            {"institution_id": institution_id, "owner_user_id": user["user_id"]}, {"_id": 0}
        )
        if inst:
            saidas = total_despesas
            institution_breakdown = [
                {"name": p["name"], "percentage": p.get("percentage", 0),
                 "amount": round(saidas * (p.get("percentage", 0) / 100.0), 2)}
                for p in inst.get("participants", [])
            ]

    return {
        "year": year, "month": month,
        "total_despesas": round(total_despesas, 2),
        "total_despesas_dinheiro": round(total_despesas_dinheiro, 2),
        "total_despesas_credito": round(total_despesas_credito, 2),
        "total_entradas": round(total_entradas, 2),
        "total_pago": round(total_pago, 2),
        "total_pendente": round(total_pendente, 2),
        "entradas_por_pessoa": [{"name": k, "amount": round(v, 2)} for k, v in entradas_por_pessoa.items()],
        "diagnostico": round(diagnostico, 2),
        "institution_breakdown": institution_breakdown,
        "transactions_count": len(items)
    }

# ============== HEALTH ==============

@api_router.get("/")
async def root():
    return {"message": "Kontas API"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
