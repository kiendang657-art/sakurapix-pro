package btl.model;

import java.sql.Timestamp;

/** Một lần xử lý hàng loạt (tương ứng 1 dòng bảng lich_su_xu_ly). */
public class LichSu {
    private int id;
    private Timestamp thoiGian;
    private String nguon, dich, cauHinh;
    private int tong, thanhCong, loi;
    private long thoiGianMs;

    public LichSu() { }

    public LichSu(String nguon, String dich, String cauHinh, int tong, int thanhCong, int loi, long thoiGianMs) {
        this.nguon = nguon; this.dich = dich; this.cauHinh = cauHinh;
        this.tong = tong; this.thanhCong = thanhCong; this.loi = loi; this.thoiGianMs = thoiGianMs;
    }

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public Timestamp getThoiGian() { return thoiGian; }
    public void setThoiGian(Timestamp thoiGian) { this.thoiGian = thoiGian; }
    public String getNguon() { return nguon; }
    public String getDich() { return dich; }
    public String getCauHinh() { return cauHinh; }
    public void setCauHinh(String cauHinh) { this.cauHinh = cauHinh; }
    public void setNguon(String nguon) { this.nguon = nguon; }
    public void setDich(String dich) { this.dich = dich; }
    public int getTong() { return tong; }
    public void setTong(int tong) { this.tong = tong; }
    public int getThanhCong() { return thanhCong; }
    public void setThanhCong(int thanhCong) { this.thanhCong = thanhCong; }
    public int getLoi() { return loi; }
    public void setLoi(int loi) { this.loi = loi; }
    public long getThoiGianMs() { return thoiGianMs; }
    public void setThoiGianMs(long thoiGianMs) { this.thoiGianMs = thoiGianMs; }
}
