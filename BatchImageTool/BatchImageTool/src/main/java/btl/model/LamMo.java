package btl.model;

import java.awt.image.BufferedImage;
import java.util.Properties;

/** Làm mờ ảnh bằng Box Blur tách trục (nhanh, độ phức tạp O(n) không phụ thuộc bán kính). */
public class LamMo extends BoLocAnh {

    private int banKinh = 3;   // 1..30

    public LamMo() { super("blur", "Làm mờ"); }

    @Override
    public BufferedImage apDung(BufferedImage anh) {
        int w = anh.getWidth(), h = anh.getHeight();
        int[] a = anh.getRGB(0, 0, w, h, null, 0, w);
        int[] b = new int[a.length];
        // 2 lần lặp (ngang + dọc) cho kết quả mịn gần giống Gaussian
        for (int lan = 0; lan < 2; lan++) {
            lamMoMotTruc(a, b, w, h, banKinh, true);
            lamMoMotTruc(b, a, w, h, banKinh, false);
        }
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        out.setRGB(0, 0, w, h, a, 0, w);
        return out;
    }

    private static void lamMoMotTruc(int[] src, int[] dst, int w, int h, int r, boolean ngang) {
        int soDong = ngang ? h : w;
        int dai = ngang ? w : h;
        int buoc = ngang ? 1 : w;
        int cuaSo = 2 * r + 1;
        for (int d = 0; d < soDong; d++) {
            int dau = ngang ? d * w : d;
            long sa = 0, sr = 0, sg = 0, sb = 0;
            for (int i = -r; i <= r; i++) {
                int p = src[dau + kepChiSo(i, dai) * buoc];
                sa += p >>> 24; sr += (p >> 16) & 255; sg += (p >> 8) & 255; sb += p & 255;
            }
            for (int i = 0; i < dai; i++) {
                dst[dau + i * buoc] = ((int) (sa / cuaSo) << 24) | ((int) (sr / cuaSo) << 16)
                        | ((int) (sg / cuaSo) << 8) | (int) (sb / cuaSo);
                int ra = src[dau + kepChiSo(i - r, dai) * buoc];
                int vao = src[dau + kepChiSo(i + r + 1, dai) * buoc];
                sa += (vao >>> 24) - (ra >>> 24);
                sr += ((vao >> 16) & 255) - ((ra >> 16) & 255);
                sg += ((vao >> 8) & 255) - ((ra >> 8) & 255);
                sb += (vao & 255) - (ra & 255);
            }
        }
    }

    private static int kepChiSo(int i, int dai) {
        return i < 0 ? 0 : (i >= dai ? dai - 1 : i);
    }

    @Override
    public String moTa() { return "Làm mờ (bán kính " + banKinh + ")"; }

    @Override
    public void luu(Properties p) { super.luu(p); dat(p, "banKinh", banKinh); }

    @Override
    public void nap(Properties p) { super.nap(p); banKinh = layInt(p, "banKinh", banKinh); }

    public int getBanKinh() { return banKinh; }
    public void setBanKinh(int banKinh) { this.banKinh = Math.max(1, Math.min(30, banKinh)); }
}
