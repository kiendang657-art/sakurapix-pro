package btl.service;

/** Kết quả xử lý của một ảnh. */
public class KetQuaAnh {
    private final String tenFile;
    private final boolean thanhCong;
    private final String ghiChu;
    private final String kichThuocGoc, kichThuocMoi;
    private final long dungLuongGoc, dungLuongMoi;
    private final int thoiGianMs;

    public KetQuaAnh(String tenFile, boolean thanhCong, String ghiChu, String kichThuocGoc, String kichThuocMoi,
                     long dungLuongGoc, long dungLuongMoi, int thoiGianMs) {
        this.tenFile = tenFile; this.thanhCong = thanhCong; this.ghiChu = ghiChu;
        this.kichThuocGoc = kichThuocGoc; this.kichThuocMoi = kichThuocMoi;
        this.dungLuongGoc = dungLuongGoc; this.dungLuongMoi = dungLuongMoi; this.thoiGianMs = thoiGianMs;
    }

    public String getTenFile() { return tenFile; }
    public boolean isThanhCong() { return thanhCong; }
    public String getGhiChu() { return ghiChu; }
    public String getKichThuocGoc() { return kichThuocGoc; }
    public String getKichThuocMoi() { return kichThuocMoi; }
    public long getDungLuongGoc() { return dungLuongGoc; }
    public long getDungLuongMoi() { return dungLuongMoi; }
    public int getThoiGianMs() { return thoiGianMs; }
}
