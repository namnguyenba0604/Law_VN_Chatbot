from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from langchain.tools.retriever import create_retriever_tool
from models import *
from directory import *
import torch
from langchain_openai import ChatOpenAI
import json
import re
current_device = "cpu"
if torch.cuda.is_available():
    current_device = "cuda"
    
embeddings = HuggingFaceEmbeddings(model_name=ST_MODEL_PATH, model_kwargs={"device": current_device})
vectordb = Chroma(embedding_function=embeddings,
                  persist_directory='D:/PROJECT/backend/RAG/chroma_db_demuc4')
# Giả sử bạn đã có hybrid_retriever instance
# docs = vectordb.similarity_search("vượt đèn đỏ 2025")
# print(docs)
# docs = vectordb.similarity_search("xử phạt vượt đèn đỏ 2025", k=50)
# for doc in docs:
#     print(doc.id)


