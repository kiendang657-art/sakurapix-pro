package btl.model;

import java.awt.Point;

/** 9 vị trí đặt watermark trên ảnh (lưới 3x3). */
public enum ViTri {
    TRAI_TREN("Trên - Trái"), GIUA_TREN("Trên - Giữa"), PHAI_TREN("Trên - Phải"),
    TRAI_GIUA("Giữa - Trái"), GIUA("Chính giữa"), PHAI_GIUA("Giữa - Phải"),
    TRAI_DUOI("Dưới - Trái"), GIUA_DUOI("Dưới - Giữa"), PHAI_DUOI("Dưới - Phải");

    private final String nhan;

    ViTri(String nhan) { this.nhan = nhan; }

    /** Tính toạ độ góc trên-trái của watermark (w x h) trên ảnh (W x H), cách mép 'le' px. */
    public Point toaDo(int W, int H, int w, int h, int le) {
        int cot = ordinal() % 3, hang = ordinal() / 3;
        int x = cot == 0 ? le : (cot == 1 ? (W - w) / 2 : W - w - le);
        int y = hang == 0 ? le : (hang == 1 ? (H - h) / 2 : H - h - le);
        return new Point(Math.max(0, x), Math.max(0, y));
    }

    @Override
    public String toString() { return nhan; }
}
