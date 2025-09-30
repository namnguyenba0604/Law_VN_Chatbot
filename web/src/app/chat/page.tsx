'use client';
import MessageBox from '@/components/chat/MessageBox';
import QuestionSideNav from '@/components/chat/QuestionsSidenav';
import { Button, Card, Col, Input, Row } from 'antd';
import './page.css';
import { SendOutlined, DownOutlined, RightOutlined } from '@ant-design/icons';
import { useState, useRef, useEffect } from 'react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import MarkdownIt from 'markdown-it';
import qnaService, { CitationModel } from '@/services/qna.service';
import { useRouter } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';

export interface SelectedQuestion {
    isNew: boolean;
    question?: string;
    answer?: string;
}

interface MessageBox {
    isUser: boolean;
    content: string;
    time: Date;
}

// const mockedData = {
//     citation: [
//         'Điều 16.1.LQ.125. Tội giết người trong trạng thái tinh thần bị kích động mạnh [(Điều 125 Bộ luật số 100/2015/QH13, có hiệu lực thi hành kể từ ngày 01/01/2018)] 1\\. Người nào giết người trong trạng thái tinh thần bị kích động mạnh do hành vi trái pháp luật nghiêm trọng của nạn nhân đối với người đó hoặc đối với người thân thích của người đó, thì bị phạt tù từ 06 tháng đến 03 năm. 2\\. Phạm tội đối với 02 người trở lên, thì bị phạt tù từ 03 năm đến 07 năm.',
//         'Điều 16.1.LQ.123. Tội giết người [(Điều 123 Bộ luật số 100/2015/QH13, có hiệu lực thi hành kể từ ngày 01/01/2018)] 1\\. Người nào giết người thuộc một trong các trường hợp sau đây, thì bị phạt tù từ 12 năm đến 20 năm, tù chung thân hoặc tử hình: a) Giết 02 người trở lên; b) Giết người dưới 16 tuổi; c) Giết phụ nữ mà biết là có thai; d) Giết người đang thi hành công vụ hoặc vì lý do công vụ của nạn nhân; đ) Giết ông, bà, cha, mẹ, người nuôi dưỡng, thầy giáo, cô giáo của mình; e) Giết người mà liền trước đó hoặc ngay sau đó lại thực hiện một tội phạm rất nghiêm trọng hoặc tội phạm đặc biệt nghiêm trọng; g) Để thực hiện hoặc che giấu tội phạm khác; h) Để lấy bộ phận cơ thể của nạn nhân; i) Thực hiện tội phạm một cách man rợ; k) Bằng cách lợi dụng nghề nghiệp; l) Bằng phương pháp có khả năng làm chết nhiều người; m) Thuê giết người hoặc giết người thuê n) Có tính chất côn đồ; o) Có tổ chức; p) Tái phạm nguy hiểm; q) Vì động cơ đê hèn. 2\\. Phạm tội không thuộc các trường hợp quy định tại khoản 1 Điều này, thì bị phạt tù từ 07 năm đến 15 năm. 3\\. Người chuẩn bị phạm tội này, thì bị phạt tù từ 01 năm đến 05 năm. 4\\. Người phạm tội còn có thể bị cấm hành nghề hoặc làm công việc nhất định từ 01 năm đến 05 năm, phạt quản chế hoặc cấm cư trú từ 01 năm đến 05 năm. (Điều này có nội dung liên quan đến [Điều 16.1.LQ.12. Tuổi chịu trách nhiệm hình sự](http://vbpl.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=); Điều 16.1.LQ.14. Chuẩn bị phạm tội; [Điều 16.1.LQ.91. Nguyên tắc xử lý đối với người dưới 18 tuổi phạm tội](http://vbpl.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=); [Điều 16.1.LQ.389. Tội che giấu tội phạm của Bộ luật 100/2015/QH13 Hình sự ban hành ngày 27/11/2015](http://vbpl.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=); Điều 37.7.TT.2.4. Những vụ án hình sự thuộc thẩm quyền của Tòa gia đình và người chưa thành niên xét xử tại Phòng xử án hình sự)',
//     ],
//     question: 'Quy định xử phạt cho việc vô ý giết người?',
//     response: ' 27/11/2015](http://vbpl.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=);',
//     status: 'success',
//     topic_ids: ['bcc2a59a-ccbe-4739-afd4-f45811a15122'],
// };

const md = new MarkdownIt({ html: true });

export default function Page() {
    const [selectedQuestion, setSelectedQuestion] = useState<SelectedQuestion>({
        isNew: true,
    });
    const [messageBoxes, setMessageBoxes] = useState<MessageBox[]>([]);
    const [citations, setCitations] = useState<CitationModel[]>([]);
    const [search, setSearch] = useState<string>();
    const [loading, setLoading] = useState<boolean>(false);
    const [autoAnimateParent] = useAutoAnimate();
    const router = useRouter();
    const [sessionId, setSessionId] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [selectedCitation, setSelectedCitation] = useState<CitationModel | null>(null);
    const [expandCitation, setExpandCitation] = useState(false);
    const citationContentRef = useRef<HTMLDivElement>(null);

    const startNewSession = () => {
        const newSessionId = uuidv4();
        setSessionId(newSessionId);
        setMessageBoxes([]);
        setSelectedQuestion({ isNew: true });
        setCitations([]);
    };

    // Scroll xuống cuối khi messageBoxes thay đổi
    useEffect(() => {
    setTimeout(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
        }
    }, 0);
}, [messageBoxes]);

    const send = async () => {
        setSelectedCitation(null);
        setCitations([]);
        if (!search) return;

        const newMessageBox = {
            isUser: true,
            content: search,
            time: new Date(),
        };
        setMessageBoxes([newMessageBox]);
        setSearch('');

        const response = await qnaService.answer({
            question: search,
            session_id: sessionId,
        });

        setCitations(response.citation ?? response.references ?? []);
        const newMessageBox2 = {
            isUser: false,
            content: response.response?.content || response.response,
            time: new Date(),
        };
        setMessageBoxes([newMessageBox, newMessageBox2]);
    };
    const goToCitation = (mapc: string) => {
        router.push(`/phapdien?id=${mapc}`);
    };
    useEffect(() => {
        return () => {
        };
    }, []);
    return (
        <main>
            <Row>
                <Col xs={24} sm={16} md={10} lg={6} xl={5}>
                    <QuestionSideNav
                        messageBoxes={messageBoxes}
                        selectedQuestion={selectedQuestion}
                        setMessageBoxes={setMessageBoxes}
                        setCitations={setCitations}
                        setSelectedQuestion={setSelectedQuestion}
                        sessionId={sessionId}
                        setSessionId={setSessionId}
                        startNewSession={startNewSession}
                    />
                </Col>
                <Col
                    style={{
                        background: '#F4F6FB',
                    }}
                    xs={24}
                    sm={8}
                    md={14}
                    lg={selectedCitation ? 12 : 18}
                    xl={selectedCitation ? 14 : 19}
                >
                    {messageBoxes.length > 0 && (
                        <div ref={autoAnimateParent} style={{ margin: 12, maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
                            {messageBoxes.map((messageBox, index) => (
                                <div key={index}>
                                    <MessageBox
                                        isUser={messageBox.isUser}
                                        content={messageBox.content}
                                        time={messageBox.time}
                                        citations={
                                            !messageBox.isUser && index === messageBoxes.length - 1
                                                ? citations
                                                : []
                                        }
                                        onCitationClick={setSelectedCitation}
                                    />
                                </div>
                            ))}
                            {/* Thêm div này để scroll xuống cuối */}
                            <div ref={messagesEndRef} />
                        </div>
                    )}
                    {true && (
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                padding: '6px 12px',
                                height: 60,
                            }}
                        >
                            <Input
                                value={search}
                                className="w-full rounded h-full border"
                                placeholder="Hỏi gì đó...."
                                onChange={(event) => setSearch(event.target.value as string)}
                                onKeyUp={(event) => {
                                    if (event.key === 'Enter') {
                                        send();
                                    }
                                }}
                            />
                            <Button onClick={send} type="primary" className="h-full" size="large">
                                <SendOutlined />
                            </Button>
                        </div>
                    )}
                </Col>
                {/* Cột phải hiển thị nội dung trích dẫn khi được chọn */}
                {selectedCitation && (
                    <>
                        {/* Nền mờ */}
                        <div
                            style={{
                                position: 'fixed',
                                top: 0, left: 0, right: 0, bottom: 0,
                                background: 'rgba(0,0,0,0.18)',
                                zIndex: 999,
                            }}
                            onClick={() => { setSelectedCitation(null); setExpandCitation(false); }}
                        />
                        {/* Box căn cứ pháp lý */}
                        <div
                            style={{
                                position: 'fixed',
                                top: 0,
                                right: 0,
                                width: 440,
                                height: '100vh',
                                background: '#fff',
                                boxShadow: '-4px 0 24px #0002',
                                zIndex: 1000,
                                borderTopLeftRadius: 24,
                                borderBottomLeftRadius: 24,
                                display: 'flex',
                                flexDirection: 'column',
                                overflow: 'hidden',
                                animation: 'slideInRight 0.2s',
                            }}
                        >
                            {/* Header */}
                            <div style={{
                                background: 'linear-gradient(90deg, #e3f0ff 60%, #f7faff 100%)',
                                borderTopLeftRadius: 24,
                                padding: '20px 28px 12px 28px',
                                display: 'flex',
                                alignItems: 'center',
                                borderBottom: '1px solid #e3e3e3',
                            }}>
                                <span style={{fontSize: 28, marginRight: 12, color: '#5073f3'}}>📄</span>
                                <span style={{fontWeight: 700, fontSize: 22, color: '#222'}}>Căn cứ pháp lý</span>
                                <span style={{marginLeft: 'auto', cursor: 'pointer', fontSize: 26, color: '#888', transition: 'color 0.2s'}}
                                    onClick={() => { setSelectedCitation(null); setExpandCitation(false); }}
                                    onMouseOver={e => (e.currentTarget.style.color = '#5073f3')}
                                    onMouseOut={e => (e.currentTarget.style.color = '#888')}
                                    title="Đóng"
                                >✕</span>
                            </div>
                            {/* Tiêu đề điều luật */}
                            <div style={{
                                fontWeight: 600,
                                fontSize: 18,
                                color: '#5073f3',
                                padding: '16px 28px 0 28px',
                                background: '#f7faff',
                            }}>
                                {selectedCitation.ten}
                            </div>
                            {/* Nội dung điều luật */}
                            <div style={{
                                flex: 1,
                                overflow: 'auto',
                                padding: 28,
                                fontSize: 16,
                                color: '#222',
                                lineHeight: 1.7,
                                background: '#f7faff',
                            }}>
                                <div style={{
                                    position: 'relative',
                                    minHeight: 40,
                                    maxHeight: expandCitation ? 525 : 350,
                                    overflow: expandCitation ? 'auto' : 'hidden',
                                    transition: 'max-height 0.2s',
                                    paddingRight: 24,
                                    whiteSpace: 'pre-line',
                                    background: '#fff',
                                    borderRadius: 16,
                                    padding: 20,
                                    border: '1px solid #e2e8f0',
                                    marginTop: 0,
                                }}>
                                    {selectedCitation.noidung}
                                    <div
                                        style={{
                                            position: 'absolute',
                                            top: 8,
                                            right: 8,
                                            cursor: 'pointer',
                                            padding: 8,
                                            zIndex: 2,
                                        }}
                                        onClick={() => {
                                            setExpandCitation(prev => {
                                                if (prev && citationContentRef.current) {
                                                    citationContentRef.current.scrollTop = 0;
                                                }
                                                return !prev;
                                            });
                                        }}
                                        title={expandCitation ? 'Thu gọn' : 'Xem đầy đủ'}
                                    >
                                        {expandCitation ? <RightOutlined /> : <DownOutlined />}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <style jsx global>{`
                            @keyframes slideInRight {
                                from { right: -500px; opacity: 0; }
                                to { right: 0; opacity: 1; }
                            }
                            /* Custom scroll bar */
                            div[style*='overflow: auto']::-webkit-scrollbar {
                                width: 8px;
                                background: #f0f4fa;
                            }
                            div[style*='overflow: auto']::-webkit-scrollbar-thumb {
                                background: #c3dafe;
                                border-radius: 4px;
                            }
                        `}</style>
                    </>
                )}
            </Row>
        </main>
    );
}
