from bm25_search import bm25_search
from search import vectordb
from sentence_transformers import CrossEncoder

# Khởi tạo model reranker toàn cục (chỉ load 1 lần)
reranker = CrossEncoder('AITeamVN/Vietnamese_Reranker')

def rerank_with_model(query, docs, top_k):
    # print("\n[LOG] Các văn bản truyền vào rerank model:")
    # for i, doc in enumerate(docs, 1):
    #     print(f"--- Văn bản {i} ---")
    #     print(f"ID: {doc.get('id_dieu')}")
    #     print(f"Tên: {doc.get('ten')}")
    #     print(f"Ngày: {doc.get('ngay')}")
    #     # print(f"Nội dung: {doc.get('noi_dung')}")
    #     print()
    # Gộp cả tiêu đề, ngày, nội dung để truyền vào reranker
    pairs = [
        (query, f"Văn bản : {doc.get('ten', '')}\n Ngày tháng năm hiệu lực: {doc.get('ngay', '')}\nNội dung: {doc.get('noi_dung', '')}")
        for doc in docs
    ]
    scores = reranker.predict(pairs)
    for doc, score in zip(docs, scores):
        doc['rerank_score'] = float(score)
    docs = sorted(docs, key=lambda x: x['rerank_score'], reverse=True)
    return docs[:top_k]

def hybrid_search(query, k, rrf_k=60, rerank=True):
    # BM25
    # bm25_results = bm25_search(query, 1)
    # bm25_id2rank = {doc['id_dieu']: rank for rank, doc in enumerate(bm25_results)}
    # Semantic
    semantic_results = vectordb.similarity_search(query, k=k*2)
    semantic_id2rank = {doc.id: rank for rank, doc in enumerate(semantic_results)}
    # Gộp tất cả id
    # all_ids = set(bm25_id2rank.keys()) | set(semantic_id2rank.keys())
    all_ids = set(semantic_id2rank.keys())
    all_docs = {}
    for id in all_ids:
        # bm25_doc = next((doc for doc in bm25_results if doc['id_dieu'] == id_dieu), None)
        semantic_doc = next((doc for doc in semantic_results if doc.id == id), None)
        if semantic_doc:
            ten = semantic_doc.metadata.get('ten')
            ngay = semantic_doc.metadata.get('ngay')
            noi_dung = semantic_doc.page_content
            id_chunk = semantic_doc.id
            id_dieu = semantic_doc.metadata.get('id_dieu')
        # elif bm25_doc:
        #     ten = bm25_doc['ten']
        #     ngay = bm25_doc['ngay']
        #     noi_dung = bm25_doc['noi_dung']
        else:
            ten = ngay = noi_dung = None
        # Tính điểm RRF
        rrf_score = 0
        # if id in bm25_id2rank:
        #     rrf_score += 1 / (rrf_k + bm25_id2rank[id_dieu])
        if id in semantic_id2rank:
            rrf_score += 1 / (rrf_k + semantic_id2rank[id])
        # Xác định type
        # if id_dieu in bm25_id2rank and id_dieu in semantic_id2rank:
        #     doc_type = 'hybrid'
        # elif id_dieu in bm25_id2rank:
        #     doc_type = 'bm25'
        # else:
        if id in semantic_id2rank:
            doc_type = 'semantic'
        all_docs[id] = {
            'id_chunk': id_chunk,
            'id_dieu': id_dieu,
            'ten': ten,
            'ngay': ngay,
            'noi_dung': noi_dung,
            'score': rrf_score,
            'type': doc_type
        }
    # Sắp xếp theo điểm RRF
    sorted_docs = sorted(all_docs.values(), key=lambda x: x['score'], reverse=True)
    # Lấy nhiều hơn để rerank tốt hơn
    top_docs = sorted_docs[:5]
    for doc in top_docs:
        print(doc)
    if rerank:
        top_docs = rerank_with_model(query, top_docs, 5)
    else:
        top_docs = top_docs[:5]
    # Nếu rerank, trả về cả trường rerank_score, nếu không thì không có trường này
    results = []
    for doc in top_docs:
        result = {
            'id_chunk': doc['id_chunk'],
            'id_dieu': doc['id_dieu'],
            'ten': doc['ten'],
            'ngay': doc['ngay'],
            'noi_dung': doc['noi_dung'],
            'score': doc['score'],
            'type': doc['type']
        }
        if rerank and 'rerank_score' in doc:
            result['rerank_score'] = doc['rerank_score']
        results.append(result)
    return results

if __name__ == "__main__":
    query = "không chấp hành tín hiệu của đèn giao thông trong năm 2025 bị phạt hành chính bao nhiêu tiền"
    k = 20  # Số kết quả muốn lấy
    results = hybrid_search(query, k, rerank=True)
    for i, doc in enumerate(results, 1):
        print(f"--- Kết quả {i} ---")
        print(f"ID chunk: {doc['id_chunk']}")
        print(f"ID: {doc['id_dieu']}")
        print(f"Tên: {doc['ten']}")
        print(f"Ngày: {doc['ngay']}")
        print(f"Score (RRF): {doc['score']:.4f}")
        print(f"Type: {doc['type']}")
        # print(f"Nội dung: {doc['noi_dung']}")
        if 'rerank_score' in doc:
            print(f"rerank_score: {doc['rerank_score']:.4f}")
        print("\n")