import pandas as pd
from sqlalchemy import create_engine
from bs4 import BeautifulSoup
import logging
import re

# Thiết lập logging
logging.basicConfig(
    filename='phan_tich_noi_dung.log',
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

# Kết nối MySQL
engine = create_engine("mysql+mysqlconnector://root:123456789@127.0.0.1:3306/law", pool_recycle=3600)

# Lấy danh sách ID văn bản đã phân tích
try:
    processed_ids = pd.read_sql('SELECT DISTINCT id FROM pddieu_2', con=engine)['id'].tolist()
    # logging.info(f"Đã tải {len(processed_ids)} ID văn bản đã xử lý trước đó.")
except Exception as e:
    logging.error(f"Lỗi khi lấy danh sách id đã xử lý: {e}")
    processed_ids = []

# Đọc dữ liệu chưa xử lý từ vbpl
try:
    df = pd.read_sql('SELECT * FROM vbpl1;', con=engine)
except Exception as e:
    logging.error(f"Lỗi khi đọc dữ liệu từ vbqppl: {e}")
    df = pd.DataFrame()

id = 0
chi_muc = []

for j in range(len(df)):
    id_vb = df.iloc[j]['id']
    if id_vb in processed_ids:
        logging.info(f"Bỏ qua văn bản ID {id_vb} vì đã xử lý.")
        continue

    contents = df.iloc[j]['noidung']
    try:
        soup = BeautifulSoup(contents, 'html.parser').find('div', id='toanvancontent')
        # print(soup)
        texts = [p.get_text().replace('\n', '').lstrip() for p in soup.find_all(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'])]
        
    except Exception as e:
        logging.error(f"[{id_vb}] Lỗi khi phân tích HTML: {e}")
        continue

    i = 0
    text = ''
    control = 0

    def change(text, old, new):
        if old == 2:
            row = {
                'id': df.iloc[j]['id'],
                'ngay': df.iloc[j]['ngay'],
                'loai': df.iloc[j]['loai'],
                'so_ky_hieu': df.iloc[j]['so_ky_hieu'],
                'demuc_id': df.iloc[j]['demuc_id'] if pd.notna(df.iloc[j]['demuc_id']) else 0,
                'chude_id': df.iloc[j]['chude_id'] if pd.notna(df.iloc[j]['chude_id']) else 0,
                'noi_dung': text
            }
            chi_muc.append(row)

    while i < len(texts):
        # if re.match(r'^.{0,3}[Đđ]iều\s?\d+', texts[i]) or re.match(r'^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX)\b', texts[i]):
        if re.match(r'^.{0,2}[Đđ]iều\s?\d+', texts[i]):
            if text != '':
                change(text, control, 2)
                text = ''
            id += 1
            control = 2
        text += texts[i] + '\n'
        i += 1

    change(text, control, 2)

    # Ghi xuống CSDL sau mỗi văn bản
    try:
        df_to_write = pd.DataFrame(chi_muc, columns=['id', 'ngay', 'loai', 'so_ky_hieu', 'demuc_id', 'chude_id', 'noi_dung'])
        df_to_write.to_sql('pddieu_2', con=engine, if_exists='append', index=False)
        logging.info(f"Đã lưu thành công ID văn bản {id_vb} với {len(df_to_write)} mục.")
    except Exception as e:
        logging.error(f"[{id_vb}] Lỗi khi lưu dữ liệu vào CSDL: {e}")

    chi_muc.clear()
