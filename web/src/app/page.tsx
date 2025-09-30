'use client';
import law from '@/assets/lottie/law.json';
import HomeNavigationCard from '@/components/home/HomeNavigationCard';
import { Col, Input, Row, Spin } from 'antd';
const { Search } = Input;
import { useEffect, useState } from 'react';
import Lottie from 'lottie-react';
import { Fade } from 'react-awesome-reveal';
import vbqpplService from '@/services/vbqppl.service';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

export default function Home() {
    const [searchResult, setSearchResult] = useState<any[]>([]);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const response = await fetch('http://localhost:5000/auth/api/v1/validate', {
                    credentials: 'include'
                });
                if(response.status !== 400) {
                    setIsLoggedIn(false);
                } else {
                    setIsLoggedIn(true);
                }
            } catch (error) {
            }
        };
        checkAuth();
    }, []);

    return (
        <>
            <Fade>
                <div className="relative h-[600px] w-full">
                    <Image
                        src="/banner.jpg"
                        alt="VN Law Advisor Banner"
                        fill
                        style={{ objectFit: 'cover' }}
                        priority
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-start">
                        <div className="ml-20 mt-32">
                            <h1 style={{ color: 'white' }} className="text-5xl font-bold">
                                AI Luật Việt Nam
                            </h1>
                            <p style={{ color: 'white' }} className="text-2xl italic mt-2">
                                Hệ thống hỏi đáp tri thức pháp luật Việt Nam
                            </p>
                            <ul style={{ color: 'white' }} className="mt-3 list-none">
                                <li className="italic text-xl flex items-center">
                                    <span className="mr-2">-</span>
                                    Dựa trên mô hình ngôn ngữ lớn
                                </li>
                                <li className="mt-1 italic text-xl flex items-center">
                                    <span className="mr-2">-</span>
                                    Tri thức từ pháp điển Việt Nam và các VBQPPL
                                </li>
                            </ul>
                            <div className="ml-20 mt-10">
                                <button 
                                    onClick={() => router.push(isLoggedIn ? '/chat' : '/auth')}
                                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg text-lg transition-colors duration-200"
                                >
                                    {isLoggedIn ? 'Hỏi đáp ngay' : 'Đăng ký ngay'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </Fade>
            <main className="flex flex-col items-center justify-between my-5 p-x-24">
                <h1 className="text-3xl my-5">Nổi Bật</h1>
                <div className="w-full max-w-6xl">
                    <Row gutter={[48, 48]} className="mb-8">
                        <Col span={12}>
                            <HomeNavigationCard
                                link="/chat"
                                title="Hỏi đáp Pháp Luật"
                                description="Trợ lý AI giải đáp các câu hỏi về pháp luật Việt Nam."
                                icon="chatbot"
                            />
                        </Col>
                        <Col span={12} className="flex items-center">
                            <div className="p-6">
                                <h2 className="text-2xl font-semibold mb-4">Hỏi đáp Pháp Luật</h2>
                                <p className="text-lg text-gray-600">
                                    Trợ lý AI thông minh sẽ giúp bạn giải đáp các thắc mắc về pháp luật Việt Nam một cách nhanh chóng và chính xác. Hệ thống được xây dựng trên nền tảng mô hình ngôn ngữ lớn, có khả năng hiểu và trả lời các câu hỏi phức tạp về pháp luật.
                                </p>
                            </div>
                        </Col>
                    </Row>

                    <Row gutter={[48, 48]} className="mb-8">
                        <Col span={12} className="flex items-center">
                            <div className="p-6">
                                <h2 className="text-2xl font-semibold mb-4">Tra cứu Pháp Điển</h2>
                                <p className="text-lg text-gray-600">
                                    Truy cập vào Pháp Điển Việt Nam hiện hành để tra cứu các quy định pháp luật một cách hệ thống và đầy đủ. Hệ thống được cập nhật thường xuyên để đảm bảo tính chính xác và cập nhật của thông tin.
                                </p>
                            </div>
                        </Col>
                        <Col span={12}>
                            <HomeNavigationCard
                                link="/phapdien"
                                title="Tra cứu Pháp Điển"
                                description="Tra cứu Pháp Điển Việt Nam hiện hành."
                                icon="law2"
                            />
                        </Col>
                    </Row>

                    <Row gutter={[48, 48]}>
                        <Col span={12}>
                            <HomeNavigationCard
                                link="/vbqppl"
                                title="Tra cứu các VBQPPL"
                                description="Tra cứu các điều luật từ VBQPPL Việt Nam."
                                icon="law"
                            />
                        </Col>
                        <Col span={12} className="flex items-center">
                            <div className="p-6">
                                <h2 className="text-2xl font-semibold mb-4">Tra cứu các VBQPPL</h2>
                                <p className="text-lg text-gray-600">
                                    Tìm kiếm và tra cứu các văn bản quy phạm pháp luật Việt Nam một cách dễ dàng. Hệ thống cung cấp công cụ tìm kiếm thông minh giúp bạn nhanh chóng tìm thấy thông tin cần thiết.
                                </p>
                            </div>
                        </Col>
                    </Row>
                </div>
            </main>
        </>
    );
}
