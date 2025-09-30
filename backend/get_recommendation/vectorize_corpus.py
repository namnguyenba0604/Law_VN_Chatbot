from langchain_community.document_loaders.csv_loader import CSVLoader
from langchain_community.document_loaders import DirectoryLoader
from langchain.text_splitter import CharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
import csv
import sys
import os
import json
import time
from datetime import datetime

# Tăng giới hạn kích thước field của CSV
csv.field_size_limit(2147483647)  # Giá trị tối đa cho C long

# Đường dẫn tuyệt đối
current_dir = os.path.dirname(os.path.abspath(__file__))
DOCS_PATH = os.path.join(current_dir, "data")  # Thư mục chứa CSV
DB_PERSIST_PATH = os.path.join(current_dir, "chroma_db_vbqppl")  # Thư mục lưu Chroma database
ST_MODEL_PATH = "keepitreal/vietnamese-sbert"  # Model mặc định cho tiếng Việt
CHECKPOINT_PATH = "./checkpoint.json"  # File checkpoint

def save_checkpoint(processed_count, total_count, last_processed_index):
    checkpoint_data = {
        "processed_count": processed_count,
        "total_count": total_count,
        "last_processed_index": last_processed_index,
        "timestamp": datetime.now().isoformat()
    }
    with open(CHECKPOINT_PATH, 'w', encoding='utf-8') as f:
        json.dump(checkpoint_data, f)

def load_checkpoint():
    if os.path.exists(CHECKPOINT_PATH):
        with open(CHECKPOINT_PATH, 'r', encoding='utf-8') as f:
            return json.load(f)
    return None

try:
    print(f"Loading CSV files from: {DOCS_PATH}")
    loader = DirectoryLoader(DOCS_PATH, glob="./*_cleaned.csv", loader_cls=CSVLoader)
    results = loader.load()
    print(f"Loaded {len(results)} documents")

    print("Splitting documents...")
    text_splitter = CharacterTextSplitter(chunk_size=1500, chunk_overlap=0)
    texts = text_splitter.split_documents(results)
    total_texts = len(texts)
    print(f"Split into {total_texts} chunks")

    checkpoint = load_checkpoint()
    start_index = 0
    processed_count = 0

    if checkpoint:
        print(f"Found checkpoint from {checkpoint['timestamp']}")
        print(f"Resuming from {checkpoint['processed_count']}/{checkpoint['total_count']} documents")
        start_index = checkpoint['last_processed_index'] + 1
        processed_count = checkpoint['processed_count']

    print("Creating embeddings...")
    embeddings = HuggingFaceEmbeddings(model_name=ST_MODEL_PATH, model_kwargs={"device": "cuda"})

    print("Initializing Chroma database...")
    vectordb = Chroma(
        collection_name="vbpl_collection",
        embedding_function=embeddings,
        persist_directory=DB_PERSIST_PATH
    )

    batch_size = 1000
    for i in range(start_index, total_texts, batch_size):
        batch = texts[i:i + batch_size]
        print(f"Processing batch {i // batch_size + 1}/{(total_texts + batch_size - 1) // batch_size}")
        
        vectordb.add_documents(batch)

        processed_count += len(batch)
        save_checkpoint(processed_count, total_texts, i + len(batch) - 1)
        print(f"Progress: {processed_count}/{total_texts} documents processed")

    print("All documents processed successfully!")
    if os.path.exists(CHECKPOINT_PATH):
        os.remove(CHECKPOINT_PATH)

except Exception as e:
    print(f"Error occurred: {str(e)}")
    raise
