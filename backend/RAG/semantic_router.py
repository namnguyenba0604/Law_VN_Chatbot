import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import os
import pandas as pd

LEGAL_SAMPLE_FILE = './semantic_router/legal_samples.txt'
CHITCHAT_SAMPLE_FILE = './semantic_router/chitchat_samples.txt'
LEGAL_EMBED_FILE = './semantic_router/legal_embeds.npy'
CHITCHAT_EMBED_FILE = './semantic_router/chitchat_embeds.npy'
EMBED_MODEL = 'namnguyenba2003/Vietnamese_Law_Embedding_finetuned_v2'

class SemanticRouter:
    def __init__(self,
                 legal_sample_file=LEGAL_SAMPLE_FILE,
                 chitchat_sample_file=CHITCHAT_SAMPLE_FILE,
                 legal_embed_file=LEGAL_EMBED_FILE,
                 chitchat_embed_file=CHITCHAT_EMBED_FILE,
                 embed_model=EMBED_MODEL):
        self.model = SentenceTransformer(embed_model)
        self.legal_samples = self._load_samples(legal_sample_file)
        self.chitchat_samples = self._load_samples(chitchat_sample_file)
        self.legal_embeds = self._load_or_create_embeds(self.legal_samples, legal_embed_file)
        self.chitchat_embeds = self._load_or_create_embeds(self.chitchat_samples, chitchat_embed_file)

    def _load_samples(self, file_path):
        if not os.path.exists(file_path):
            print(f"[!] File không tồn tại: {file_path}. Hãy tạo file này với các câu mẫu.")
            return []
        with open(file_path, 'r', encoding='utf-8') as f:
            return [line.strip() for line in f if line.strip()]

    def _load_or_create_embeds(self, samples, embed_file):
        if os.path.exists(embed_file):
            return np.load(embed_file)
        if not samples:
            return np.zeros((1, 384))  # fallback
        embeds = self.model.encode(samples, normalize_embeddings=True)
        np.save(embed_file, embeds)
        return embeds

    def semantic_router(self, query):
        query_embed = self.model.encode([query], normalize_embeddings=True)
        Slegal = float(np.max(cosine_similarity(query_embed, self.legal_embeds)))
        Schat = float(np.max(cosine_similarity(query_embed, self.chitchat_embeds)))
        return Slegal, Schat

    def route_query(self, query):
        Slegal, Schat = self.semantic_router(query)
        print(f"Slegal: {Slegal:.3f}, Schat: {Schat:.3f}")
        if Slegal >= 0.6 or Slegal >= Schat:
            return 'legal', Slegal, Schat
        elif Schat > Slegal + 0.15 and Slegal < 0.5:
            return 'chitchat', Slegal, Schat
        else:
            return 'legal', Slegal, Schat

# if __name__ == '__main__':
    # print("=== SEMANTIC ROUTER DEMO ===")
    # print("Hãy đảm bảo đã có 2 file legal_samples.txt và chitchat_samples.txt với các câu mẫu!")
    # router = SemanticRouter()
    # # Đọc tất cả câu hỏi từ file QA_train.csv
    # qa_path = './semantic_router/QA_train.csv'
    # if not os.path.exists(qa_path):
    #     print(f"[!] Không tìm thấy file {qa_path}")
    # else:
    #     df = pd.read_csv(qa_path)
    #     if 'question' not in df.columns:
    #         print("[!] File QA_train.csv không có cột 'question'")
    #     else:
    #         chitchat_count = 0
    #         chitchat_lines = []
    #         for idx, row in df.iterrows():
    #             question = str(row['question'])
    #             intent, Slegal, Schat = router.route_query(question)
    #             if intent == 'chitchat':
    #                 print(f"[CHITCHAT] idx={idx} | Slegal={Slegal:.3f} | Schat={Schat:.3f} | Q: {question}")
    #                 chitchat_lines.append(f"idx={idx} | Slegal={Slegal:.3f} | Schat={Schat:.3f} | {question}")
    #                 chitchat_count += 1
    #         # Lưu các câu chitchat ra file
    #         out_path = './semantic_router/chitchat_detected.txt'
    #         with open(out_path, 'w', encoding='utf-8') as f:
    #             for line in chitchat_lines:
    #                 f.write(line + '\n')
    #         print(f"\nTổng số câu chitchat phát hiện: {chitchat_count}")
    #         print(f"Đã lưu các câu chitchat vào: {out_path}")
    # router = SemanticRouter()
    # query = "bạn là ai luật ak, hãy giải thích cho tôi về luật đất đai năm 2025"
    # intent, Slegal, Schat = router.route_query(query)
    # print(f"Intent: {intent.upper()} | Slegal: {Slegal:.3f} | Schat: {Schat:.3f}")
    # if intent == 'legal':
    #     print("→ Định tuyến sang hệ thống pháp luật.")
    # else:
    #     print("→ Định tuyến sang LLM trả lời giao tiếp xã hội.")

    # Test lại toàn bộ câu hỏi trong file chitchat_detected.txt
    # input_path = './semantic_router/chitchat_detected.txt'
    # output_path = './semantic_router/chitchat_detected_retest.txt'
    # if not os.path.exists(input_path):
    #     print(f"[!] Không tìm thấy file {input_path}")
    # else:
    #     router = SemanticRouter()
    #     with open(input_path, 'r', encoding='utf-8') as fin:
    #         lines = fin.readlines()
    #     results = []
    #     for line in lines:
    #         parts = line.strip().split('|')
    #         if len(parts) < 4:
    #             continue
    #         question = '|'.join(parts[3:]).strip()
    #         intent, Slegal, Schat = router.route_query(question)
    #         if intent == 'chitchat':
    #             results.append(f"{line.strip()} || RETEST: intent={intent}, Slegal={Slegal:.3f}, Schat={Schat:.3f}")
    #             print("CHITCHAT: ", question)
    #     with open(output_path, 'w', encoding='utf-8') as fout:
    #         for res in results:
    #             fout.write(res + '\n')
    #     print(f"Tổng số câu chitchat phát hiện lại: {len(results)}. Kết quả lưu ở: {output_path}")

