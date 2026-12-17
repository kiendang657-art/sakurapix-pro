package btl.model;

import java.awt.AlphaComposite;
import java.awt.Graphics2D;
import java.awt.Point;
import java.awt.image.BufferedImage;
import java.io.File;
import java.util.Properties;
import javax.imageio.ImageIO;

/** Đóng dấu logo (ảnh PNG trong suốt) lên ảnh. Logo tự co theo % chiều rộng ảnh. */
public class ChenWatermarkLogo extends BoLocAnh {

    private String duongDan = "";
    private BufferedImage logo;     // nạp 1 lần, dùng lại cho mọi ảnh
    private int tiLe = 20;          // % chiều rộng ảnh
    private int doMo = 70;
    private ViTri viTri = ViTri.PHAI_DUOI;

    public ChenWatermarkLogo() { super("wmlogo", "Đóng dấu logo"); }

    @Override
    public BufferedImage apDung(BufferedImage anh) {
        if (logo == null) throw new IllegalStateException("Chưa chọn file logo hợp lệ");
        BufferedImage out = saoChepARGB(anh);
        int W = out.getWidth(), H = out.getHeight();
        int lw = Math.max(1, W * tiLe / 100);
        int lh = Math.max(1, (int) Math.round((double) logo.getHeight() * lw / logo.getWidth()));
        BufferedImage lg = ThayDoiKichThuoc.doiKichThuoc(logo, lw, lh);
        Point p = viTri.toaDo(W, H, lw, lh, Math.max(5, W / 50));

        Graphics2D g = out.createGraphics();
        g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER,
                Math.max(0, Math.min(100, doMo)) / 100f));
        g.drawImage(lg, p.x, p.y, null);
        g.dispose();
        return out;
    }

    @Override
    public String moTa() {
        String ten = duongDan.isEmpty() ? "?" : new File(duongDan).getName();
        return "Logo " + ten + " (" + viTri + ", " + doMo + "%)";
    }

    /** Đặt đường dẫn logo và nạp ảnh. Trả về true nếu đọc được. */
    public boolean datLogo(String duongDan) {
        this.duongDan = duongDan == null ? "" : duongDan;
        this.logo = null;
        if (this.duongDan.isEmpty()) return false;
        try {
            this.logo = ImageIO.read(new File(this.duongDan));
        } catch (Exception e) {
            this.logo = null;
        }
        return logo != null;
    }

    @Override
    public void luu(Properties p) {
        super.luu(p);
        dat(p, "duongDan", duongDan); dat(p, "tiLe", tiLe); dat(p, "doMo", doMo); dat(p, "viTri", viTri.name());
    }

    @Override
    public void nap(Properties p) {
        super.nap(p);
        datLogo(lay(p, "duongDan", duongDan));
        tiLe = layInt(p, "tiLe", tiLe); doMo = layInt(p, "doMo", doMo);
        try { viTri = ViTri.valueOf(lay(p, "viTri", viTri.name())); } catch (IllegalArgumentException ignored) { }
    }

    public boolean coLogo() { return logo != null; }
    public String getDuongDan() { return duongDan; }
    public int getTiLe() { return tiLe; }
    public void setTiLe(int tiLe) { this.tiLe = Math.max(1, Math.min(100, tiLe)); }
    public int getDoMo() { return doMo; }
    public void setDoMo(int doMo) { this.doMo = Math.max(0, Math.min(100, doMo)); }
    public ViTri getViTri() { return viTri; }
    public void setViTri(ViTri viTri) { this.viTri = viTri; }
}
