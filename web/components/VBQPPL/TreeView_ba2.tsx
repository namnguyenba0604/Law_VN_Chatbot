import React, { useEffect, useState } from 'react';
import { Tree, Card, Pagination } from 'antd';
//import { UnorderedListOutlined } from '@ant-design/icons';
import pdchudeService from '@/services/pdchude.service';
//import pdchuongService from '@/services/pdchuong.service';
import pddemucService from '@/services/pddemuc.service';
import pddieuService from '@/services/pddieu.service';
import vbqpplService from '@/services/vbqppl.service';
import { useSearchParams } from 'next/navigation';
import { MinusOutlined, PlusOutlined } from '@ant-design/icons';
import './TreeViewCustom.css';
import { CaretDownOutlined, CaretRightOutlined } from '@ant-design/icons';

interface TreeViewProps {
    setChuongSelected: React.Dispatch<React.SetStateAction<any>>;
}

interface DataNode {
    title: string;
    key: string;
    ten: string;
    isLeaf?: boolean;
    children?: DataNode[];
}

const updateTreeData = (list: DataNode[], key: React.Key, children: DataNode[]): DataNode[] =>
    list.map((node) => {
        if (node.key === key) {
            return {
                ...node,
                children,
            };
        }
        if (node.children) {
            return {
                ...node,
                children: updateTreeData(node.children, key, children),
            };
        }
        return node;
    });

export default function TreeView({ setChuongSelected }: TreeViewProps) {
    const [treeData, setTreeData] = useState([] as DataNode[]);
    const [loading, isLoading] = useState(false);

    const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
    const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);

    const params = useSearchParams();
    const dieu = params.get('id');

    const [page, setPage] = useState(1);
    const [size, setSize] = useState(10);
    const [totalPages, setTotalPages] = useState(0);

    useEffect(() => {
        async function fetchAllChuDes() {
            isLoading(true);
            try {
                // Lấy danh sách chủ đề
                const pdchude = await pdchudeService.getAll();
                
                // Tạo mảng promises để lấy đề mục cho mỗi chủ đề
                const promises = pdchude.map(async (chude: any) => {
                    // Lấy đề mục cho mỗi chủ đề
                    const demucResponse = await pddemucService.getAllByChuDeId(chude.id.toString());
                    const pddemuc = Array.isArray(demucResponse) ? demucResponse : demucResponse.content || [];
                    
                    // Tạo cấu trúc node cho đề mục
                    const demucNodes = pddemuc.map((demuc: any) => ({
                        title: `Đề mục: ${demuc.ten}`,
                        key: `demuc_${demuc.id.toString()}`,
                        ten: demuc.ten,
                        children: undefined,
                    }));

                    // Trả về node chủ đề với các đề mục con
                    return {
                        title: `Chủ đề ${chude.stt}: ${chude.ten}`,
                        key: `chude_${chude.id.toString()}`,
                        children: demucNodes,
                    } as DataNode;
                });

                // Đợi tất cả promises hoàn thành
                const data = await Promise.all(promises);
                
                // Thêm node "Tất cả" vào đầu danh sách
                const allNode: DataNode = {
                    title: "Tất cả",
                    key: "all",
                    ten: "Tất cả",
                    isLeaf: true,
                };
                const dataWithAll = [allNode, ...data];
                setTreeData(dataWithAll);
                
                // Tự động mở rộng tất cả các node chủ đề
                const expandedKeys = data.map(node => node.key);
                setExpandedKeys(expandedKeys);
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                isLoading(false);
            }
        }
        fetchAllChuDes();
    }, []);

    useEffect(() => {
        async function getDieu() {
            if (dieu && !loading) {
                isLoading(true);
                const pdchude = await pdchudeService.getAll();
                const data = pdchude.map((item: any) => {
                    return {
                        title: `Chủ đề ${item.stt}: ${item.ten}`,
                        key: `chude_${item.id.toString()}`,
                        children: undefined,
                    } as DataNode;
                });
                setTreeData(data);
                // Update tree data
                const { chuDe, deMuc, chuong, dieus } =
                    await pddieuService.getDieuTreeViewByMapc(dieu);
                setChuongSelected({ mapc: chuong.mapc, ten: chuong.ten, dieus: dieus });
                const keyChuong = `chuong_${chuong.mapc}`;
                const keyDeMuc = `demuc_${deMuc.id}`;
                const keyChuDe = `chude_${chuDe.id}`;
                setExpandedKeys([keyChuDe, keyDeMuc, keyChuong]);
                setSelectedKeys([keyChuong]);
                // await onLoadData({
                //     key: `chude_${chuDe.id}`,
                //     ten: chuDe.ten,
                //     children: undefined,
                // });

                // await onLoadData({
                //     key: `demuc_${deMuc.id}`,
                //     ten: deMuc.ten,
                //     children: undefined,
                // });
            }
        }
        getDieu();
    }, [dieu]);

    const onSelect = async (selectedKeys: React.Key[], info: any) => {
        setSelectedKeys(selectedKeys);
        const keyall = selectedKeys[0]?.toString();
        if (keyall === "all") {
            // Gọi API lấy tất cả VBQPPL có phân trang
            const response = await vbqpplService.getAllVBQPPL(0, size);
            setChuongSelected({
                mapc: "all",
                ten: "Tất cả",
                vbqppls: response.content || [],
            });
            setTotalPages(response.totalPages);
            setPage(1);
            return;
        }
        console.log('onSelect được gọi với:', {
            selectedKeys,
            info: {
                node: info.node,
                selectedNodes: info.selectedNodes
            }
        });

        if (selectedKeys.length === 0) {
            console.log('Không có node nào được chọn, thoát hàm');
            return;
        }

        setSelectedKeys(selectedKeys);
        const key = selectedKeys[0].toString().split('_')[1] as string;
        console.log('ID chương được chọn:', key);

        // Gọi API lấy VBQPPL theo đề mục có phân trang
        const response = await vbqpplService.getAllByDemucId(key, 0, size);
        console.log('Kết quả từ getAllByDemucId:', response);
        
        // Kiểm tra và xử lý dữ liệu trả về
        const vbqppls = response.content || [];
        
        setChuongSelected({ 
            mapc: key, 
            ten: info.node.title, 
            vbqppls: vbqppls.map((vb: any) => ({
                id: vb.id,
                ten: vb.ten,
                trangThai: vb.trangThai,
                ngay: vb.ngay,
                loai: vb.loai,
                soKyHieu: vb.soKyHieu,
                ngayBanHanh: vb.ngayBanHanh,
                demucId: vb.demucId,
                tenDeMuc: vb.tenDeMuc,
                chudeId: vb.chudeId
            }))
        });
        setTotalPages(response.totalPages);
        setPage(1);
        
        console.log('Đã cập nhật chuongSelected với:', {
            mapc: key,
            ten: info.node.title,
            dieusLength: vbqppls.length
        });
    };

    // const onLoadData = async ({ key, ten, children }: any) =>
    //     new Promise<void>((resolve) => {
    //         if (children) {
    //             resolve();
    //             return;
    //         }
    //         setExpandedKeys((origin) => [...origin, key]);
    //         setSelectedKeys([key]);

    //         if (key.startsWith('chude')) {
                
    //             pddemucService.getAllByChuDeId(key.split('_')[1]).then((response: any) => {
    //                 console.log('Response từ getAllByChuDeId:', {
    //                     response,
    //                     isArray: Array.isArray(response),
    //                     hasContent: response?.content ? true : false,
    //                     contentType: typeof response,
    //                     contentLength: response?.content?.length
    //                 });
    //                 const pddemuc = Array.isArray(response) ? response : response.content || [];
    //                 const data: DataNode[] = pddemuc.map((item: any) => {
    //                     return {
    //                         title: `Đề mục: ${item.ten}`,
    //                         key: `demuc_${item.id.toString()}`,
    //                         ten: item.ten,
    //                         children: undefined,
    //                     } as DataNode;
    //                 });
    //                 setTreeData((origin) => updateTreeData(origin, key, data));
    //                 resolve();
    //             });
    //         }
            // } else if (key.startsWith('demuc')) {
            //     vbqpplService.getAllByDemucId(key.split('_')[1]).then((pdchuong: any) => {
            //         const data: DataNode[] = pdchuong.map((item: any) => {
            //             return {
            //                 title: `${item.ten}`,
            //                 key: `chuong_${item.mapc.toString()}`,
            //                 children: undefined,
            //                 isLeaf: true,
            //                 ten: item.ten,
            //             } as DataNode;
            //         });
            //         setTreeData((origin) => updateTreeData(origin, key, data));
            //         resolve();
            //     });
            // }
        // });
    return (
        <div style={{ marginLeft: 10, position: 'sticky', top: 20 }}>
            <Card>
                <div className="flex justify-between">
                    <h3 style={{ marginTop: 12, marginBottom: 12 }}>Mục lục VBQPPL</h3>
                </div>
                <Tree
                    selectedKeys={selectedKeys}
                    expandedKeys={expandedKeys}
                    onExpand={setExpandedKeys}
                    onSelect={onSelect}
                    treeData={treeData}
                    height={560}
                    showLine={false}
                />
                
            </Card>
            {(selectedKeys[0] === 'all' || selectedKeys[0]?.toString().startsWith('demuc_')) && (
                    <Pagination
                        style={{ marginTop: 16, textAlign: 'center' }}
                        current={page}
                        pageSize={size}
                        total={totalPages * size}
                        onChange={(newPage) => {
                            setPage(newPage);
                            const key = selectedKeys[0]?.toString();
                            if (key === 'all') {
                                vbqpplService.getAllVBQPPL(newPage - 1, size).then(response => {
                                    setChuongSelected({
                                        mapc: "all",
                                        ten: "Tất cả",
                                        vbqppls: response.content || [],
                                    });
                                    setTotalPages(response.totalPages);
                                });
                            } else {
                                const demucId = key.split('_')[1];
                                vbqpplService.getAllByDemucId(demucId, newPage - 1, size).then(response => {
                                    setChuongSelected({
                                        mapc: demucId,
                                        ten: treeData.find(node => node.key === key)?.title || '',
                                        vbqppls: response.content || [],
                                    });
                                    setTotalPages(response.totalPages);
                                });
                            }
                        }}
                    />
                )}
        </div>
    );
}
