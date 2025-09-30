// file: ChuongReader.tsx
import { VBQPPLModel } from '@/models/VBQPPLModel';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import vbqpplService from '@/services/vbqppl.service';
import { useRouter } from 'next/navigation';
import { Card, Spin, Input, Typography, Row, Col, Tag, Pagination, Select, DatePicker } from 'antd';
import {
    Dispatch,
    SetStateAction,
    useEffect,
    useState,
    useRef,
    useCallback,
    useContext,
} from 'react';
import { RangePickerProps } from 'antd/es/date-picker';
import dayjs from 'dayjs';

const { Search } = Input;
const { Text } = Typography;
const { RangePicker } = DatePicker;

export interface ChuongReaderProps {
    selectedChuong: any;
    setSelectedChuong: Dispatch<SetStateAction<any>>;
    page: number;
    setPage: Dispatch<SetStateAction<number>>;
    totalPages: number;
}

export default function ChuongReader({ selectedChuong, setSelectedChuong, page, setPage, totalPages }: ChuongReaderProps) {
    const router = useRouter();
    const [autoAnimateParent] = useAutoAnimate();
    const [loading, setLoading] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [searchResults, setSearchResults] = useState<VBQPPLModel[]>([]);
    const [totalResults, setTotalResults] = useState(0);
    const [filterLoai, setFilterLoai] = useState<string | undefined>(undefined);
    const [filterTrangThai, setFilterTrangThai] = useState<string | undefined>(undefined);
    const [filterDates, setFilterDates] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

    useEffect(() => {
        if (!selectedChuong.mapc) {
            vbqpplService.getAllVBQPPL(0, 10).then(response => {
                setSelectedChuong({
                    mapc: "all",
                    ten: "Tất cả",
                    vbqppls: response.content || [],
                });
                setTotalResults(response.totalElements || 0);
            });
        }
    }, [selectedChuong, setSelectedChuong]);

    useEffect(() => {
        if (searchText.trim().length === 0) return;
        const loai = filterLoai || '';
        const trangThai = filterTrangThai || '';
        const tuNgay = filterDates?.[0]?.format('YYYY-MM-DD') || '';

        setLoading(true);
        vbqpplService.searchVBQPPL(searchText, page - 1, 10, loai, trangThai, tuNgay).then(response => {
            setSearchResults(response.content || []);
            setTotalResults(response.totalElements || 0);
            setLoading(false);
        });
    }, [searchText, page, filterLoai, filterTrangThai, filterDates]);

    // ✅ xử lý cả 'all' và đề mục khác
    useEffect(() => {
        if (searchText.trim() === '') {
            if (selectedChuong.mapc === 'all') {
                setLoading(true);
                vbqpplService.getAllVBQPPL(page - 1, 10).then(response => {
                    setSelectedChuong((prev: any) => ({
                        ...prev,
                        vbqppls: response.content || [],
                    }));
                    setTotalResults(response.totalElements || 0);
                    setLoading(false);
                });
            } else if (selectedChuong.mapc) {
                setLoading(true);
                vbqpplService.getAllByDemucId(selectedChuong.mapc, page - 1, 10).then(response => {
                    setSelectedChuong((prev: any) => ({
                        ...prev,
                        vbqppls: response.content || [],
                    }));
                    setTotalResults(response.totalElements || 0);
                    setLoading(false);
                });
            }
        }
    }, [page, searchText, selectedChuong.mapc, setSelectedChuong]);

    const handleSelectVBQPPL = useCallback((vbqppl: VBQPPLModel) => {
        router.push(`/vbqppl/${vbqppl.id}`);
    }, [router]);

    const dataToRender = searchText.trim().length > 0 ? searchResults : selectedChuong?.vbqppls?.slice((page - 1) * 10, page * 10) || [];
    const totalCount = searchText.trim().length > 0 ? totalResults : selectedChuong?.vbqppls?.length || 0;

    return (
        <Card style={{ marginRight: 20, marginLeft: 20, width: "100%" }}>
            <div style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: 'white', padding: 12, borderBottom: '2px solid #f0f0f0', borderRadius: 4 }}>
                <Row gutter={12} style={{ marginBottom: 8 }}>
                    <Col span={8}>
                        <Search
                            placeholder="Tìm kiếm văn bản..."
                            allowClear
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                            onSearch={value => setSearchText(value)}
                            loading={loading}
                        />
                    </Col>
                    <Col span={4}>
                        <Select
                            placeholder="Loại VB"
                            style={{ width: '100%' }}
                            allowClear
                            value={filterLoai}
                            onChange={setFilterLoai}
                            options={[
                                { label: 'Luật', value: 'Luật' },
                                { label: 'Nghị định', value: 'Nghị định' },
                                { label: 'Nghị quyết', value: 'Nghị quyết' },
                                { label: 'Thông tư', value: 'Thông tư' },
                            ]}
                        />
                    </Col>
                    <Col span={4}>
                        <Select
                            placeholder="Tình trạng"
                            style={{ width: '100%' }}
                            allowClear
                            value={filterTrangThai}
                            onChange={setFilterTrangThai}
                            options={[
                                { label: 'Còn hiệu lực', value: 'Còn hiệu lực' },
                                { label: 'Hết hiệu lực', value: 'Hết hiệu lực' },
                            ]}
                        />
                    </Col>
                    <Col span={8}>
                        <DatePicker.RangePicker
                            style={{ width: '100%' }}
                            onChange={dates => setFilterDates(dates as [dayjs.Dayjs, dayjs.Dayjs])}
                            format="DD/MM/YYYY"
                        />
                    </Col>
                </Row>
                <h1 style={{ textAlign: 'center' }}>{selectedChuong.ten}</h1>
            </div>
            <div style={{ scrollBehavior: 'smooth' }} ref={autoAnimateParent}>
                {dataToRender.map((vbqppl: VBQPPLModel, idx: number) => (
                    <Card
                        style={{ border: 'none', borderBottom: '1px solid #e0e0e0', borderRadius: 0, marginBottom: 0, padding: 16, cursor: 'pointer', transition: 'background-color 0.3s', backgroundColor: 'white' }}
                        key={vbqppl.id}
                        onClick={() => handleSelectVBQPPL(vbqppl)}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                    >
                        <Row gutter={24} align="middle">
                            <Col flex="1 1 0" style={{ minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span style={{ background: '#e0e7ff', color: '#6366f1', borderRadius: 8, padding: '2px 10px', fontWeight: 600, marginRight: 12, fontSize: 14 }}>{(page - 1) * 10 + idx + 1}</span>
                                    <a style={{ fontSize: 17, fontWeight: 600, color: '#475569', textDecoration: 'none' }}>
                                        {vbqppl.loai} {vbqppl.soKyHieu} {vbqppl.ten}
                                    </a>
                                </div>
                            </Col>
                            <Col flex="0 0 250px" style={{ borderLeft: '1px solid #eee', paddingLeft: 24 }}>
                                <div style={{ marginBottom: 4 }}>
                                    <span style={{ color: '#64748b' }}>Ban hành:</span> <span>{vbqppl.ngayBanHanh}</span>
                                </div>
                                <div style={{ marginBottom: 4 }}>
                                    <span style={{ color: '#64748b' }}>Hiệu lực:</span> <span style={{ color: '#6366f1' }}>{vbqppl.ngay}</span>
                                </div>
                                <div>
                                    <span style={{ color: '#64748b' }}>Tình trạng: </span>
                                    <Tag color={vbqppl.trangThai === 'Còn hiệu lực' ? 'green' : 'red'}>
                                        {vbqppl.trangThai}
                                    </Tag>
                                </div>
                            </Col>
                        </Row>
                    </Card>
                ))}
            </div>
            <Pagination
                style={{ marginTop: 16, textAlign: 'center' }}
                current={page}
                pageSize={10}
                total={totalCount}
                onChange={(newPage) => {
                    setPage(newPage);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
            />
            {loading && (
                <div className="flex w-full justify-center">
                    <Spin size="large"></Spin>
                </div>
            )}
        </Card>
    );
}
