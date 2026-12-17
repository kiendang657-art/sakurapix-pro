package btl.service;

/**
 * INTERFACE nhận thông báo tiến độ từ bộ xử lý hàng loạt.
 * Lưu ý: các hàm có thể được gọi từ luồng nền, nên giao diện phải tự chuyển về luồng Swing.
 */
public interface XuLyListener {
    void batDau(int tongSoAnh);
    void xongMotAnh(int daXong, int tongSoAnh, KetQuaAnh ketQua);
    void hoanTat(TongKet tongKet);
}
