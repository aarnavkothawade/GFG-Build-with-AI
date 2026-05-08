from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import asyncio
import os
import google.generativeai as genai

app = FastAPI(title="Collections Luxury Fashion API")

# Configure Gemini if API key is present
if "GEMINI_API_KEY" in os.environ:
    genai.configure(api_key=os.environ["GEMINI_API_KEY"])

# Enable CORS for frontend integration
# Set ALLOWED_ORIGINS env var in production (comma-separated URLs)
# e.g. "https://your-frontend.run.app,https://yourcustomdomain.com"
_raw_origins = os.environ.get("ALLOWED_ORIGINS", "*")
ALLOWED_ORIGINS = [o.strip() for o in _raw_origins.split(",")] if _raw_origins != "*" else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Models ---
class Product(BaseModel):
    id: int
    name: str
    price: float
    original_price: Optional[float] = None
    image_url: str
    description: str

class CartItem(BaseModel):
    product_id: int
    quantity: int

class PaymentRequest(BaseModel):
    cart: List[CartItem]
    total_amount: float
    customer_name: str
    customer_email: str

class ChatMessage(BaseModel):
    message: str

class ContactRequest(BaseModel):
    name: str
    email: str
    inquiry: str

# --- Dummy Database ---
PRODUCTS = [
    {
        "id": 1,
        "name": "Gucci Signature Patterned Jacket",
        "price": 2450.00,
        "image_url": "images/gucci_jacket.png",
        "description": "Luxurious Gucci signature patterned jacket, precision tailoring."
    },
    {
        "id": 2,
        "name": "Prada Silk Evening Dress",
        "price": 3100.00,
        "image_url": "images/prada_dress.png",
        "description": "Minimalist Prada silk evening dress, an embodiment of modern elegance."
    },
    {
        "id": 3,
        "name": "Gucci Marmont Leather Handbag",
        "price": 2200.00,
        "image_url": "images/gucci_bag.png",
        "description": "Exquisite Gucci marmont leather handbag with signature hardware."
    },
    {
        "id": 4,
        "name": "Prada Leather Loafers",
        "price": 1150.00,
        "image_url": "images/prada_shoes.png",
        "description": "Classic Prada leather loafers, perfect craftsmanship."
    },
    {
        "id": 5,
        "name": "Minimalist Wool Trench Coat",
        "price": 850.00,
        "original_price": 1400.00,
        "image_url": "images/sale_coat.png",
        "description": "Luxurious minimalist wool trench coat, essential winter wear."
    },
    {
        "id": 6,
        "name": "Silk Button-Down Shirt",
        "price": 320.00,
        "original_price": 550.00,
        "image_url": "images/sale_shirt.png",
        "description": "Premium silk button-down shirt, lightweight and elegant."
    }
]

# --- Endpoints ---

@app.get("/products", response_model=List[Product])
async def get_products():
    """Return a list of luxury items."""
    return PRODUCTS

@app.post("/process-payment")
async def process_payment(payment: PaymentRequest):
    """Simulates a payment processing delay and returns success."""
    if payment.total_amount <= 0:
        raise HTTPException(status_code=400, detail="Invalid total amount")
    
    # Simulate a 2-second delay
    await asyncio.sleep(2)
    return {"status": "success", "message": "Payment Successful. Thank you for your purchase."}

@app.post("/chat")
async def chat_concierge(chat: ChatMessage):
    """Python-powered AI Concierge."""
    if "GEMINI_API_KEY" in os.environ:
        try:
            model = genai.GenerativeModel('gemini-2.5-flash')
            prompt = f"You are a sophisticated luxury fashion concierge for the brand 'Collections'. Keep responses concise (1-2 sentences), extremely polite, and helpful. The user says: {chat.message}"
            response = model.generate_content(prompt)
            return {"reply": response.text}
        except Exception as e:
            pass # Fallback to dummy

    # Dummy Fallback
    msg = chat.message.lower()
    if "material" in msg or "fabric" in msg or "leather" in msg:
        reply = "We source only the finest materials globally, including Italian silk, full-grain obsidian leather, and hand-sourced cashmere."
    elif "price" in msg or "cost" in msg or "expensive" in msg:
        reply = "Collections represents an investment in timeless elegance. Our pieces reflect unparalleled craftsmanship and exclusivity."
    elif "shipping" in msg or "delivery" in msg:
        reply = "We offer complimentary white-glove delivery worldwide."
    elif "hello" in msg or "hi" in msg or "greetings" in msg:
        reply = "Welcome to Collections. I am your personal concierge. How may I assist you today?"
    else:
        reply = "I appreciate your inquiry. As your dedicated concierge, I am here to provide bespoke assistance. Could you elaborate on your desires?"
        
    return {"reply": reply}

@app.post("/contact-submit")
async def submit_contact(contact: ContactRequest):
    """Handles incoming contact inquiries."""
    # In a real app, this would send an email or save to a DB
    return {"status": "success", "message": f"Thank you, {contact.name}. A Collections representative will be in touch shortly."}
