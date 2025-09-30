'use client';
import { Button, Card, Skeleton } from 'antd';
import { useRouter } from 'next/navigation';
import { Bounce } from 'react-awesome-reveal';

interface HomeNavigationCardProps {
    title: string;
    description: string;
    link: string;
    icon: string;
}

export default function HomeNavigationCard(props: HomeNavigationCardProps) {
    const router = useRouter();
    const { title, description, link } = props;

    const handleNavigation = () => {
        router.push(link);
    };

    return (
        <Bounce>
            <Card
                hoverable
                onClick={handleNavigation}
                title={
                    <h1 style={{ textAlign: 'center', fontSize: 20 }} className="text-lg">
                        {title}
                    </h1>
                }
            >
                <p style={{ height: 50, textAlign: 'center' }}>{description}</p>
                <div style={{ justifyContent: 'center' }} className="flex">
                    <Button className="mt-2" type="default">
                        Truy Cập
                    </Button>
                </div>
            </Card>
        </Bounce>
    );
}
