package btl.model;

import java.awt.image.BufferedImage;
import java.util.Properties;

/**
 * LỚP TRỪU TƯỢNG: đại diện cho một "bộ lọc / công cụ xử lý ảnh".
 * Mọi bộ lọc cụ thể (đen trắng, làm mờ, tăng độ sáng, watermark...) đều kế thừa lớp này
 * và bắt buộc phải cài đặt phương thức apDung(...) -> tính ĐA HÌNH (polymorphism).
 */
public abstract class BoLocAnh {

    private final String khoa;   // tiền tố dùng khi lưu preset, ví dụ "blur"
    private final String ten;    // tên hiển thị
    private boolean batLen = false;

    protected BoLocAnh(String khoa, String ten) {
        this.khoa = khoa;
        this.ten = ten;
    }

    /** Xử lý một ảnh và trả về ảnh mới (không làm thay đổi ảnh gốc). */
    public abstract BufferedImage apDung(BufferedImage anh);

    /** Mô tả ngắn gọn bộ lọc kèm tham số, dùng để ghi lịch sử. */
    public abstract String moTa();

    /** Template method: chỉ áp dụng khi bộ lọc đang được bật. */
    public final BufferedImage xuLy(BufferedImage anh) {
        return batLen ? apDung(anh) : anh;
    }

    // ---------- Lưu / nạp cấu hình (preset) ----------
    public void luu(Properties p) {
        p.setProperty(khoa + ".bat", String.valueOf(batLen));
    }

    public void nap(Properties p) {
        batLen = Boolean.parseBoolean(p.getProperty(khoa + ".bat", String.valueOf(batLen)));
    }

    protected String lay(Properties p, String key, String macDinh) {
        return p.getProperty(khoa + "." + key, macDinh);
    }

    protected int layInt(Properties p, String key, int macDinh) {
        try {
            return Integer.parseInt(lay(p, key, String.valueOf(macDinh)).trim());
        } catch (NumberFormatException e) {
            return macDinh;
        }
    }

    protected void dat(Properties p, String key, Object value) {
        p.setProperty(khoa + "." + key, String.valueOf(value));
    }

    // ---------- Tiện ích dùng chung ----------
    protected static int kep(int v) {
        return v < 0 ? 0 : (v > 255 ? 255 : v);
    }

    public static BufferedImage saoChepARGB(BufferedImage src) {
        BufferedImage out = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_INT_ARGB);
        java.awt.Graphics2D g = out.createGraphics();
        g.drawImage(src, 0, 0, null);
        g.dispose();
        return out;
    }

    // ---------- Getter / Setter ----------
    public String getKhoa() { return khoa; }
    public String getTen() { return ten; }
    public boolean isBatLen() { return batLen; }
    public void setBatLen(boolean batLen) { this.batLen = batLen; }

    @Override
    public String toString() { return ten; }
}
