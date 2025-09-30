package lingutechies.vnlawadvisor.lawservice.VBQPPL;

import lingutechies.vnlawadvisor.lawservice.VBQPPL.DTO.PureVBOPPLProjection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.Date;

import java.util.List;

@Repository
public interface VBQPPLRepository extends JpaRepository<VBQPPL, String> {
    //List<PureVBOPPLProjection> findAllByDemucId(String demucId);
    Page<PureVBOPPLProjection> findAllByDemucId(String demucId, Pageable pageable);
    // @Query("SELECT v FROM VBQPPL v WHERE LOWER(v.ten) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(v.soKyHieu) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(v.loai) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    // Page<PureVBOPPLProjection> searchByKeyword(@Param("keyword") String keyword, Pageable pageable);
    @Query("SELECT v FROM VBQPPL v WHERE LOWER(v.ten) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(v.soKyHieu) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<VBQPPL> searchByKeyword(@Param("keyword") String keyword);
    Page<PureVBOPPLProjection> findAllProjectedBy(Pageable pageable);
    // @Query("SELECT v FROM VBQPPL v " +
    //    "WHERE LOWER(v.ten) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
    //    "AND (:loai IS NULL OR v.loai = :loai) " +
    //    "AND (:trangThai IS NULL OR v.trangThai = :trangThai) " +
    //    "AND (:tuNgay IS NULL OR v.ngayBanHanh >= :tuNgay) ")
    // Page<PureVBOPPLProjection> searchVBQPPL(@Param("keyword") String keyword,
    //                       @Param("loai") String loai,
    //                       @Param("trangThai") String trangThai,
    //                       @Param("tuNgay") String tuNgay,
    //                       Pageable pageable);
    @Query("SELECT v.id AS id, v.ten AS ten, v.trangThai AS trangThai, v.ngay AS ngay, v.loai AS loai, v.soKyHieu AS soKyHieu, v.ngayBanHanh AS ngayBanHanh, v.tenDeMuc AS tenDeMuc, v.demucId AS demucId, v.chudeId AS chudeId, v.ngayBanHanhDate AS ngayBanHanhDate " +
           "FROM VBQPPL v " +
           "WHERE (:keyword IS NULL OR " +
           "   (LOWER(v.ten) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "   OR LOWER(v.loai) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "   OR LOWER(v.soKyHieu) LIKE LOWER(CONCAT('%', :keyword, '%'))))     " +
           "AND (:loai IS NULL OR v.loai = :loai) " +
           "AND (:trangThai IS NULL OR v.trangThai = :trangThai) " +
           "AND (:tuNgay IS NULL OR v.ngayBanHanhDate >= :tuNgay) ")
    Page<PureVBOPPLProjection> searchSimple(@Param("keyword") String keyword,
                          @Param("loai") String loai,
                          @Param("trangThai") String trangThai,
                          @Param("tuNgay") Date tuNgay,
                          Pageable pageable);
    // @Query("SELECT v FROM VBQPPL v WHERE " +
    //     "(:keyword IS NULL OR LOWER(v.ten) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
    //     "AND (:loai IS NULL OR v.loai = :loai) " +
    //     "AND (:trangThai IS NULL OR v.trangThai = :trangThai) " +
    //     "AND (:ngay IS NULL OR v.ngay = :ngay)")
    // Page<VBQPPL> searchAdvanced(@Param("keyword") String keyword,
    //                            @Param("loai") String loai,
    //                            @Param("trangThai") String trangThai,
    //                            @Param("ngay") String ngay,
    //                            Pageable pageable);
}
