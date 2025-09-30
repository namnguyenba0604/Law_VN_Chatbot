import { formatDate } from '@/utils/common';
import './messageBox.css';
import MarkdownIt from 'markdown-it';
import { CitationModel } from '@/services/qna.service';

export interface MessageBoxProps {
    content: string;
    time: Date;
    isUser: boolean;
    citations?: CitationModel[];
    onCitationClick?: (citation: CitationModel) => void;
}
const md = new MarkdownIt({
    html: false,
    linkify: true,
    typographer: true
});

export default function MessageBox({ content, time, isUser, citations, onCitationClick }: MessageBoxProps) {
    // Chuyển đổi content thành string nếu cần
    const contentString = content ? String(content) : '';

    return (
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
            <div className="message-box">
                <div className={`message ${isUser ? 'user' : 'bot'}`}>
                    <div
                        className="markdown-content"
                        dangerouslySetInnerHTML={{
                            __html: md.render(contentString),
                        }}
                    />
                    {/* Hiển thị trích dẫn nếu là bot và có citations */}
                    {!isUser && citations && citations.length > 0 && (
                        <div style={{ marginTop: 16 }} className="markdown-content">
                            <b>Trích dẫn:</b>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                {citations.map((item, idx) => (
                                    <a
                                        key={item.mapc || idx}
                                        className="citation-chip"
                                        href="#"
                                        onClick={e => {
                                            e.preventDefault();
                                            onCitationClick?.(item);
                                        }}
                                        title={item.ten}
                                    >
                                        {item.ten}
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                <div className="flex" style={{ justifyContent: 'end' }}>
                    <em className="time block">{formatDate(time)}</em>
                </div>
            </div>
        </div>
    );
}
