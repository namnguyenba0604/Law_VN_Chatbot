export interface VBQPPLModel {
    id: string;
    noidung: string;
    ten: string;
    trangThai: string;
    ngay: string;
    loai: string;
    soKyHieu: string;
    ngayBanHanh: string;
    demucId: string;
    tenDeMuc: string;
    chudeId: string
}

export interface DeMucModel {
    id: string;
    ten: string;
    stt: number;
    vbqppls: VBQPPLModel[];
}

export interface SelectedDeMuc {
    id: string;
    ten: string;
    stt: number;
    vbqppls: VBQPPLModel[];
}

export interface DieuVBQPPLChuaPDModel {
    id: number;
    noidung: string;
    ten: string;
    loai: string;
    vbpl: {
        id: number;
        ten: string;
        noidung: string;
        loai: string;
    };
}
