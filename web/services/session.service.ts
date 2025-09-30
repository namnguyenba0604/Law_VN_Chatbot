import { v4 as uuidv4 } from 'uuid';

class SessionService {
    private static instance: SessionService;
    private currentSessionId: string;

    private constructor() {
        // Lấy session_id từ localStorage hoặc tạo mới
        this.currentSessionId = localStorage.getItem('chat_session_id') || uuidv4();
        localStorage.setItem('chat_session_id', this.currentSessionId);
    }

    public static getInstance(): SessionService {
        if (!SessionService.instance) {
            SessionService.instance = new SessionService();
        }
        return SessionService.instance;
    }

    public getSessionId(): string {
        return this.currentSessionId;
    }

    public resetSession(): void {
        this.currentSessionId = uuidv4();
        localStorage.setItem('chat_session_id', this.currentSessionId);
    }
}

export default SessionService; 