from langchain_community.document_loaders.csv_loader import CSVLoader
from langchain_community.document_loaders import DirectoryLoader
from langchain.text_splitter import CharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma

DOCS_PATH = "../vector_embedding/data"
DB_PERSIST_PATH = "./chroma_db_demuc"
ST_MODEL_PATH="keepitreal/vietnamese-sbert"


loader = DirectoryLoader(DOCS_PATH, glob="./*.csv", loader_cls=CSVLoader)
results = loader.load()
text_splitter = CharacterTextSplitter(chunk_size=1500, chunk_overlap=0)
texts = text_splitter.split_documents(results)


embeddings = HuggingFaceEmbeddings(model_name=ST_MODEL_PATH, model_kwargs={"device": "cpu"})
vectordb = Chroma.from_documents(documents=texts,
                                 embedding=embeddings,
                                 persist_directory=DB_PERSIST_PATH)
vectordb.persist()