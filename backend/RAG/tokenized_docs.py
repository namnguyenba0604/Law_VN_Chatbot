import os
import pickle
import re
from underthesea import word_tokenize
from rank_bm25 import BM25Okapi
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from models import *
from directory import *

# ===== Load stopword =====
def load_stopwords(filepath="D:/PROJECT/backend/RAG/vietnamese-stopwords.txt") -> set[str]:
    with open(filepath, encoding="utf-8") as f:
        return {line.strip() for line in f if line.strip()}
STOPWORDS = load_stopwords()

# ===== Xử lý văn bản =====
def clean_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r'[^\w\s/]', ' ', text)  
    return re.sub(r'\s+', ' ', text).strip()

def tokenize(text: str) -> list[str]:
    # Gom các cụm số ký hiệu thành 1 token duy nhất, thay / và - bằng _
    def repl(m):
        return re.sub(r'[/\\-]', '_', m.group(0))
    text = re.sub(r'\d{1,4}(?:/\d{1,4}){1,10}/[A-ZĐa-zÀ-ỹ0-9\-]+', repl, text)
    # Thay thế "điều <số>" thành "điều_<số>"
    text = re.sub(r"điều\s+(\d+)", r"điều_\1", text, flags=re.IGNORECASE)
    return word_tokenize(text, format="text").split()

def remove_stopwords(tokens: list[str]) -> list[str]:
    return [t for t in tokens if t not in STOPWORDS and len(t) > 1]

def preprocess(text: str) -> list[str]:
    toks = tokenize(clean_text(text))
    return remove_stopwords(toks)

# ===== Kết nối ChromaDB =====
embeddings = HuggingFaceEmbeddings(model_name=ST_MODEL_PATH)
vectordb = Chroma(
    embedding_function=embeddings,
    persist_directory="D:/PROJECT/backend/RAG/chroma_db_demuc2"
)

result = vectordb.get()
documents = result["documents"]
metadatas = result["metadatas"]

# ===== Nếu đã có file index thì load, ngược lại khởi tạo mới =====
bm25_index_path = "./bm25_v2/bm25_index.pkl"

# ===== Build lại toàn bộ chỉ mục BM25 từ đầu =====
all_docs = []
all_tokenized = []
for content, metadata in zip(documents, metadatas):
    id_dieu = metadata.get("id_dieu")
    ten = metadata.get("ten", "Không rõ tên")
    ngay = metadata.get("ngay", "Không rõ ngày")
    content = content.strip()
    full_text = f"Tên văn bản: {ten}\nNgày hiệu lực: {ngay}\nNội dung: {content}"
    all_tokenized.append(preprocess(full_text))
    all_docs.append({
        "id_dieu": id_dieu,
        "ten": ten,
        "ngay": ngay,
        "noi_dung": content,
        "text": full_text
    })

bm25 = BM25Okapi(all_tokenized)
with open(bm25_index_path, "wb") as f:
    pickle.dump((bm25, all_docs, all_tokenized), f)

print(f"\nĐã build lại chỉ mục BM25 với {len(all_docs)} văn bản.")
print("\nDanh sách các văn bản đã lưu:")
for i, doc in enumerate(all_docs[-10:], 1):  # hiển thị 10 văn bản gần nhất
    print(f"{i:02d}. ID: {doc['id_dieu']} | {doc['ten']} ({doc['ngay']})")
