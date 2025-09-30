package lingutechies.vnlawadvisor.lawservice.VBQPPL;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.Date;

@Data
@Entity
@Table(name = "vbqppl")
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class VBQPPL {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String noidung;

    @Column(nullable = false)
    private String ten;

    @Column(name = "trang_thai", nullable = false)
    private String trangThai;
    
    @Column(name = "ngay", nullable = false)
    private String ngay;

    @Column(nullable = false)
    private String loai;

    @Column(name = "so_ky_hieu", nullable = false)
    private String soKyHieu;

    @Column(name = "ngay_ban_hanh", nullable = false)
    private String ngayBanHanh;

    @Column(name = "demuc_id", nullable = false)
    private String demucId;

    @Column(name = "ngay_tmp")
    @Temporal(TemporalType.DATE) // Nếu dùng java.util.Date
    private Date ngayBanHanhDate;

    @Column(name = "ten_de_muc", nullable = false)
    private String tenDeMuc;

    @Column(name = "chude_id", nullable = false)
    private String chudeId;
}
