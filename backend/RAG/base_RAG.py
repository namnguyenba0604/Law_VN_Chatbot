from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from models import *
from directory import *
import torch
from langchain_openai import ChatOpenAI

class BaseRAGService:
    def __init__(self):
        self.current_device = "cpu"
        if torch.cuda.is_available():
            self.current_device = "cuda"
        self.embeddings = HuggingFaceEmbeddings(model_name=ST_MODEL_PATH, model_kwargs={"device": self.current_device})
        self.vectordb = Chroma(
            embedding_function=self.embeddings,
            persist_directory='D:/PROJECT/backend/RAG/chroma_db_demuc2'
        )
        print(f"Số lượng văn bản trong DB: {self.vectordb._collection.count()}")
        self.llm = ChatOpenAI(
            model="gpt-4.1-nano-2025-04-14",
            temperature=0,
            api_key=OPENAI_API_KEY
        )
        print("BaseRAG đã sẵn sàng!")

    def ask_question(self, question):
        print(f"\nCâu hỏi: {question}")
        # Truy xuất các văn bản liên quan
        documents = self.vectordb.similarity_search(question, k=3)
        if not documents:
            return "Không tìm thấy văn bản pháp luật liên quan đến câu hỏi."
        print(f"Đã truy xuất {len(documents)} văn bản.")

        # Tổng hợp nội dung văn bản
        docs_content = "\n\n".join([
            f"{doc.page_content}"
            for i, doc in enumerate(documents)
        ])

        # Tạo prompt cho LLM
        prompt = (
            "Bạn là một trợ lý AI chuyên về pháp luật Việt Nam.\n"
                        "Hãy trả lời câu hỏi mới nhất của người dùng dựa trên các văn bản pháp luật được truy xuất bên dưới. "
                        f"Câu hỏi hiện tại: {question}\n\n"
                        f"Các văn bản pháp luật để tham khảo:\n{docs_content}\n\n"
                        "HƯỚNG DẪN XỬ LÝ:\n"
                        "- Nếu có nhiều văn bản cùng quy định về một vấn đề nhưng ngày hiệu lực khác nhau, ưu tiên văn bản MỚI NHẤT (có ngày hiệu lực gần nhất)\n"
                        "- Nếu câu hỏi có đề cập đến mốc thời gian cụ thể, chọn văn bản có ngày hiệu lực phù hợp với mốc thời gian đó\n"
                        "- Nếu văn bản cũ bị văn bản mới thay thế/sửa đổi, chỉ dẫn thông tin từ văn bản mới\n"
                        "- Chọn ra các văn bản phù hợp nhất để trả lời, không nhất thiết phải sử dụng tất cả các văn bản\n"
                        "- Khi trả lời, đầu tiên hãy nói Căn cứ theo văn bản nào, sau đó trích dẫn nội dung của văn bản đó mà liên quan đến câu hỏi, sau đó trả lời câu hỏi từ những thông tin đã nêu\n\n"
                        "Hãy trả lời bằng tiếng Việt, rõ ràng, mạch lạc, có cấu trúc."
        )
        response = self.llm.invoke(prompt)
        return response.content.strip()
