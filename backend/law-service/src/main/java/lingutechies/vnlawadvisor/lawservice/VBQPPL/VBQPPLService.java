package lingutechies.vnlawadvisor.lawservice.VBQPPL;
import lingutechies.vnlawadvisor.lawservice.VBQPPL.DTO.PureVBOPPLProjection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.stream.Collectors;
import java.util.Date;

@Service
@RequiredArgsConstructor
public class VBQPPLService {
    private final VBQPPLRepository vbqpplRepository;

    // public List<VBQPPL> getAllByDemucId(String demucId) {
    //     return vbqpplRepository.findAllByDemucId(demucId);
    // }
    // public List<PureVBOPPLProjection> getAllByDemucId(String demucId) {
    //     return vbqpplRepository.findAllByDemucId(demucId);
    // }
    public VBQPPL getById(String id) {
        return vbqpplRepository.findById(id).orElse(null);
    }
    // public VBQPPL getById(String id) {
    //     return vbqpplRepository.findById(id).orElse(null);
    // }
    public Page<PureVBOPPLProjection> getAllVBQPPL(Pageable pageable) {
        return vbqpplRepository.findAllProjectedBy(pageable);
    }
    public Page<PureVBOPPLProjection> getAllByDemucId(String demucId, Pageable pageable) {
        return vbqpplRepository.findAllByDemucId(demucId, pageable);
    }
    // Tìm kiếm theo từ khóa trong tên văn bản với bộ lọc
    // public Page<PureVBOPPLProjection> searchVBQPPL(String keyword, String loai, String trangThai, String tuNgay, int page, int size) {
    //     return vbqpplRepository.searchVBQPPL(
    //          keyword, loai, trangThai, tuNgay, 
    //          PageRequest.of(page, size, Sort.by("ngayBanHanh").descending())
    //     );
    // }
    // Hàm chuyển đổi String yyyy-MM-dd sang java.util.Date
    private Date parseDate(String dateStr) {
        if (dateStr == null || dateStr.isEmpty()) return null;
        try {
            java.time.LocalDate localDate = java.time.LocalDate.parse(dateStr, java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd"));
            return java.sql.Date.valueOf(localDate);
        } catch (Exception e) {
            System.out.println("[parseDate] Lỗi chuyển đổi: " + dateStr + " - " + e.getMessage());
            return null;
        }
    }

    // Tìm kiếm theo từ khóa trong tên văn bản
    public Page<PureVBOPPLProjection> searchSimple(String keyword, String loai, String trangThai, String tuNgay, int page, int size) {
        System.out.println("[searchSimple] keyword=" + keyword + ", loai=" + loai + ", trangThai=" + trangThai + ", tuNgay=" + tuNgay + ", page=" + page + ", size=" + size);
        Date tuNgayDate = parseDate(tuNgay);
        Pageable pageable = PageRequest.of(page, size, Sort.by("ngayBanHanh").descending());
        return vbqpplRepository.searchSimple(keyword, loai, trangThai, tuNgayDate, pageable);
    }
    // public Page<VBQPPL> searchAdvanced(String keyword, String loai, String trangThai, String ngay, int page, int size) {
    //     System.out.println("[searchAdvanced] keyword=" + keyword + ", loai=" + loai + ", trangThai=" + trangThai + ", ngay=" + ngay + ", page=" + page + ", size=" + size);
    //     Pageable pageable = PageRequest.of(page, size, Sort.by("ngayBanHanh").descending());
    //     if (keyword == null && loai == null && trangThai == null && ngay == null) {
    //         return vbqpplRepository.findAll(pageable);
    //     }
    //     return vbqpplRepository.searchAdvanced(keyword, loai, trangThai, ngay, pageable);
    // }
}