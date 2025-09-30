from flask import *
from flask_cors import CORS, cross_origin
from importer import *
from directory import *
import requests
import os
import logging
import json
from models import QuestionModel, Reference

app = Flask(__name__)
CORS(app)
app.config['CORS_HEADERS'] = 'Content-Type'

def get_conversation_history(session_id):
    """Lấy lịch sử hội thoại từ MySQL"""
    try:
        # Lấy 10 câu hỏi gần nhất của session
        questions = QuestionModel.select().where(
            QuestionModel.email == session_id
        ).order_by(QuestionModel.createdAt.desc()).limit(10)
        
        # Chuyển đổi thành định dạng messages cho API
        history = []
        for q in reversed(questions):  # Đảo ngược để có thứ tự từ cũ đến mới
            history.append({
                "role": "user",
                "content": q.question
            })
            history.append({
                "role": "assistant",
                "content": q.response
            })
        return history
    except Exception as e:
        logging.error(f"Error getting conversation history: {str(e)}")
        return []

def save_conversation(session_id, question, response, citations):
    """Lưu câu hỏi và câu trả lời vào MySQL"""
    try:
        # Lưu câu hỏi và câu trả lời
        question_model = QuestionModel.create(
            email=session_id,
            question=question,
            response=response
        )
        
        # Lưu các tham chiếu
        for citation in citations:
            Reference.create(
                question_id=question_model,
                mapc=citation.get("mapc", ""),
                noidung=citation.get("noidung", ""),
                ten=citation.get("ten", "")
            )
    except Exception as e:
        logging.error(f"Error saving conversation: {str(e)}")

API_URL = "https://router.huggingface.co/sambanova/v1/chat/completions"
headers = {
	"Authorization": f"Bearer {os.getenv('HF_API_TOKEN')}",
	"Content-Type": "application/json"
}


current_device = "cpu"
if torch.cuda.is_available():
    current_device="cuda"


embeddings = HuggingFaceEmbeddings(model_name=ST_MODEL_PATH, model_kwargs={"device": current_device})
topic_vectordb = Chroma(embedding_function=embeddings,
                  persist_directory=TOPIC_DB_PATH)
# pipeline = pipeline(task="question-answering", model=QA_MODEL_PATH, local_files_only=True)


@app.route('/', methods=['GET'])
def init():
    if request.method == 'GET':
      
        result = {
            "status": "success"
        }, 200
        
        return result
@app.route('/get-response', methods=['POST'])
def get_response():
    if request.method == 'POST':
        req = request.get_json()

        if req:
            try:
                question = req["question"]
                session_id = req.get("session_id", "default")  # Lấy session_id từ request
            except:
                return {
                    "status": "error",
                    "response": "No question in payload",
                }, 400
            
            if not question:
                return {
                    "status": "error",
                    "response": "Question can not be empty",
                }, 400

            output = topic_vectordb.similarity_search(question, k=2)
              
            context = ""
            citation = []
            for doc in output:
                logging.error(f"Metadata: {doc.metadata}")
                result_string = doc.page_content
                index = result_string.find("noidung: ")
                if index != -1:
                    result_string = result_string[index + len("noidung: "):].strip()
                result_string = result_string.replace("\n", " ")
                result_string = re.sub(r"\s+", r" ", result_string)
                context += f"{result_string} "

                citation.append({
                    "mapc": doc.metadata.get("mapc"),
                    "_link": doc.metadata.get("vbqppl_link"),
                    "chude_id": doc.metadata.get("chude_id"),
                    "demuc_id": doc.metadata.get("demuc_id"),
                    "ten": doc.metadata.get("ten"),
                    "noidung": result_string
                })
            
            context = context.strip()
            if not context:
                return {
                    "status": "error",
                    "response": "Error while retrieving context from DB",
                }, 500

            # Lấy lịch sử hội thoại
            conversation_history = get_conversation_history(session_id)
            
            # Tạo prompt với context
            system_prompt = f"Sử dụng thông tin được cung cấp sau đây và những thông tin bạn biết để trả lời cho câu hỏi, Thông tin cung cấp {context}."
            
            # Thêm system prompt vào đầu lịch sử nếu chưa có
            if not conversation_history or conversation_history[0]["role"] != "system":
                conversation_history.insert(0, {
                    "role": "system",
                    "content": system_prompt
                })
            
            # Thêm câu hỏi mới vào lịch sử
            conversation_history.append({
                "role": "user",
                "content": question
            })

            payload = {
                "messages": conversation_history,
                "model": "Meta-Llama-3.2-3B-Instruct"
            }
            
            try:
                output = requests.post(API_URL, headers=headers, json=payload)
                logging.error(f"API Response: {output.text}")
                
                if output.status_code != 200:
                    return {
                        "status": "error",
                        "response": f"API Error: {output.status_code}",
                    }, 500
                    
                response = output.json()
                
                # Lấy nội dung câu trả lời từ response
                if "choices" in response and len(response["choices"]) > 0:
                    assistant_response = response["choices"][0]["message"]["content"]
                    
                    # Thêm câu trả lời vào lịch sử
                    conversation_history.append({
                        "role": "assistant",
                        "content": assistant_response
                    })
                    
                    # Lưu lịch sử hội thoại
                    save_conversation(session_id, question, assistant_response, citation)
                    
                    response = assistant_response
                else:
                    return {
                        "status": "error",
                        "response": "Invalid response format from API",
                    }, 500

            except Exception as e:
                logging.error(f"Error: {str(e)}")
                return {
                    "status": "error",
                    "response": f"Error: {str(e)}",
                }, 500

            return {
                    "status": "success",
                    "question": question,
                    "citation": citation,
                    "response": response.strip(),
                }, 200
        else:
            return {
                    "status": "error",
                    "response": "Error while retrieving data from payload",
                }, 400
@app.route('/get-response-with-context', methods=['POST'])
def get_response_with_context():
    if request.method == 'POST':
        req = request.get_json()
        if req:
            try:
                question = req["question"]
                context = req["context"]
            except:
                return {
                    "status": "error",
                    "response": "Question or Context not found in the payload",
                }, 400
            if not question:
                return {
                    "status": "error",
                    "response": "Question can not be empty",
                }, 400
            if not context:
                return {
                    "status": "error",
                    "response": "Context can not be empty",
                }, 400
            output = topic_vectordb.similarity_search(question, k=2)

            
            citation = []
            for doc in output:
                result_string = doc.page_content
                index = result_string.find("noidung: ")
                if index != -1:
                    result_string = result_string[index + len("noidung: "):].strip()
                result_string = result_string.replace("\n", " ")
                result_string = re.sub(r"\s+", r" ", result_string)
                

                citation.append({
                    "mapc": doc.metadata["mapc"],
                    "_link": doc.metadata["vbqppl_link"],
                    "chude_id": doc.metadata["chude_id"],
                    "demuc_id": doc.metadata["demuc_id"],
                    "ten": doc.metadata["ten"],
                    "noidung": result_string
                })


            inputs = f"Sử dụng thông tin được cung cấp sau đây và những thông tin bạn biết để trả lời cho câu hỏi, Thông tin cung cấp {context}. Hãy trả lời câu hỏi: {question}"
            payload = {
                "messages": [
                    {
                        "role": "user",
                        "content": inputs
                    }
                ],
                "model": "Meta-Llama-3.2-3B-Instruct"
            }
            output = requests.post(API_URL, headers=headers, json=payload)
            response =  output.json()
           
            # response =  response["response"]


            # response = pipeline(question=question, context=context)["answer"].strip()

            return {
                    "status": "success",
                    "question": question,
                    "citation": citation,
                    "response": response,
                }, 200
        else:
            return {
                    "status": "error",
                    "response": "Error while retrieving data from payload",
                }, 400
@app.route('/debug-db', methods=['GET'])
def debug_db():
    try:
        # Kiểm tra số lượng documents
        collection = topic_vectordb.get()
        return {
            "status": "success",
            "total_documents": len(collection['documents']),
            "sample_document": collection['documents'][0] if collection['documents'] else None
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e)
        }
if __name__ == '__main__':
    app.run(host='0.0.0.0', port='3000')
            