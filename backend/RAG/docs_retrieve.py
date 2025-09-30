import re
from typing import List, Dict, Optional
from langchain_core.documents import Document
from search import vectordb
import re
from typing import Optional, Dict

def extract_article_and_symbol(query: str) -> Optional[Dict[str, str]]:
    # Tìm Điều
    article_match = re.search(r"(?i)\bđiều\s*(\d+)\b", query)
    # Tìm số ký hiệu
    sokyhieu_match = re.search(r"(?i)\b(\d{1,4}/\d{4}(?:/[A-ZÀ-Ỵa-zà-ỵ0-9\-]+)+)\b", query)

    if article_match and sokyhieu_match:
        article = f"điều {article_match.group(1)}"
        so_ky_hieu = sokyhieu_match.group(1).upper()
        return {"article": article, "so_ky_hieu": so_ky_hieu}
    return None


def first_retrieve(query: str, vectordb) -> List[Document]:
    """
    Truy xuất tài liệu từ ChromaDB bằng metadata nếu có, nếu không trả về rỗng (không fallback sang semantic search).
    """
    extracted = extract_article_and_symbol(query)
    print("extracted:", extracted)
    if extracted:
        try:
            # Truy xuất tất cả tài liệu có cùng số ký hiệu
            result = vectordb.get(
                where={"so_ky_hieu": {"$eq": extracted["so_ky_hieu"]}},
                include=["documents", "metadatas"]
            )
            if result and result.get("documents"):
                filtered_docs = []
                for doc, meta in zip(result["documents"], result["metadatas"]):
                    ten = meta.get("ten", "").lower()
                    match = re.search(r"điều\s+(\d+)", ten)
                    if match and f"điều {match.group(1)}" == extracted["article"]:
                        filtered_docs.append(Document(page_content=doc, metadata=meta))
                if filtered_docs:
                    print("✅ Tìm thấy tài liệu bằng `so_ky_hieu` + `dieu` (trích từ `ten`).")
                    return filtered_docs
        except Exception as e:
            print("Lỗi khi truy vấn metadata:", e)

    # Nếu không tìm thấy → trả về rỗng
    print("Không tìm thấy tài liệu bằng metadata.")
    return []

# query = "Điều 2 Thông tư ngày 25/05/2016"
# docs = first_retrieve(query, vectordb=vectordb, top_k=1)

# for doc in docs:
#     print("---------")
#     print("Metadata:", doc.metadata)
#     print("Content:", doc.page_content[:300])  # in 300 ký tự đầu

