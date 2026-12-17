package btl.model;

import java.awt.image.BufferedImage;
import java.util.Properties;

/** Tăng / giảm độ sáng của ảnh. mucDo từ -100 (tối) đến +100 (sáng). */
public class TangDoSang extends BoLocAnh {

    private int mucDo = 20;

    public TangDoSang() { super("bright", "Tăng độ sáng"); }

    @Override
    public BufferedImage apDung(BufferedImage anh) {
        int w = anh.getWidth(), h = anh.getHeight();
        int delta = Math.round(mucDo * 2.55f);
        int[] lut = new int[256];                       // bảng tra cứu cho nhanh
        for (int i = 0; i < 256; i++) lut[i] = kep(i + delta);

        int[] px = anh.getRGB(0, 0, w, h, null, 0, w);
        for (int i = 0; i < px.length; i++) {
            int p = px[i];
            px[i] = (p & 0xFF000000) | (lut[(p >> 16) & 255] << 16) | (lut[(p >> 8) & 255] << 8) | lut[p & 255];
        }
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        out.setRGB(0, 0, w, h, px, 0, w);
        return out;
    }

    @Override
    public String moTa() { return "Độ sáng " + (mucDo >= 0 ? "+" : "") + mucDo; }

    @Override
    public void luu(Properties p) { super.luu(p); dat(p, "mucDo", mucDo); }

    @Override
    public void nap(Properties p) { super.nap(p); mucDo = layInt(p, "mucDo", mucDo); }

    public int getMucDo() { return mucDo; }
    public void setMucDo(int mucDo) { this.mucDo = Math.max(-100, Math.min(100, mucDo)); }
}
