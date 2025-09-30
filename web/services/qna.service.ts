import { QuestionModel } from '@/models/ChatAnswerModel';
import createHttpClient from '@/utils/createHttpClient';
import createTestHttpClient from '@/utils/createTestHttpClient';
import { AxiosInstance } from 'axios';
import axios from 'axios';

export interface QnARequestDto {
    question: string;
}

export interface QnAResponseDto {
    citation: CitationModel[];
    question: string;
    response: string;
    status: string;
}

export interface CitationModel {
    mapc: string;
    noidung: string;
    ten: string;
}

export interface SessionInfo {
    session_id: string;
    title: string;
}

class QnAService {
    private client: AxiosInstance;

    constructor() {
        this.client = createHttpClient('qna/api/v1','http://localhost:5001');
    }

    async answer(body: any) {
        return (await this.client.post('/question', body)) as any;
    }
    async getQuestions() {
        return (await this.client.get('/question')) as QuestionModel[];
    }
    async getSessions() {
        return (await this.client.get('/sessions')) as { sessions: SessionInfo[] };
    }
    async getQuestionsBySession(sessionId: string) {
        return (await this.client.get('/question', { params: { session_id: sessionId } })) as QuestionModel[];
    }
}

export default new QnAService() as QnAService;
