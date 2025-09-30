from flask import Flask, request, jsonify
from flask_cors import CORS
from playhouse.shortcuts import model_to_dict
from models import *
from directory import *
from cache import *
import jwt
import json
from agentic_RAG_v2 import ask_question

app = Flask(__name__)
CORS(app)
app.config['CORS_HEADERS'] = 'Content-Type'

@app.route('/qna/api/v1', methods=['GET'])
def init():
    if request.method == 'GET':
        result = {
            "status": "success"
        }, 200
        return result

@app.route('/qna/api/v1/question', methods=['GET'])
def get_question():
    try:
        token = request.headers.get('Authorization')    
        if not token:
            return {"status": "error", "message": "No authorization token"}, 401
        if token.startswith('Bearer '):
            token = token[7:]
        decoded = jwt.decode(token, ACCESS_TOKEN_KEY, algorithms=['HS256'])
        email = decoded['email']
        session_id = request.args.get('session_id')
        if session_id:
            query = QuestionModel.select().where(
                (QuestionModel.email == email) & (QuestionModel.session_id == session_id)
            ).dicts()
        else:
            query = QuestionModel.select().where(
                QuestionModel.email == email
            ).dicts()
        res = []
        questions = list(query)
        for row in questions:
            answer = []
            query1 = Reference.select().where(row['id'] == Reference.question_id).dicts()
            references = list(query1)
            for r in references: 
                answer.append({
                    "mapc": r['mapc'], 
                    "noidung": r['noidung'], 
                    "ten": r['ten']
                })
            res.append({
                "id": row['id'],
                "email": row['email'],
                "question": row['question'],
                "updatedAt": row['updatedAt'].strftime("%m/%d/%Y"),
                "response": row['response'],
                "answer": answer,
                "session_id": row.get('session_id')
            })
        return res, 201
    except Exception as e:
        return {"status": "error", "message": str(e)}, 500

@app.route('/qna/api/v1/question', methods=['POST'])
def add_question():
    token = request.headers.get('Authorization')
    if token.startswith('Bearer '):
        token = token[7:]
    data = request.get_json()
    decoded = jwt.decode(token, ACCESS_TOKEN_KEY, algorithms=['HS256'])
    email = decoded['email']
    try:
        question = data["question"]
        session_id = data.get("session_id")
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
    history = []
    if session_id:
        history_query = (QuestionModel
            .select()
            .where((QuestionModel.session_id == session_id) & (QuestionModel.email == email))
            .order_by(QuestionModel.createdAt))
        for q in history_query:
            history.append({
                "question": q.question,
                "response": q.response
            })
    result = ask_question(question, history=history)
    content = result["answer"]
    references = result.get("references", [])
    query = QuestionModel.create(**{
        "email": email,
        "question": question,
        "response": content,
        "session_id": session_id
    })
    for ref in references:
        Reference.create(question_id=query.id, mapc=ref.get("mapc", ""), noidung=ref.get("noidung", ""), ten=ref.get("ten", ""), ngay=ref.get("ngay", ""))
    res = {
        "status": "success",
        "question": question,
        "response": content,
        "citation": references,
        "session_id": session_id
    }
    redisClient.set(question, json.dumps(res))
    return res, 200

@app.route('/qna/api/v1/question-with-context', methods=['POST'])
def add_question_with_context():
    try: 
        token = request.headers.get('Authorization')
        if token.startswith('Bearer '):
            token = token[7:]
        data = request.get_json()
        decoded = jwt.decode(token, ACCESS_TOKEN_KEY, algorithms=['HS256'])
        email = decoded['email']
    except: 
         return {
            "status": "error",
            "response": "Need authencation",
        }, 400
    try:
        question = data["question"]
        context = data["context"]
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
    if (redisClient.get(question)):
        return json.loads(redisClient.get(question).decode('utf-8')), 200
    result = ask_question(question)
    content = result["answer"]
    references = result.get("references", [])
    query = QuestionModel.create(**{"email": email, "question": question ,"response": content})
    for ref in references:
        Reference.create(question_id=query.id, mapc=ref.get("mapc", ""), noidung=ref.get("noidung", ""), ten=ref.get("ten", ""), ngay=ref.get("ngay", ""))
    res = {
        "status": "success",
        "question": question,
        "response": content,
        "citation": references,
    }
    redisClient.set(question, json.dumps(res))
    return res, 200

@app.route('/qna/api/v1/question/<int:question_id>', methods=['PUT'])
def update_question(question_id):
    data = request.get_json()
    QuestionModel.update(**data).where(QuestionModel.id == question_id).execute()
    return '', 204

@app.route('/qna/api/v1/question/<int:question_id>', methods=['DELETE'])
def delete_question(question_id):
    QuestionModel.delete().where(QuestionModel.id == question_id).execute()
    return '', 204

@app.route('/qna/api/v1/sessions', methods=['GET'])
def get_sessions():
    token = request.headers.get('Authorization')
    if token.startswith('Bearer '):
        token = token[7:]
    decoded = jwt.decode(token, ACCESS_TOKEN_KEY, algorithms=['HS256'])
    email = decoded['email']
    
    # Lấy câu hỏi mới nhất của mỗi session để sắp xếp theo thời gian
    from peewee import fn
    subquery = (QuestionModel
                .select(QuestionModel.session_id, fn.MAX(QuestionModel.createdAt).alias('latest_time'))
                .where(QuestionModel.email == email)
                .group_by(QuestionModel.session_id))
    
    # Lấy thông tin session với câu hỏi đầu tiên làm title
    sessions_data = {}
    latest_times = {}
    
    # Lấy thời gian mới nhất của mỗi session
    for item in subquery:
        if item.session_id:
            latest_times[item.session_id] = item.latest_time
    
    # Lấy câu hỏi đầu tiên của mỗi session làm title
    questions = (QuestionModel
                 .select(QuestionModel.session_id, QuestionModel.question, QuestionModel.createdAt)
                 .where(QuestionModel.email == email)
                 .order_by(QuestionModel.session_id, QuestionModel.createdAt))
    
    for q in questions:
        if q.session_id and q.session_id not in sessions_data:
            sessions_data[q.session_id] = {
                "session_id": q.session_id,
                "title": q.question,
                "latest_time": latest_times.get(q.session_id, q.createdAt)
            }
    
    # Sắp xếp theo thời gian mới nhất lên đầu
    session_list = sorted(sessions_data.values(), key=lambda x: x['latest_time'], reverse=True)
    
    # Chỉ trả về session_id và title (không cần latest_time trong response)
    result = [{"session_id": s["session_id"], "title": s["title"]} for s in session_list]
    return {"sessions": result}, 200

if __name__ == "__main__":
    print('Agentic RAG Flask server is running.')
    app.run(host='0.0.0.0', port=5001, debug=True) 