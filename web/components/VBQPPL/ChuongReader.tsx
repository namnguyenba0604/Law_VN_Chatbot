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
import { ReadOutlined } from '@ant-design/icons';
import MarkdownIt from 'markdown-it';
import pddieuService from '@/services/pddieu.service';
import NotificationProvider, { NotificationContext } from '@/context/notificationContext';
import moment from 'moment';

const { Search } = Input;
const { Text } = Typography;
let loaded = false;
const md = new MarkdownIt({ html: true });

export interface ChuongReaderProps {
    selectedChuong: any;
    setSelectedChuong: Dispatch<SetStateAction<any>>;
    page: number;
    setPage: Dispatch<SetStateAction<number>>;
    totalPages: number;
    setTotalPages: Dispatch<SetStateAction<number>>;
}

export default function ChuongReader({ selectedChuong, setSelectedChuong, page, setPage, totalPages, setTotalPages }: ChuongReaderProps) {
    const router = useRouter();
    const worker = useRef<Worker>();
    const [autoAnimateParent] = useAutoAnimate();
    const [loading, setLoading] = useState(false);
    const [searchKeyword, setSearchKeyword] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [filterLoai, setFilterLoai] = useState<string | undefined>(undefined);
    const [filterTrangThai, setFilterTrangThai] = useState<string | undefined>(undefined);
    const [filterTuNgay, setFilterTuNgay] = useState<moment.Moment | null>(null);

    const api = useContext(NotificationContext);

    // Load mặc định dữ liệu "Tất cả" khi lần đầu load
    // useEffect(() => {
    //     if (!selectedChuong.mapc && !loaded) {
    //         loaded = true;
    //         vbqpplService.getAllVBQPPL(0, 10).then(response => {
    //             setSelectedChuong({
    //                 mapc: "all",
    //                 ten: "Tất cả",
    //                 vbqppls: response.content || [],
    //             });
    //         });
    //     }
    // }, [selectedChuong, setSelectedChuong]);

    const handleSelectVBQPPL = useCallback((vbqppl: VBQPPLModel) => {
        router.push(`/vbqppl/${vbqppl.id}`);
    }, [router]);

    const handleSearch = async (value: string) => {
        setLoading(true);
        setIsSearching(!!value);
        setSearchKeyword(value);
        console.log('--- handleSearch start ---');
        console.log('Từ khóa tìm kiếm:', value);
        console.log('Filter loại:', filterLoai);
        console.log('Filter trạng thái:', filterTrangThai);
        console.log('Filter ngày:', filterTuNgay ? filterTuNgay.format('YYYY-MM-DD') : undefined);
        setPage(1);
        if (value) {
            const tuNgayStr = filterTuNgay ? filterTuNgay.format('YYYY-MM-DD') : undefined;
            const res = await vbqpplService.searchSimple(
                value || '',
                0,
                10,
                filterLoai || undefined,
                filterTrangThai || undefined,
                tuNgayStr
            );
            console.log('Kết quả trả về từ searchSimple:', res);
            console.log('res.content:', res.content);
            setSelectedChuong({
                mapc: 'search',
                ten: value ? `Kết quả tìm kiếm: "${value}"` : "Tất cả",
                vbqppls: res.content || [],
            });
            setTotalPages(res.totalPages || 0);
            console.log('setSelectedChuong với:', {
                mapc: 'search',
                ten: value ? `Kết quả tìm kiếm: "${value}"` : "Tất cả",
                vbqppls: res.content || [],
            });
            console.log('setTotalPages với:', res.totalPages || 0);
        } else {
            setIsSearching(false);
            setPage(1);
            const tuNgayStr = filterTuNgay ? filterTuNgay.format('YYYY-MM-DD') : undefined;
            const res = await vbqpplService.searchSimple(
                '',
                0,
                10,
                filterLoai || undefined,
                filterTrangThai || undefined,
                tuNgayStr
            );
            setSelectedChuong({
                mapc: "all",
                ten: "Tất cả",
                vbqppls: res.content || [],
            });
            setTotalPages(res.totalPages || 0);
            console.log('Reset về tất cả, setSelectedChuong với:', {
                mapc: "all",
                ten: "Tất cả",
                vbqppls: res.content || [],
            });
            console.log('setTotalPages với:', res.totalPages || 0);
        }
        setLoading(false);
        console.log('--- handleSearch end ---');
    };
    console.log('selectedChuong.vbqppls:', selectedChuong.vbqppls)
    return (
        <Card style={{ marginRight: 20, marginLeft: 20, width: "100%" }}>
            <div style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: 'white', padding: 12, borderBottom: '2px solid #f0f0f0', borderRadius: 4 }}>
                {/* Bộ lọc UI */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <Select
                        allowClear
                        placeholder="Loại văn bản"
                        style={{ flex: 1 }}
                        options={[
                            { value: 'Nghị định', label: 'Nghị định' },
                            { value: 'Thông tư', label: 'Thông tư' },
                            { value: 'Thông tư liên tịch', label: 'Thông tư liên tịch' },
                            { value: 'Quyết định', label: 'Quyết định' },
                            { value: 'Luật', label: 'Luật' },
                            { value: 'Nghị quyết', label: 'Nghị quyết' },
                            { value: 'Chỉ thị', label: 'Chỉ thị' },
                            { value: 'Nghị quyết liên tịch', label: 'Nghị quyết liên tịch' },
                            { value: 'Pháp lệnh', label: 'Pháp lệnh' },
                            { value: 'Bộ luật', label: 'Bộ luật' },
                            { value: 'Sắc lệnh', label: 'Sắc lệnh' },
                            { value: 'Thông tư liên bộ', label: 'Thông tư liên bộ' },
                            { value: 'Văn bản hợp nhất', label: 'Văn bản hợp nhất' },
                            { value: 'Lệnh', label: 'Lệnh' },
                        ]}
                        value={filterLoai}
                        onChange={setFilterLoai}
                    />
                    <Select
                        allowClear
                        placeholder="Tình trạng"
                        style={{ flex: 1 }}
                        options={[
                            { value: 'Còn hiệu lực', label: 'Còn hiệu lực' },
                            { value: 'Hết hiệu lực một phần', label: 'Hết hiệu lực một phần' },
                            { value: 'Hết hiệu lực toàn bộ', label: 'Hết hiệu lực toàn bộ' },
                            { value: 'Ngưng hiệu lực một phần', label: 'Ngưng hiệu lực một phần' },
                        ]}
                        value={filterTrangThai}
                        onChange={setFilterTrangThai}
                    />
                    <DatePicker
                        allowClear
                        placeholder="Ngày hiệu lực"
                        style={{ flex: 1 }}
                        format="YYYY-MM-DD"
                        value={filterTuNgay}
                        onChange={setFilterTuNgay}
                    />
                </div>
                {/* Hết bộ lọc UI */}
                <Search placeholder="Tìm kiếm theo tên văn bản..." loading={loading} onSearch={handleSearch} allowClear enterButton style={{ marginBottom: 8 }} />
                <h1 style={{ textAlign: 'center' }}>{selectedChuong.ten}</h1>
            </div>
            
            <div style={{ scrollBehavior: 'smooth' }} ref={autoAnimateParent}>
                {selectedChuong?.vbqppls?.map((vbqppl: VBQPPLModel, idx: number) => (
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
                                    <span style={{ background: '#e0e7ff', color: '#6366f1', borderRadius: 8, padding: '2px 10px', fontWeight: 600, marginRight: 12, fontSize: 14 }}>{idx + 1}</span>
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
                total={totalPages * 10}
                onChange={async (newPage) => {
                    setPage(newPage);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    if (isSearching && searchKeyword) {
                        setLoading(true);
                        const res = await vbqpplService.searchSimple(
                            searchKeyword || '',
                            newPage - 1,
                            10,
                            filterLoai || undefined,
                            filterTrangThai || undefined,
                            filterTuNgay ? filterTuNgay.format('YYYY-MM-DD') : undefined
                        );
                        console.log('Kết quả API:', res);
                        setSelectedChuong({
                            mapc: 'search',
                            ten: searchKeyword ? `Kết quả tìm kiếm: "${searchKeyword}"` : "Tất cả",
                            vbqppls: res.content || [],
                        });
                        setTotalPages(res.totalPages || 0);
                        setLoading(false);
                    } else if (selectedChuong.mapc === "all") {
                        vbqpplService.getAllVBQPPL(newPage - 1, 10).then(response => {
                            setSelectedChuong({
                                mapc: "all",
                                ten: "Tất cả",
                                vbqppls: response?.content || [],
                            });
                        });
                    } else {
                        vbqpplService.getAllByDemucId(selectedChuong.mapc, newPage - 1, 10).then(response => {
                            setSelectedChuong({
                                ...selectedChuong,
                                vbqppls: response?.content || [],
                            });
                        });
                    }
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
