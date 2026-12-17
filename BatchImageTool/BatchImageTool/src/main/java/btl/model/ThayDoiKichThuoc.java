package btl.model;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.util.Properties;

/** Thay đổi kích thước ảnh (Resize): vừa khung tối đa (giữ tỉ lệ) hoặc theo phần trăm. */
public class ThayDoiKichThuoc extends BoLocAnh {

    public enum CheDo {
        TOI_DA("Vừa khung Rộng × Cao tối đa (giữ tỉ lệ)"),
        PHAN_TRAM("Theo phần trăm (%)");

        private final String nhan;
        CheDo(String nhan) { this.nhan = nhan; }
        @Override public String toString() { return nhan; }
    }

    private CheDo cheDo = CheDo.TOI_DA;
    private int rong = 1280, cao = 1280, phanTram = 50;

    public ThayDoiKichThuoc() { super("resize", "Thay đổi kích thước"); }

    @Override
    public BufferedImage apDung(BufferedImage anh) {
        int w = anh.getWidth(), h = anh.getHeight();
        double s;
        if (cheDo == CheDo.PHAN_TRAM) {
            s = phanTram / 100.0;
        } else {
            s = Math.min((double) rong / w, (double) cao / h);
            if (s > 1) s = 1;           // không phóng to ảnh nhỏ hơn khung
        }
        int nw = Math.max(1, (int) Math.round(w * s));
        int nh = Math.max(1, (int) Math.round(h * s));
        if (nw == w && nh == h) return anh;
        return doiKichThuoc(anh, nw, nh);
    }

    /** Dùng chung cho cả logo watermark. Thu nhỏ từng nửa để ảnh mịn, không bị răng cưa. */
    public static BufferedImage doiKichThuoc(BufferedImage src, int nw, int nh) {
        BufferedImage cur = src;
        int w = src.getWidth(), h = src.getHeight();
        while (w / 2 >= nw && h / 2 >= nh) {
            w /= 2; h /= 2;
            cur = ve(cur, w, h);
        }
        return ve(cur, nw, nh);
    }

    private static BufferedImage ve(BufferedImage s, int w, int h) {
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.drawImage(s, 0, 0, w, h, null);
        g.dispose();
        return out;
    }

    @Override
    public String moTa() {
        return cheDo == CheDo.PHAN_TRAM ? "Resize " + phanTram + "%" : "Resize ≤ " + rong + "×" + cao;
    }

    @Override
    public void luu(Properties p) {
        super.luu(p);
        dat(p, "cheDo", cheDo.name()); dat(p, "rong", rong); dat(p, "cao", cao); dat(p, "phanTram", phanTram);
    }

    @Override
    public void nap(Properties p) {
        super.nap(p);
        try { cheDo = CheDo.valueOf(lay(p, "cheDo", cheDo.name())); } catch (IllegalArgumentException ignored) { }
        rong = layInt(p, "rong", rong); cao = layInt(p, "cao", cao); phanTram = layInt(p, "phanTram", phanTram);
    }

    public CheDo getCheDo() { return cheDo; }
    public void setCheDo(CheDo cheDo) { this.cheDo = cheDo; }
    public int getRong() { return rong; }
    public void setRong(int rong) { this.rong = Math.max(1, rong); }
    public int getCao() { return cao; }
    public void setCao(int cao) { this.cao = Math.max(1, cao); }
    public int getPhanTram() { return phanTram; }
    public void setPhanTram(int phanTram) { this.phanTram = Math.max(1, Math.min(500, phanTram)); }
}
