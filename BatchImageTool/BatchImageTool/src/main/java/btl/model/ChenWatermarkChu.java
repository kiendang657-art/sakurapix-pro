package btl.model;

import java.awt.AlphaComposite;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.Point;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.util.Properties;

/** Đóng dấu chữ (text watermark) lên ảnh. Cỡ chữ tính theo % chiều rộng ảnh nên ảnh to/nhỏ đều đẹp. */
public class ChenWatermarkChu extends BoLocAnh {

    private String noiDung = "© Bản quyền";
    private int coChu = 5;          // % chiều rộng ảnh
    private int doMo = 60;          // 0..100 (100 = đậm nhất)
    private int mau = 0xFFFFFF;
    private ViTri viTri = ViTri.PHAI_DUOI;

    public ChenWatermarkChu() { super("wmtext", "Đóng dấu chữ"); }

    @Override
    public BufferedImage apDung(BufferedImage anh) {
        BufferedImage out = saoChepARGB(anh);
        if (noiDung == null || noiDung.isBlank()) return out;
        int W = out.getWidth(), H = out.getHeight();
        int co = Math.max(10, W * coChu / 100);

        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g.setFont(new Font(Font.SANS_SERIF, Font.BOLD, co));
        FontMetrics fm = g.getFontMetrics();
        int tw = fm.stringWidth(noiDung), th = fm.getAscent() + fm.getDescent();
        Point p = viTri.toaDo(W, H, tw, th, Math.max(5, W / 50));

        float alpha = Math.max(0, Math.min(100, doMo)) / 100f;
        int bong = Math.max(1, co / 14);
        g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, alpha * 0.6f));
        g.setColor(Color.BLACK);
        g.drawString(noiDung, p.x + bong, p.y + fm.getAscent() + bong);   // bóng đổ giúp chữ dễ đọc
        g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, alpha));
        g.setColor(new Color(mau));
        g.drawString(noiDung, p.x, p.y + fm.getAscent());
        g.dispose();
        return out;
    }

    @Override
    public String moTa() { return "Chữ \"" + noiDung + "\" (" + viTri + ", " + doMo + "%)"; }

    @Override
    public void luu(Properties p) {
        super.luu(p);
        dat(p, "noiDung", noiDung); dat(p, "coChu", coChu); dat(p, "doMo", doMo);
        dat(p, "mau", mau); dat(p, "viTri", viTri.name());
    }

    @Override
    public void nap(Properties p) {
        super.nap(p);
        noiDung = lay(p, "noiDung", noiDung);
        coChu = layInt(p, "coChu", coChu); doMo = layInt(p, "doMo", doMo); mau = layInt(p, "mau", mau);
        try { viTri = ViTri.valueOf(lay(p, "viTri", viTri.name())); } catch (IllegalArgumentException ignored) { }
    }

    public String getNoiDung() { return noiDung; }
    public void setNoiDung(String noiDung) { this.noiDung = noiDung; }
    public int getCoChu() { return coChu; }
    public void setCoChu(int coChu) { this.coChu = Math.max(1, Math.min(50, coChu)); }
    public int getDoMo() { return doMo; }
    public void setDoMo(int doMo) { this.doMo = Math.max(0, Math.min(100, doMo)); }
    public int getMau() { return mau; }
    public void setMau(int mau) { this.mau = mau & 0xFFFFFF; }
    public ViTri getViTri() { return viTri; }
    public void setViTri(ViTri viTri) { this.viTri = viTri; }
}
