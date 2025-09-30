import pickle
from underthesea import word_tokenize
import re
import numpy as np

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

# Load stopwords
with open("D:/PROJECT/backend/RAG/vietnamese-stopwords.txt", encoding="utf-8") as f:
    STOPWORDS = {line.strip() for line in f if line.strip()}

# Load BM25, docs, tokenized
with open("./bm25_v2/bm25_index.pkl", "rb") as f:
    bm25, docs, all_tokenized = pickle.load(f)

def bm25_search(query: str, k: int):
    query_tokens = preprocess(query)
    print(query_tokens)
    scores = bm25.get_scores(query_tokens)
    top_indices = np.argsort(scores)[::-1][:k]
    results = []
    for idx in top_indices:
        doc = docs[idx]
        results.append({
            'id_dieu': doc.get('id_dieu'),
            'ten': doc.get('ten'),
            'ngay': doc.get('ngay'),
            'score': float(scores[idx]),
            'noi_dung': doc.get('noi_dung', '')
        })
    return results 
# if __name__ == "__main__":
#     query = "điều 7 nghị định 168/2024/NĐ-CP"
#     results = bm25_search(query, 20)
#     for doc in results:
#         print(doc.get('id_dieu'))
#         print(doc.get('ten'))