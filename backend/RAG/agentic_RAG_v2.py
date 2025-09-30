from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
# from langchain.tools.retriever import create_retriever_tool
from models import *
from directory import *
import torch
from langchain_openai import ChatOpenAI
import json
import re
from hybrid_search import hybrid_search
from langchain_core.documents import Document
from docs_retrieve import first_retrieve
from semantic_router import SemanticRouter
from search import vectordb
current_device = "cpu"
if torch.cuda.is_available():
    current_device = "cuda"

# print(vectordb._collection.count())

# # Tạo retriever từ vector database
# retriever = vectordb.as_retriever()

# # Tạo retriever tool từ base retriever
# retriever_tool = create_retriever_tool(
#     retriever=retriever, 
#     name="Law_retriever", 
#     description="Truy xuất các đoạn văn bản luật Việt Nam theo câu hỏi của người dùng"
# )

# Khởi tạo OpenAI LLM
print("Đang khởi tạo OpenAI GPT-4o-mini...")

# Tạo ChatOpenAI instance
llm = ChatOpenAI(
    model="gpt-4o-mini-2024-07-18",
    temperature=0,
    api_key=OPENAI_API_KEY
)

print("OpenAI LLM đã được khởi tạo thành công!")

print("Agent với OpenAI GPT-4o-mini đã được khởi tạo thành công!")

# Khởi tạo HybridRetriever
# hybrid_retriever = HybridRetriever(
#     persist_directory='D:/PROJECT/backend/RAG/chroma_db_demuc2',
#     embedding_model=ST_MODEL_PATH,
#     reranker_model="AITeamVN/Vietnamese_Reranker",
#     bm25_cache_path='D:/PROJECT/backend/RAG/bm25_cache'
# )

# Khởi tạo SemanticRouter
semantic_router = SemanticRouter()

def render_documents(documents, is_hybrid=True):
    if(is_hybrid):
        return "\n\n".join([
            f"""### Văn bản {i+1}
- **ID điều luật**: {doc.get('id_chunk', '')} 
- **Tên điều luật**: {doc.get('ten', '')}
{doc.get('noi_dung', '')}
"""
         for i, doc in enumerate(documents)
        ])
    else:
        return "\n\n".join([
            f"""### Văn bản {i+1}
- **ID điều luật**: {doc.metadata.get('id_dieu', '')}
- **Tên điều luật**: {doc.metadata.get('ten', '')}
{doc.page_content.strip()}
"""
        for i, doc in enumerate(documents)
        ])
        
def extract_json(text):
    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        return json.loads(match.group())
    return None
# === Rewrite Question: Viết lại câu hỏi với ngôn ngữ pháp luật hơn ===
def rewrite_question(question, llm, history=None):
    history = history or []
    history_text = build_history_text(history, max_turns=5)
    print("\n=== LỊCH SỬ HỘI THOẠI (REWRITE) ===")
    print(history_text if history_text else "(Chưa có lịch sử hội thoại)")
    print("=== KẾT THÚC LỊCH SỬ HỘI THOẠI ===\n")
    rewrite_prompt = (
        "Bạn là một trợ lý AI chuyên về pháp luật Việt Nam.\n"
        "Dưới đây là lịch sử hội thoại gần nhất giữa người dùng và trợ lý (nếu có):\n"
        "------------------\n"
        f"{history_text if history_text else '(Chưa có lịch sử hội thoại)'}"
        "------------------\n"
        "Bổ sung context cần thiết từ lịch sử hội thoại nếu có.\n"
        "Hãy viết lại câu hỏi phù hợp với ngôn ngữ sử dụng trong luật pháp Việt Nam"
        "Chỉ trả về duy nhất câu hỏi đã được viết lại, không thêm bất kỳ giải thích nào.\n"
        f"Câu hỏi người dùng: {question}"
    )
    try:
        response = llm.invoke(rewrite_prompt)
        rewritten = response.content.strip()
        return rewritten
    except Exception as e:
        return f"Lỗi khi viết lại câu hỏi: {str(e)}"

def analyze_documents(question, documents, current_understanding, llm):
    docs_content = render_documents(documents, is_hybrid=True)
    log_debug(f"[DEBUG] Các văn bản pháp luật: {docs_content}")
    analysis_prompt = f"""
Bạn là một chuyên gia luật Việt Nam. Hãy phân tích các văn bản pháp luật dưới đây để xác định
liệu bạn có đủ thông tin để trả lời câu hỏi của người dùng hay không.

Câu hỏi: {question}

Hiểu biết hiện tại: {current_understanding}

Các văn bản pháp luật:
{docs_content}

Lưu ý QUAN TRỌNG: Nếu câu hỏi hoặc subquery mang ý nghĩa phủ định (ví dụ: hỏi về những trường hợp KHÔNG cần, KHÔNG phải, KHÔNG bắt buộc...), tuyệt đối không được chuyển thành câu hỏi khẳng định hoặc làm thay đổi ý nghĩa phủ định đó trong bất kỳ trường hợp nào. Khi sinh subquery, phải giữ nguyên ý định phủ định nếu có.

Hãy phân tích và trả về JSON với 5 trường:
- 'can_answer': true nếu có đủ thông tin để trả lời hoàn chỉnh câu hỏi, false nếu chưa đủ
- 'missing_info': mô tả thông tin còn thiếu (nếu can_answer = false), hoặc null nếu đã đủ
- 'subquery': câu hỏi cụ thể để tìm thông tin còn thiếu, không trùng với câu hỏi gốc, (nếu can_answer = false), hoặc null nếu đã đủ
- 'current_understanding': các đoạn thông tin liên quan đến câu hỏi từ các văn bản, mỗi đoạn gồm 'text' là thông tin hiểu biết và 'ten' là tên điều của văn bản đó
- 'used_doc_ids': danh sách ID văn bản đã sử dụng để tạo hiểu biết
"""
    try:
        response = llm.invoke(analysis_prompt)
        result = extract_json(response.content)
        if result:
            return result
        return {
            "can_answer": False,
            "missing_info": "Không thể phân tích văn bản",
            "subquery": question,
            "current_understanding": [],
            "used_doc_ids": []
        }
    except Exception as e:
        return {
            "can_answer": False,
            "missing_info": f"Lỗi khi phân tích: {str(e)}",
            "subquery": question,
            "current_understanding": [],
            "used_doc_ids": []
        }

def build_history_text(history, max_turns=5):
    history = history[-max_turns:] if len(history) > max_turns else history
    history_text = ""
    for turn in history:
        history_text += f"Người dùng: {turn['question']}\nTrợ lý: {turn['response']}\n"
    return history_text
def build_final_prompt(clarified_question, history_text, current_understanding, docs_content):
    understanding_text = "\n".join([
        f"- {item['text']} (Nguồn: {item['ten']})" for item in current_understanding
    ])
    log_debug(f"[DEBUG] understanding_text: {understanding_text}")
    return f"""
    Bạn là một trợ lý AI chuyên về pháp luật Việt Nam.
    ------------------
    {history_text if history_text else '(Chưa có lịch sử hội thoại)'}
    ------------------
    Câu hỏi hiện tại: {clarified_question}

    Hiểu biết tổng hợp: 
    {understanding_text}

    Các văn bản pháp luật để tham khảo:
    {docs_content}

    HƯỚNG DẪN XỬ LÝ:
         "- Nếu có nhiều văn bản có nội dung quy định cùng một vấn đề khác nhau, chọn văn bản MỚI NHẤT\n"
         "- Nếu câu hỏi có đề cập đến mốc thời gian cụ thể, chọn văn bản có ngày hiệu lực phù hợp với mốc thời gian đó\n"
         "- Không cần dùng hết tất cả văn bản.\n"
         "- Khi trả lời: căn cứ theo điều luật → trích dẫn → kết luận rõ ràng.\n"
         "Hãy trả lời bằng tiếng Việt, rõ ràng, mạch lạc, có cấu trúc."
    Sau khi trả lời, hãy trả về kết quả dưới dạng JSON với 2 trường:
    {{
      "answer": toàn bộ câu trả lời thu được từ hướng dẫn trên (giữ nguyên các dấu xuống dòng).
      "used_doc_ids": danh sách id_dieu của các văn bản đã sử dụng để trả lời.
    }}
"""
def log_debug(message):
    with open('D:/PROJECT/backend/RAG/debug_log.txt', 'a', encoding='utf-8') as f:
        f.write(str(message) + '\n')
def ask_question(question, history=None, max_iterations=3):
    history = history or []
    history_text = build_history_text(history, max_turns=5)
    # Phân loại intent trước khi xử lý
    intent, Slegal, Schat = semantic_router.route_query(question)
    if intent == 'chitchat':
        # Truyền thẳng vào LLM
        chitchat_prompt = f"Bạn là trợ lý Ai luật Việt Nam, hãy trả lời bằng tiếng Việt \nCâu hỏi: {question}"
        response = llm.invoke(chitchat_prompt)
        return {
            "answer": response.content.strip(),
            "references": [],
            # "intent": intent,
            # "Slegal": Slegal,
            # "Schat": Schat
        }
    # Log câu hỏi ban đầu
    log_debug(f"[DEBUG] CÂU HỎI BAN ĐẦU: {question}")
    rewritten_question = rewrite_question(question, llm, history)
    # Log câu hỏi sau khi rewrite_question xử lý
    log_debug(f"[DEBUG] CÂU HỎI SAU rewrite_question: {rewritten_question}")
    if rewritten_question == "Lỗi khi viết lại câu hỏi:":
        return {"answer": rewritten_question, "references": []}

    clarified_question = rewritten_question
    current_understanding = []
    citation_trace = []
    reference_docs = []
    vb_da_truy_xuat = set()
    previous_missing_info = None
    id2doc = {}  # mapping id_dieu -> document

    current_query = clarified_question  # Ban đầu là câu hỏi đã làm rõ
    first_docs = first_retrieve(current_query, vectordb)
    if first_docs:
        documents = first_docs
        # Nếu tìm được tài liệu bằng metadata, trả về luôn kết quả
        docs_content = render_documents(documents, is_hybrid=False)
        log_debug(f"[DEBUG] docs_content: {docs_content}")
        final_prompt = build_final_prompt(current_query, history_text, [], docs_content)
        final_response = llm.invoke(final_prompt)
        result = extract_json(final_response.content)
        log_debug(f"[DEBUG] result: {result}")
        if result:
            answer = result.get("answer", "")
            used_doc_ids = result.get("used_doc_ids", [])
            reference_docs = [doc for doc in documents if doc.metadata.get('id_dieu', '') in used_doc_ids]
            reference_docs = merge_reference_docs(reference_docs, is_dict=False)
            return {
                "answer": answer,
                "references": [
                    {
                        "mapc": doc.get('id_dieu', ''),
                        "ten": doc.get('ten', f'Văn bản {i+1}'),
                        "ngay": doc.get('ngay', 'Không rõ ngày'),
                        "noidung": doc.get('noi_dung', '')
                    } for i, doc in enumerate(reference_docs)
                ],
                "citation_trace": [used_doc_ids]
                }
        else:
            answer = final_response.content
            reference_docs = documents
            reference_docs = merge_reference_docs(reference_docs)
            return {
                "answer": answer,
                "references": [
                    {
                        "mapc": doc.get('id_dieu', ''),
                        "ten": doc.get('ten', f'Văn bản {i+1}'),
                        "ngay": doc.get('ngay', 'Không rõ ngày'),
                        "noidung": doc.get('noi_dung', '')
                    } for i, doc in enumerate(reference_docs)
                ],
                "citation_trace": [[]]
                }
    else:
        for iteration in range(max_iterations):
            # Log câu hỏi ở mỗi vòng lặp
            log_debug(f"[DEBUG] VÒNG LẶP {iteration+1} - current_query: {current_query}")
             # Số lượng văn bản truy xuất tăng dần: 10, 20, 30...
            num_fetch = 10 * (iteration + 1)
            search_results = hybrid_search(current_query, k=num_fetch)
            documents = [result for result in search_results]
            log_debug(f"[DEBUG] Sử dụng hybrid_search, số tài liệu: {len(documents)}")
            all_docs = documents
            # Lọc ra các tài liệu chưa từng dùng
            # documents = [doc for doc in all_docs if doc.metadata.get("id_dieu") not in vb_da_truy_xuat]
            documents = [doc for doc in all_docs if doc.get("id_chunk") not in vb_da_truy_xuat]
            # Thêm đoạn này ngay sau khi lấy được documents
            for doc in documents:
                 # id_dieu = doc.metadata.get("id_dieu")
                id_dieu = doc.get("id_chunk")
                if id_dieu and id_dieu not in id2doc:
                    id2doc[id_dieu] = doc
            # Log các văn bản đã bị loại đi
            # removed_docs = [doc for doc in all_docs if doc.metadata.get("id_dieu") in vb_da_truy_xuat]
            removed_docs = [doc for doc in all_docs if doc.get("id_chunk") in vb_da_truy_xuat]
            if removed_docs:
                log_debug(f"[DEBUG] Lần {iteration+1} - ĐÃ LOẠI: {len(removed_docs)} văn bản đã dùng ở các vòng trước:")
                for i, doc in enumerate(removed_docs):
                    # log_debug(f"[DEBUG] Lần {iteration+1} - ĐÃ LOẠI - Tài liệu {i+1}: id_dieu={doc.metadata.get('id_dieu')} - {doc.metadata.get('ten', '')}")
                    log_debug(f"[DEBUG] Lần {iteration+1} - ĐÃ LOẠI - Tài liệu {i+1}: id_dieu={doc.get('id_chunk')} - {doc.get('ten', '')}")
            log_debug(f"[DEBUG] Số tài liệu truy xuất lần {iteration+1}: {len(all_docs)}")
            for i, doc in enumerate(all_docs):
                # log_debug(f"[DEBUG] Lần {iteration+1} - ALL - Tài liệu {i+1}: id_dieu={doc.metadata.get('id_dieu')} - {doc.metadata.get('ten', '')}")
                log_debug(f"[DEBUG] Lần {iteration+1} - ALL - Tài liệu {i+1}: id_dieu={doc.get('id_chunk')} - {doc.get('ten', '')}")
            log_debug(f"[DEBUG] Số tài liệu sau khi loại trùng lần {iteration+1}: {len(documents)}")
            for i, doc in enumerate(documents):
                # log_debug(f"[DEBUG] Lần {iteration+1} - DÙNG - Tài liệu {i+1}: id_dieu={doc.metadata.get('id_dieu')} - {doc.metadata.get('ten', '')}")
                log_debug(f"[DEBUG] Lần {iteration+1} - DÙNG - Tài liệu {i+1}: id_dieu={doc.get('id_chunk')} - {doc.get('ten', '')}")
            if not documents:
                return {"answer": f"Không tìm thấy văn bản pháp luật liên quan đến câu hỏi: {current_query}", "references": []}

            analysis = analyze_documents(current_query, documents, current_understanding, llm)
            log_debug(f"[DEBUG] Kết quả phân tích: {analysis}")
            used_ids = analysis.get("used_doc_ids", [])
            # used_docs = [doc for doc in documents if doc.metadata.get("id_dieu") in used_ids]
            used_docs = [doc for doc in documents if doc.get("id_chunk") in used_ids]

            citation_trace.append(used_ids)
            # Thêm các tài liệu dùng vào reference_docs nếu chưa có
            # reference_docs.extend([doc for doc in used_docs if doc.metadata.get("id_dieu") not in [d.metadata.get("id_dieu") for d in reference_docs]])
            reference_docs.extend([doc for doc in used_docs if doc.get("id_chunk") not in [d.get("id_chunk") for d in reference_docs]])
            # Cập nhật set các id đã dùng
            # vb_da_truy_xuat.update([doc.metadata.get("id_dieu") for doc in documents])
            vb_da_truy_xuat.update([doc.get("id_chunk") for doc in documents])

            # Lưu lại document gốc cho từng đoạn hiểu biết mới
            for item in analysis.get("current_understanding", []):
                id_dieu = item.get("ten")
                if id_dieu and id_dieu not in id2doc:
                    # doc = next((doc for doc in documents if doc.metadata.get("id_dieu") == id_dieu), None)
                    doc = next((doc for doc in documents if doc.get("id_chunk") == id_dieu), None)
                    if doc:
                        id2doc[id_dieu] = doc

            if analysis.get("can_answer"):
                current_understanding.extend(analysis.get("current_understanding", []))
                all_ids = used_ids
                final_docs = [id2doc[id_] for id_ in all_ids if id_ in id2doc]
                # Log các văn bản cuối cùng được chọn
                log_debug(f"[DEBUG] final_docs: {final_docs}")
                log_debug(f"[DEBUG] current_understanding: {current_understanding}")
                log_debug(f"[DEBUG] id2doc keys: {list(id2doc.keys())}")
                log_debug(f"[DEBUG] all_ids: {all_ids}")
                log_debug(f"[DEBUG] Các văn bản cuối cùng truyền vào final_prompt: "
                      f"{[{'id_dieu': doc.get('id_chunk'), 'ten': doc.get('ten')} for doc in final_docs]}")
                # Log nội dung các văn bản truyền vào final_prompt
                # for doc in final_docs:
                #     log_debug(f"[DEBUG] Văn bản truyền vào final_prompt: id_dieu={doc.metadata.get('id_dieu')}, ten={doc.metadata.get('ten')}, noidung={doc.page_content}")
                docs_content = render_documents(final_docs, is_hybrid = True)
                log_debug(f"[DEBUG] Văn bản truyền vào final_prompt: {docs_content}")
                final_prompt = build_final_prompt(clarified_question, history_text, current_understanding, docs_content)
                final_response = llm.invoke(final_prompt)
                log_debug(f"[DEBUG] used_doc_ids: {used_ids}")
                log_debug(f"[DEBUG] Số tài liệu dùng để trả lời: {len(used_docs)}")
                log_debug(f"[DEBUG] used_doc_ids_set sau vòng {iteration+1}: {vb_da_truy_xuat}")
                result = extract_json(final_response.content)
                if result:
                    answer = result.get("answer", "")
                    used_doc_ids = result.get("used_doc_ids", [])
                    reference_docs = [doc for doc in final_docs if doc.get("id_chunk") in used_doc_ids]
                    reference_docs = merge_reference_docs(reference_docs, is_dict=True)
                    return {
                        "answer": answer,
                        "references": [
                            {
                                "mapc": doc.get('id_dieu', ''),
                                "ten": doc.get('ten', f'Văn bản {i+1}'),
                                "ngay": doc.get('ngay', 'Không rõ ngày'),
                                "noidung": doc.get('noi_dung', '')
                            } for i, doc in enumerate(reference_docs)
                        ],
                        "citation_trace": citation_trace
                    }
                else:
                    answer = final_response.content
                    reference_docs = final_docs  # fallback nếu không parse được
                    reference_docs = merge_reference_docs(reference_docs, is_dict=True)
                    return {
                        "answer": answer,
                        "references": [
                            {
                                "mapc": doc.get('id_dieu', ''),
                                "ten": doc.get('ten', f'Văn bản {i+1}'),
                                "ngay": doc.get('ngay', 'Không rõ ngày'),
                                "noidung": doc.get('noi_dung', '')
                            } for i, doc in enumerate(reference_docs)
                        ],
                        "citation_trace": citation_trace
                    }

            # Dừng nếu thông tin thiếu không thay đổi
            if previous_missing_info == analysis.get("missing_info"):
                break
            previous_missing_info = analysis.get("missing_info")

            current_understanding.extend(analysis.get("current_understanding", []))

            current_query = analysis.get("subquery", current_query)

        return {
            "answer": "Không thể trả lời đầy đủ câu hỏi với các tài liệu hiện tại.",
            "references": [],
            "citation_trace": citation_trace
        }
# if __name__ == "__main__":
#     test_question = "Vượt đèn đỏ không bị xử phạt hành chính khi nào?"
#     print(f"\nCâu hỏi test: {test_question}")
#     print(f"Trả lời: {ask_question(test_question)}")

def remove_head_lines(text, n):
    lines = text.splitlines()
    return '\n'.join(lines[n:]).lstrip('\n')

def merge_reference_docs(reference_docs, is_dict=True):
    merged = {}
    for i, doc in enumerate(reference_docs):
        if is_dict:
            id_key = doc.get('id_dieu')
            if not id_key:
                continue
            new_noidung = doc.get('noi_dung') or ''
            if id_key in merged:
                old_noidung = merged[id_key]['noi_dung']
                # Đoạn nối tiếp: loại 3 dòng đầu
                new_noidung_clean = remove_head_lines(new_noidung, 3)
                if new_noidung_clean and new_noidung_clean not in old_noidung:
                    merged[id_key]['noi_dung'] = old_noidung + '\n' + new_noidung_clean
            else:
                # Đoạn đầu: loại 2 dòng đầu
                merged[id_key] = {
                    'id_dieu': doc.get('id_dieu'),
                    'ten': doc.get('ten'),
                    'ngay': doc.get('ngay'),
                    'noi_dung': remove_head_lines(new_noidung, 2)
                }
        else:
            id_key = doc.metadata.get('id_dieu', '')
            if not id_key:
                continue
            new_noidung = doc.page_content or ''
            if id_key in merged:
                old_noidung = merged[id_key]['noi_dung']
                # Đoạn nối tiếp: loại 3 dòng đầu
                new_noidung_clean = remove_head_lines(new_noidung, 3)
                if new_noidung_clean and new_noidung_clean not in old_noidung:
                    merged[id_key]['noi_dung'] = old_noidung + '\n' + new_noidung_clean
            else:
                # Đoạn đầu: loại 2 dòng đầu
                merged[id_key] = {
                    'id_dieu': doc.metadata.get('id_dieu', ''),
                    'ten': doc.metadata.get('ten', f'Văn bản {i+1}'),
                    'ngay': doc.metadata.get('ngay', 'Không rõ ngày'),
                    'noi_dung': remove_head_lines(new_noidung, 2)
                }
    return list(merged.values())






