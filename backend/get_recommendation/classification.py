from importer import *
from sqlalchemy import create_engine
import pandas as pd
import torch

# print(torch.cuda.is_available())
current_device = 'cpu'
# if torch.cuda.is_available():
#     current_device = 'cuda'
embeddings = HuggingFaceEmbeddings(model_name=ST_MODEL_PATH, model_kwargs={"device": current_device})

topic_vectordb = Chroma(embedding_function=embeddings, persist_directory=r"D:/PROJECT/backend/RAG/chroma_db_demuc")
engine = create_engine("mysql+mysqlconnector://root:123456789@127.0.0.1:3306/law",
                       pool_recycle=3600)
df = pd.read_sql('SELECT * FROM vb_chimuc1_bak WHERE ten_de_muc IS NULL', engine)
#df = pd.read_sql_table('pddieu', engine)
row_data = []
for i, row in df.iterrows(): 
    try:
        print(f"Đang xử lý dòng {i}...")
        demuc_dieu_lienquan = topic_vectordb.similarity_search(row['noi_dung'], k=24)
        solanxuathien_demuc = {}

        for dieu_lienquan in demuc_dieu_lienquan:
            if dieu_lienquan.metadata["demuc_id"] in solanxuathien_demuc:
                solanxuathien_demuc[dieu_lienquan.metadata["demuc_id"]] += 1
            else:
                solanxuathien_demuc[dieu_lienquan.metadata["demuc_id"]] = 1

        demuc_xuathiennhieunhat = max(solanxuathien_demuc, key=solanxuathien_demuc.get)
        row['demuc_id'] = demuc_xuathiennhieunhat
        print(f"Dòng {i}: demuc_id được gán là {demuc_xuathiennhieunhat}")

        # Write the DataFrame back to the table
        row_data.append(row)
        
    except Exception as e:
        print(f"Lỗi ở dòng {i}: {e}")
        continue
    
df_write = pd.DataFrame(row_data)
df_write.to_csv('vbpl_chuapd_v1.csv', index=False, encoding='utf-8-sig')
# df_write.to_sql('vbpl_chuapd_v1', engine, if_exists="replace", index=False) 