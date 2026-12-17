package btl.service;

/** Thống kê sau khi chạy xong một lô ảnh. */
public class TongKet {
    private final int tong, thanhCong, loi;
    private final long thoiGianMs;
    private final boolean biHuy;

    public TongKet(int tong, int thanhCong, int loi, long thoiGianMs, boolean biHuy) {
        this.tong = tong; this.thanhCong = thanhCong; this.loi = loi;
        this.thoiGianMs = thoiGianMs; this.biHuy = biHuy;
    }

    public int getTong() { return tong; }
    public int getThanhCong() { return thanhCong; }
    public int getLoi() { return loi; }
    public long getThoiGianMs() { return thoiGianMs; }
    public boolean isBiHuy() { return biHuy; }
}
