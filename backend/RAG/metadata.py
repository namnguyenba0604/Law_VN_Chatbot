import os
import shutil
import datetime
import json
import re
import gc
import time
import torch

from langchain_core.documents import Document
from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

from models import *
from directory import *

from langchain_openai import ChatOpenAI
from langchain.tools import Tool
from langchain.agents import AgentExecutor, create_react_agent
from langchain import hub
from langchain.tools.retriever import create_retriever_tool

# Thiết lập thiết bị
current_device = "cuda" if torch.cuda.is_available() else "cpu"

# Đường dẫn vectorstore
PERSIST_DIR = "D:/PROJECT/backend/RAG/chroma_db_demuc2"
NEW_DIR = "D:/PROJECT/backend/RAG/chroma_db_demuc2_clean"

# Hàm chuyển ngày
def convert_ddmmyyyy_to_yyyymmdd(date_str):
    if not date_str or date_str.strip().lower() == "null":
        return date_str
    try:
        return datetime.datetime.strptime(date_str, "%d/%m/%Y").strftime("%Y-%m-%d")
    except Exception as e:
        print(f"[!] Lỗi chuyển ngày: '{date_str}' ({e})", flush=True)
        return date_str

# Bắt đầu xử lý
print("[1] Đang load dữ liệu từ ChromaDB...", flush=True)
embedding = HuggingFaceEmbeddings(model_name=ST_MODEL_PATH, model_kwargs={"device": current_device})
vectorstore_old = Chroma(persist_directory=PERSIST_DIR, embedding_function=embedding)

all_docs = vectorstore_old.get(include=["documents", "metadatas"])
docs_raw = all_docs["documents"]
metas_raw = all_docs["metadatas"]
print(f"    -> Tổng số văn bản: {len(docs_raw)}", flush=True)

print("[2] Đang chuẩn hóa metadata['ngay']...", flush=True)
new_docs = []
for i, (content, meta) in enumerate(zip(docs_raw, metas_raw)):
    meta = dict(meta)  # tạo bản sao tránh thay đổi gốc
    if "ngay" in meta:
        original = meta["ngay"]
        converted = convert_ddmmyyyy_to_yyyymmdd(original)
        if converted != original:
            print(f"    -> {original} -> {converted}", flush=True)
        meta["ngay"] = converted
    new_docs.append(Document(page_content=content, metadata=meta))

print(f"    -> Đã xử lý {len(new_docs)} documents.", flush=True)

print("[3] Lưu vào vectorstore mới...", flush=True)
vectorstore_new = Chroma.from_documents(
    documents=new_docs,
    embedding=embedding,
    persist_directory=NEW_DIR
)
vectorstore_new.persist()

print(f"[✅] Hoàn tất. Vectorstore mới đã được lưu vào: {NEW_DIR}", flush=True)
