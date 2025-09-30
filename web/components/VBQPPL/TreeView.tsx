import React, { useEffect, useState } from 'react';
import { Tree, Card } from 'antd';
import pdchudeService from '@/services/pdchude.service';
import pddemucService from '@/services/pddemuc.service';
import pddieuService from '@/services/pddieu.service';
import vbqpplService from '@/services/vbqppl.service';
import { useSearchParams } from 'next/navigation';
import { CaretDownOutlined, CaretRightOutlined } from '@ant-design/icons';
import './TreeViewCustom.css';

interface TreeViewProps {
    setChuongSelected: React.Dispatch<React.SetStateAction<any>>;
    page: number;
    setPage: React.Dispatch<React.SetStateAction<number>>;
    setTotalPages: React.Dispatch<React.SetStateAction<number>>;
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

export default function TreeView({ setChuongSelected, page, setPage, setTotalPages }: TreeViewProps) {
    const [treeData, setTreeData] = useState([] as DataNode[]);
    const [loading, isLoading] = useState(false);

    const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
    const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);

    const params = useSearchParams();
    const dieu = params.get('id');

    const [size] = useState(10);

    useEffect(() => {
        async function fetchAllChuDes() {
            isLoading(true);
            try {
                const pdchude = await pdchudeService.getAll();
                const promises = pdchude.map(async (chude: any) => {
                    const demucResponse = await pddemucService.getAllByChuDeId(chude.id.toString());
                    const pddemuc = Array.isArray(demucResponse) ? demucResponse : demucResponse.content || [];
                    const demucNodes = pddemuc.map((demuc: any) => ({
                        title: `Đề mục: ${demuc.ten}`,
                        key: `demuc_${demuc.id.toString()}`,
                        ten: demuc.ten,
                        children: undefined,
                    }));
                    return {
                        title: `Chủ đề ${chude.stt}: ${chude.ten}`,
                        key: `chude_${chude.id.toString()}`,
                        children: demucNodes,
                    } as DataNode;
                });

                const data = await Promise.all(promises);
                const allNode: DataNode = {
                    title: "Tất cả",
                    key: "all",
                    ten: "Tất cả",
                    isLeaf: true,
                };
                const dataWithAll = [allNode, ...data];
                setTreeData(dataWithAll);
                setExpandedKeys(data.map(node => node.key));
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
                const { chuDe, deMuc, chuong, dieus } = await pddieuService.getDieuTreeViewByMapc(dieu);
                setChuongSelected({ mapc: chuong.mapc, ten: chuong.ten, vbqppls: dieus });
                setExpandedKeys([`chude_${chuDe.id}`, `demuc_${deMuc.id}`, `chuong_${chuong.mapc}`]);
                setSelectedKeys([`chuong_${chuong.mapc}`]);
            }
        }
        getDieu();
    }, [dieu]);

    // Tự động chọn mục "Tất cả" khi load trang và không có dieu được chọn
    useEffect(() => {
        if (!dieu && treeData.length > 0) {
            const response = vbqpplService.getAllVBQPPL(0, size).then(response => {
                setChuongSelected({ 
                    mapc: "all", 
                    ten: " Danh sách Văn bản Pháp Luật", 
                    vbqppls: response.content || [] 
                });
                setTotalPages(response.totalPages);
                setPage(1);
                setSelectedKeys(["all"]);
            });
        }
    }, [treeData, dieu]);

    const onSelect = async (selectedKeys: React.Key[], info: any) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setSelectedKeys(selectedKeys);
        const key = selectedKeys[0]?.toString();
        if (!key) return;

        if (key === "all") {
            const response = await vbqpplService.getAllVBQPPL(0, size);
            setChuongSelected({ mapc: "all", ten: " Danh sách Văn bản Pháp Luật", vbqppls: response.content || [] });
            setTotalPages(response.totalPages);
            setPage(1);
            return;
        }

        if (key.startsWith("demuc_")) {
            const demucId = key.split('_')[1];
            const response = await vbqpplService.getAllByDemucId(demucId, 0, size);
            setChuongSelected({
                mapc: demucId,
                ten: info.node.title,
                vbqppls: response.content || []
            });
            setTotalPages(response.totalPages);
            setPage(1);
        }
    };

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
        </div>
    );
}
