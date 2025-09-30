package lingutechies.vnlawadvisor.lawservice.VBQPPL;

import lingutechies.vnlawadvisor.lawservice.VBQPPL.DTO.PureVBOPPLProjection;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import java.util.List;

@RestController
@RequestMapping("/api/v1/vbqppl")
@RequiredArgsConstructor
public class VBQPPLController {
    private final VBQPPLService vbqpplService;

    // @GetMapping("/demuc/{demucId}")
    // public List<VBQPPL> getAllByDemucId(@PathVariable String demucId) {
    //     return vbqpplService.getAllByDemucId(demucId);
    // }
    @GetMapping("/demuc/{demucId}")
    public Page<PureVBOPPLProjection> getAllByDemucId(
        @PathVariable String demucId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        return vbqpplService.getAllByDemucId(demucId, pageable);
    }
    
    @GetMapping("/{id}")
    public VBQPPL getById(@PathVariable String id) {
        return vbqpplService.getById(id);
    }
//     @GetMapping("/ItemID={id}")
//     public VBQPPL getById(@PathVariable String id) {
//         return vbqpplService.getById(id);
// }
    // @GetMapping("/demuc/{demucId}/page")
    // public Page<VBQPPL> getAllByDemucIdWithPagination(
    //         @PathVariable String demucId,
    //         @RequestParam(defaultValue = "0") int page,
    //         @RequestParam(defaultValue = "10") int size) {
    //     return vbqpplService.getAllByDemucId(demucId, PageRequest.of(page, size));
    // }

    @GetMapping("")
    public Page<PureVBOPPLProjection> getAllVBQPPL(
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "10") int size
    ) {
       Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
     return vbqpplService.getAllVBQPPL(pageable);
    }
    // @GetMapping("/search")
    // public ResponseEntity<Page<PureVBOPPLProjection>> searchVBQPPL(
    //   @RequestParam String keyword,
    //   @RequestParam int page,
    //   @RequestParam int size,
    //   @RequestParam(required = false) String loai,
    //   @RequestParam(required = false) String trangThai,
    //   @RequestParam(required = false) String tuNgay
    // ) {
    //    Page<PureVBOPPLProjection> result = vbqpplService.searchVBQPPL(keyword, loai, trangThai, tuNgay, page, size);
    //    return ResponseEntity.ok(result);
    // }

    @GetMapping("/search/simple")
    public ResponseEntity<Page<PureVBOPPLProjection>> searchSimple(
        @RequestParam String keyword,
        @RequestParam(required = false) String loai,
        @RequestParam(required = false) String trangThai,
        @RequestParam(required = false) String tuNgay,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size
    ) {
        Page<PureVBOPPLProjection> result = vbqpplService.searchSimple(keyword, loai, trangThai, tuNgay, page, size);
        return ResponseEntity.ok(result);
    }

    // @GetMapping("/search/advanced")
    // public ResponseEntity<Page<VBQPPL>> searchAdvanced(
    //     @RequestParam(required = false) String keyword,
    //     @RequestParam(required = false) String loai,
    //     @RequestParam(required = false) String trangThai,
    //     @RequestParam(required = false) String ngay,
    //     @RequestParam(defaultValue = "0") int page,
    //     @RequestParam(defaultValue = "10") int size
    // ) {
    //     Page<VBQPPL> result = vbqpplService.searchAdvanced(keyword, loai, trangThai, ngay, page, size);
    //     System.out.println("[Controller] Số lượng kết quả trả về: " + result.getNumberOfElements() + "/" + result.getTotalElements());
    //     return ResponseEntity.ok(result);
    // }

}
