'use client';
import { EditOutlined, MessageOutlined } from '@ant-design/icons';
import './sidenav.css';
import qnaService, { CitationModel } from '@/services/qna.service';
import { MessageBoxProps } from './MessageBox';
import { SelectedQuestion } from '@/src/app/chat/page';
import { useEffect, useState } from 'react';
import { useAutoAnimate } from '@formkit/auto-animate/react';

export interface QuestionSideNavProps {
    setCitations: React.Dispatch<React.SetStateAction<CitationModel[]>>;
    setMessageBoxes: React.Dispatch<React.SetStateAction<MessageBoxProps[]>>;
    selectedQuestion: SelectedQuestion;
    setSelectedQuestion: React.Dispatch<React.SetStateAction<SelectedQuestion>>;
    messageBoxes: MessageBoxProps[];
    startNewSession: () => void;
    sessionId: string | null;
    setSessionId: React.Dispatch<React.SetStateAction<string | null>>;
}

export default function QuestionSideNav({
    setCitations,
    setMessageBoxes,
    setSelectedQuestion,
    messageBoxes,
    startNewSession,
    sessionId,
    setSessionId,
}: QuestionSideNavProps) {
    const [sessions, setSessions] = useState<{ session_id: string, title: string }[]>([]);
    const [autoAnimateParent] = useAutoAnimate();
    const [activeSession, setActiveSession] = useState<string | null>(null);

    useEffect(() => {
        async function fetchSessions() {
            const res = await qnaService.getSessions();
            setSessions(res.sessions);
        }
        fetchSessions();
    }, [messageBoxes]);

    // Khi chọn 1 session, lấy toàn bộ câu hỏi của session đó
    async function selectSession(sessionId: string) {
        setActiveSession(sessionId);
        setSessionId(sessionId);
        const questions = await qnaService.getQuestionsBySession(sessionId);
        // Sắp xếp theo thời gian tăng dần
        questions.sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());
        // Tạo messageBoxes: mỗi câu hỏi là 1 message user, mỗi câu trả lời là 1 message bot
        const boxes: MessageBoxProps[] = questions.flatMap(q => ([
            {
                isUser: true,
                content: q.question,
                time: q.updatedAt,
            },
            {
                isUser: false,
                content: q.response,
                time: q.updatedAt,
            }
        ]));
        setMessageBoxes(boxes);
        setSelectedQuestion({
            isNew: false,
            question: questions[questions.length - 1]?.question,
            answer: questions[questions.length - 1]?.response,
        });
        // Nếu muốn set citations thì lấy từ câu hỏi cuối cùng
        const last = questions[questions.length - 1];
        setCitations(last?.answer || []);
    }

    return (
        <div
            style={{
                padding: 20,
                color: 'black',
                borderRight: '1px solid #ccc',
                overflowY: 'auto',
                width: '100%',
                height: 'calc(100vh - 107px)',
                paddingTop: 0,
            }}
        >
            <div
                className="flex justify-center sidenav-item"
                style={{
                    justifyContent: 'space-between',
                    borderBottom: '1px solid #ccc',
                    borderRadius: 0,
                    position: 'sticky',
                    top: 0,
                    backgroundColor: 'white',
                    zIndex: 1,
                }}
                onClick={() => {
                    startNewSession();
                    setActiveSession(null);
                }}
            >
                <h1 style={{ fontSize: 24, fontWeight: 500, paddingTop: 12 }}>Tạo hội thoại mới</h1>
                <EditOutlined style={{ color: '#5073f3' }} />
            </div>
            <div ref={autoAnimateParent} className="question-container mt-5">
                {sessions.length === 0 && (
                    <div style={{ color: '#aaa', textAlign: 'center', marginTop: 20 }}>Chưa có hội thoại nào</div>
                )}
                {sessions.map((session, idx) => {
                    // Viết hoa chữ cái đầu của title
                    const title = session.title
                        ? session.title.charAt(0).toUpperCase() + session.title.slice(1)
                        : `Hội thoại ${idx + 1}`;
                    return (
                        <div
                            key={session.session_id}
                            onClick={() => selectSession(session.session_id)}
                            className={`sidenav-item ${activeSession === session.session_id ? 'active' : ''}`}
                            style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', marginBottom: 8 }}
                        >
                            <MessageOutlined style={{ marginRight: 8 }} />
                            <span style={{ fontSize: 18, fontWeight: 400, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {title}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
