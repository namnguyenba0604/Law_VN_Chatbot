'use client';
import ChuongReader from '@/components/VBQPPL/ChuongReader';
import TreeView from '@/components/VBQPPL/TreeView';
import { VBQPPLModel } from '@/models/VBQPPLModel';
import { Col, Row } from 'antd';
import { useState } from 'react';

export interface SelectedChuong {
    mapc: string;
    ten: string;
    stt?: number;
    vbqppls: VBQPPLModel[];
}

export default function PhapDien() {
    const [chuongSelected, setChuongSelected] = useState({} as SelectedChuong);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);

    return (
        <div>
            <Row gutter={[16, 16]} className="my-5">
                <Col sm={24} md={24} lg={6} span={6}>
                    <TreeView
                        setChuongSelected={setChuongSelected}
                        page={page}
                        setPage={setPage}
                        setTotalPages={setTotalPages}
                    />
                </Col>
                <Col sm={24} md={24} lg={17} span={18}>
                    <ChuongReader
                        selectedChuong={chuongSelected}
                        setSelectedChuong={setChuongSelected}
                        page={page}
                        setPage={setPage}
                        totalPages={totalPages}
                        setTotalPages={setTotalPages}
                    />
                </Col>
            </Row>
        </div>
    );
}
