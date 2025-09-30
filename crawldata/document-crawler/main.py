import pandas as pd
from sqlalchemy import create_engine
import re
from bs4 import BeautifulSoup
import requests
import logging
import time

# Cấu hình logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - [%(lineno)d] %(message)s',
    handlers=[
        logging.FileHandler("log_crawl.txt", encoding='utf-8'),
        logging.StreamHandler()
    ]
)

# Kết nối CSDL
engine = create_engine("mysql+mysqlconnector://root:123456789@127.0.0.1:3306/law", pool_recycle=3600)

# Lấy danh sách link VBPL
df = pd.read_csv('D:/PROJECT/crawldata/vbqppl_links2.csv')  # Đọc từ file CSV, giả sử file có cột 'vbqppl_link'

# Lấy danh sách ID đã crawl
try:
    df_existing = pd.read_sql('SELECT id FROM vbpl1', con=engine)
    crawled_ids = set(df_existing['id'].astype(str))
except Exception as e:
    logging.warning(f"Không thể đọc bảng vbpl1: {e}")
    crawled_ids = set()

def get_infor(url):
    if url is None:
        return None
    match = re.search(r'ItemID=(\d+)', url)
    if match:
        return match.group(1)
    return None

def crawl_thuoc_tinh(id):
    url_info = f'https://vbpl.vn/tw/Pages/vbpq-thuoctinh.aspx?dvid=13&ItemID={id}'
    try:
        response = requests.get(url_info, timeout=10)
        soup = BeautifulSoup(response.content, 'html.parser')

        # Tên văn bản
        ten_tag = soup.select_one('div.vbProperties table tr td.title')
        ten = ten_tag.get_text(strip=True) if ten_tag else ''

        # Trạng thái hiệu lực
        trang_thai = ''
        for li in soup.select('div.vbInfo ul li'):
            if 'Hiệu lực' in li.text:
                trang_thai = li.get_text(strip=True).replace('Hiệu lực:', '').strip()
                break

        # Duyệt <td> để lấy các thông tin
        td_list = soup.select('div.vbProperties table td')
        ngay = ''
        so_ky_hieu = ''
        loai = ''
        ngay_ban_hanh = ''

        for i in range(len(td_list) - 1):
            label = td_list[i].get_text(strip=True)
            value = td_list[i + 1].get_text(strip=True)

            if label == 'Ngày có hiệu lực':
                ngay = value
            elif label == 'Số ký hiệu':
                so_ky_hieu = value
            elif label == 'Loại văn bản':
                loai = value
            elif label == 'Ngày ban hành':
                ngay_ban_hanh = value

        return ten, trang_thai, ngay, loai, so_ky_hieu, ngay_ban_hanh

    except Exception as e:
        logging.warning(f"Lỗi khi crawl thông tin thuộc tính ID {id}: {e}")
        return '', '', '', '', '', ''

def save_data(df_data):
    try:
        df_data.to_sql('vbpl1', con=engine, if_exists='append', index=False)
        logging.info(f"Đã lưu {len(df_data)} bản ghi vào bảng vbpl1.")
    except Exception as e:
        logging.error(f"Lỗi khi lưu dữ liệu vào CSDL: {e}")

# Lọc danh sách ID hợp lệ
list_vb = [get_infor(link) for link in df['vbqppl_link']]
list_vb = [id for id in list_vb if id and id not in crawled_ids]
list_vb = list(set(list_vb))  # loại trùng

logging.info(f"Tổng số ID hợp lệ chưa crawl: {len(list_vb)}")

list_rows = []

for i, id in enumerate(list_vb):
    logging.info(f"[{i}] Bắt đầu crawl ID: {id}")
    url_content = f'https://vbpl.vn/TW/Pages/vbpq-toanvan.aspx?ItemID={id}'
    try:
        response = requests.get(url_content, timeout=10)
        soup = BeautifulSoup(response.content, 'html.parser')

        # Lấy nội dung toàn văn
        div_text = soup.find('div', class_='fulltext')
        if not div_text:
            logging.warning(f"[{i}] Không tìm thấy nội dung fulltext cho ID: {id}")
            continue
        noidung = div_text.find_all('div')[1]
        text = str(noidung)

        # Lấy thông tin thuộc tính
        ten, trang_thai, ngay, loai, so_ky_hieu, ngay_ban_hanh = crawl_thuoc_tinh(id)

        if not ten:
            logging.warning(f"[{i}] Thiếu tên văn bản cho ID {id}")
        if not trang_thai:
            logging.warning(f"[{i}] Thiếu trạng thái hiệu lực cho ID {id}")
        if not ngay:
            logging.warning(f"[{i}] Thiếu ngày hiệu lực cho ID {id}")
        if not loai:
            logging.warning(f"[{i}] Thiếu loại văn bản cho ID {id}")
        if not so_ky_hieu:
            logging.warning(f"[{i}] Thiếu số ký hiệu cho ID {id}")
        if not ngay_ban_hanh:
            logging.warning(f"[{i}] Thiếu ngày ban hành cho ID {id}")

        list_rows.append({
            'id': id,
            'noidung': text,
            'ten': ten,
            'trang_thai': trang_thai,
            'ngay': ngay,
            'loai': loai,
            'so_ky_hieu': so_ky_hieu,
            'ngay_ban_hanh': ngay_ban_hanh
        })

        logging.info(f"[{i}] Crawl thành công ID: {id}")

    except requests.exceptions.RequestException as e:
        logging.error(f"[{i}] Lỗi khi crawl ID {id}: {e}")
        continue
    except Exception as e:
        logging.error(f"[{i}] Lỗi không xác định khi crawl ID {id}: {e}")
        continue

    if (i + 1) % 10 == 0:
        df_batch = pd.DataFrame(list_rows)
        save_data(df_batch)
        list_rows.clear()
        time.sleep(2)

# Lưu phần còn lại
if list_rows:
    df_batch = pd.DataFrame(list_rows)
    save_data(df_batch)
