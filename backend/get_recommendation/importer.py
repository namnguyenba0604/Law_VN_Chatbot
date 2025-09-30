from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma


import torch

from dotenv import load_dotenv, find_dotenv
import os

load_dotenv()
MYSQL_HOST = os.getenv("MYSQL_HOST")
MYSQL_PORT = os.getenv("MYSQL_PORT")
MYSQL_USER = os.getenv("MYSQL_USER")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE")
load_dotenv(find_dotenv())
TEXT_DB_PATH= os.getenv("TEXT_DB_PATH") #Chroma DB Persist Directory for TEXT
ST_MODEL_PATH= os.getenv("ST_MODEL_PATH") #Sentence Transformers Model Path
QA_MODEL_PATH= os.getenv("QA_MODEL_PATH") #Question Answering Transformers Model Path
TOPIC_DB_PATH= os.getenv("TOPIC_DB_PATH") #Chroma DB Persist Directory for TEXT