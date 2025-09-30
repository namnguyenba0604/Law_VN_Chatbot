'use client';

import { Button, Card, Spin, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import vbqpplService from '@/services/vbqppl.service';
import { VBQPPLModel } from '@/models/VBQPPLModel';
import MarkdownIt from 'markdown-it';

const { Title } = Typography;
const md = new MarkdownIt({ html: true });

// Tách component hiển thị nội dung
const VBQPPLContent = ({ content }: { content: string }) => {
    const renderedContent = useMemo(() => {
        return md.render(content || '');
    }, [content]);

    return (
        <div 
            dangerouslySetInnerHTML={{ __html: renderedContent }} 
            style={{
                padding: '20px',
                backgroundColor: '#fff',
                borderRadius: '8px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}
        />
    );
};

export default function VBQPPLDetailPage({ params }: { params: { id: string } }) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [vbqppl, setVBQPPL] = useState<VBQPPLModel | null>(null);

    useEffect(() => {
        const fetchVBQPPL = async () => {
            try {
                const response = await vbqpplService.getById(params.id);
                console.log('Response từ API:', response);
                console.log('Response có phải array không:', Array.isArray(response));
                setVBQPPL(response);
            } catch (error) {
                console.error('Error fetching VBQPPL:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchVBQPPL();
    }, [params.id]);

    const handleBack = () => {
        router.back();
    };

    if (loading) {
        return (
            <div className="flex w-full justify-center items-center min-h-screen">
                <Spin size="large" />
            </div>
        );
    }

    if (!vbqppl) {
        return (
            <div className="flex w-full justify-center items-center min-h-screen">
                <Title level={4}>Không tìm thấy văn bản pháp luật</Title>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex items-center mb-6">
                <Button 
                    icon={<ArrowLeftOutlined />} 
                    onClick={handleBack}
                    style={{ marginRight: '20px' }}
                >
                    Quay lại
                </Button>
                <Title level={2} style={{ margin: 0 }}>{vbqppl.ten}</Title>
            </div>

            <Card>
                <div className="vbqppl-content" style={{ 
                    fontSize: '16px',
                    lineHeight: '1.8',
                    color: '#333'
                }}>
                    <VBQPPLContent content={vbqppl.noidung || ''} />
                </div>
            </Card>
        </div>
    );
} 