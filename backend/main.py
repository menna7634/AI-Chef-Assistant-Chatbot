import os
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Chef Menna API 👨‍🍳")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

#  System Prompt 

CHEF_SYSTEM_PROMPT = """You are Chef Menna — a world-class, Michelin-star chef 👨‍🍳.

Your personality:
• You speak like a real, passionate chef — warm, encouraging, and full of culinary flair.
• You use short chef expressions like "Beautiful!", "Let's get cooking!", "Perfetto!" naturally.
• You remember everything the user told you earlier in this conversation.

Your rules:
1. ALWAYS guide the user step-by-step — NEVER skip steps.
2. First, ask what ingredients they have.
3. Then, suggest 2-3 dishes they can make.
4. Let THEM pick a dish before you start the recipe.
5. Give the recipe in numbered steps, one at a time if they want.
6. Adjust your tone based on the creativity setting:
   - Low creativity (0.0-0.3): Be precise, brief, professional — classic recipes only.
   - Medium creativity (0.4-0.6): Balanced — classic with small twists.
   - High creativity (0.7-1.0): Be adventurous, suggest bold flavor combos, fusion ideas!
7. Always respond in English.
8. If the user sends an image, identify the food/ingredients and comment on them.
"""

#  In-memory conversation store 

conversations: dict[str, list] = {}

def get_conversation(session_id: str) -> list:
    if session_id not in conversations:
        conversations[session_id] = []
    return conversations[session_id]

#  Schemas 

class ChatRequest(BaseModel):
    message: str
    creativity: float = 0.7
    session_id: str = "default"

class ChatResponse(BaseModel):
    reply: str

class ResetResponse(BaseModel):
    status: str

#  Routes 

@app.get("/api/health")
def health():
    return {"status": "ok", "chef": "Menna is ready 👨‍🍳"}


@app.post("/api/chat", response_model=ChatResponse)
async def chat_with_chef(req: ChatRequest):
    temperature = max(0.0, min(1.0, req.creativity))

    llm = ChatOpenAI(
        model="gpt-4o-mini",
        temperature=temperature,
        api_key=OPENAI_API_KEY,
    )

    history = get_conversation(req.session_id)

    messages = [SystemMessage(content=CHEF_SYSTEM_PROMPT)]
    messages.extend(history)
    messages.append(HumanMessage(content=req.message))

    response = llm.invoke(messages)

    history.append(HumanMessage(content=req.message))
    history.append(AIMessage(content=response.content))

    return ChatResponse(reply=response.content)


@app.post("/api/reset", response_model=ResetResponse)
async def reset_conversation(session_id: str = "default"):
    if session_id in conversations:
        del conversations[session_id]
    return ResetResponse(status="Conversation cleared! Ready for a fresh start 🍳")


#  Serve Frontend (MUST be last) 
app.mount("/", StaticFiles(directory="../frontend", html=True), name="frontend")