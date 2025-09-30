import createHttpClient from '@/utils/createHttpClient';
import { AxiosInstance } from 'axios';
import { VBQPPLModel } from '@/models/VBQPPLModel';

class VBQPPLService {
    private client: AxiosInstance;

    constructor() {
        this.client = createHttpClient('law/api/v1','http://localhost:8080');
    }

    async getAllByDemucId(demucId: string, page = 0, size = 10) {
        return (await this.client.get(`/vbqppl/demuc/${demucId}?page=${page}&size=${size}`)) as any;
    }

    async getById(id: string) {
        return (await this.client.get(`/vbqppl/${id}`)) as any;
    }

    async getAllVBQPPL(page = 0, size = 10) {
        return (await this.client.get(`/vbqppl?page=${page}&size=${size}`)) as any;
    }
    async searchVBQPPL(
        keyword: string,
        page = 0,
        size = 10,
        loai?: string,
        trangThai?: string,
        tuNgay?: string
        ) {
            const params = new URLSearchParams({
             keyword,
             page: page.toString(),
             size: size.toString(),
            });
                if (loai) params.append('loai', loai);
                if (trangThai) params.append('trangThai', trangThai);
                if (tuNgay) params.append('tuNgay', tuNgay);

         return (await this.client.get(`/vbqppl/search?${params.toString()}`)) as any;
    }
    async searchSimple(
        keyword: string,
        page = 0,
        size = 10,
        loai?: string,
        trangThai?: string,
        tuNgay?: string
    ) {
        console.log('searchSimple params:', { keyword, page, size, loai, trangThai, tuNgay });
        const params = new URLSearchParams({
            keyword,
            page: page.toString(),
            size: size.toString(),
        });
        if (loai) params.append('loai', loai);
        if (trangThai) params.append('trangThai', trangThai);
        if (tuNgay) params.append('tuNgay', tuNgay);

        const res = await this.client.get(`/vbqppl/search/simple?${params.toString()}`) as any;
        return res;
    }
    async searchAdvanced(
        keyword: string,
        page = 0,
        size = 10,
        loai?: string,
        trangThai?: string,
        ngay?: string
    ) {
        const params = new URLSearchParams();
        if (keyword) params.append('keyword', keyword);
        params.append('page', page.toString());
        params.append('size', size.toString());
        if (loai) params.append('loai', loai);
        if (trangThai) params.append('trangThai', trangThai);
        if (ngay) params.append('ngay', ngay);
        console.log('[searchAdvanced] Params:', params.toString());
        return await this.client.get(`/vbqppl/search/advanced?${params.toString()}`);
    }
}


export default new VBQPPLService() as VBQPPLService;
