package btl.model;

import java.awt.image.BufferedImage;

/** Chuyển ảnh màu sang ảnh đen trắng (thang xám) theo công thức độ chói. */
public class LocDenTrang extends BoLocAnh {

    public LocDenTrang() { super("gray", "Lọc đen trắng"); }

    @Override
    public BufferedImage apDung(BufferedImage anh) {
        int w = anh.getWidth(), h = anh.getHeight();
        int[] px = anh.getRGB(0, 0, w, h, null, 0, w);
        for (int i = 0; i < px.length; i++) {
            int p = px[i];
            int a = p >>> 24, r = (p >> 16) & 255, g = (p >> 8) & 255, b = p & 255;
            int y = (int) Math.round(0.299 * r + 0.587 * g + 0.114 * b);
            px[i] = (a << 24) | (y << 16) | (y << 8) | y;
        }
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        out.setRGB(0, 0, w, h, px, 0, w);
        return out;
    }

    @Override
    public String moTa() { return "Đen trắng"; }
}
