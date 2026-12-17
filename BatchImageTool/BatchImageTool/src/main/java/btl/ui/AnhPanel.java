package btl.ui;

import btl.model.ThayDoiKichThuoc;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.FontMetrics;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import javax.swing.JPanel;

/** Khung hiển thị một ảnh, tự co vừa khung và giữ tỉ lệ. Có nhãn tiêu đề ở góc trên. */
public class AnhPanel extends JPanel {

    private final String tieuDe;
    private String goiY = "Chưa có ảnh";
    private BufferedImage anh;           // bản thu nhỏ để vẽ cho nhanh
    private String kichThuoc = "";

    public AnhPanel(String tieuDe) {
        this.tieuDe = tieuDe;
        setOpaque(false);
        setPreferredSize(new Dimension(300, 240));
    }

    public void setGoiY(String goiY) {
        this.goiY = goiY;
        repaint();
    }

    public void setAnh(BufferedImage a) {
        if (a == null) {
            anh = null;
            kichThuoc = "";
        } else {
            kichThuoc = a.getWidth() + " × " + a.getHeight() + " px";
            int max = 1400;
            if (a.getWidth() > max || a.getHeight() > max) {
                double s = Math.min((double) max / a.getWidth(), (double) max / a.getHeight());
                a = ThayDoiKichThuoc.doiKichThuoc(a, Math.max(1, (int) (a.getWidth() * s)),
                        Math.max(1, (int) (a.getHeight() * s)));
            }
            anh = a;
        }
        repaint();
    }

    @Override
    protected void paintComponent(Graphics g0) {
        Graphics2D g = (Graphics2D) g0.create();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        int W = getWidth(), H = getHeight();

        // nền ô caro nhẹ để nhìn thấy vùng trong suốt
        g.setColor(new Color(0xEEF2F7));
        g.fillRoundRect(0, 0, W, H, 12, 12);
        g.setClip(new java.awt.geom.RoundRectangle2D.Float(0, 0, W, H, 12, 12));
        g.setColor(new Color(0xE3E9F1));
        for (int y = 0; y < H; y += 12)
            for (int x = ((y / 12) % 2) * 12; x < W; x += 24) g.fillRect(x, y, 12, 12);

        if (anh != null) {
            int pad = 10;
            double s = Math.min((double) (W - 2 * pad) / anh.getWidth(), (double) (H - 2 * pad) / anh.getHeight());
            int w = Math.max(1, (int) (anh.getWidth() * s)), h = Math.max(1, (int) (anh.getHeight() * s));
            int x = (W - w) / 2, y = (H - h) / 2;
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setColor(new Color(0, 0, 0, 30));
            g.fillRect(x + 2, y + 3, w, h);
            g.drawImage(anh, x, y, w, h, null);
        } else {
            g.setFont(UiUtil.FONT);
            g.setColor(UiUtil.CHU_PHU);
            FontMetrics fm = g.getFontMetrics();
            g.drawString(goiY, (W - fm.stringWidth(goiY)) / 2, H / 2);
        }
        g.setClip(null);

        // nhãn tiêu đề (chip) góc trái trên
        g.setFont(UiUtil.FONT_DAM);
        FontMetrics fm = g.getFontMetrics();
        String nhan = kichThuoc.isEmpty() ? tieuDe : tieuDe + "  ·  " + kichThuoc;
        int cw = fm.stringWidth(nhan) + 20;
        g.setColor(new Color(0x12294A));
        g.fillRoundRect(8, 8, cw, 24, 12, 12);
        g.setColor(Color.WHITE);
        g.drawString(nhan, 18, 8 + 16);

        g.setColor(UiUtil.VIEN);
        g.drawRoundRect(0, 0, W - 1, H - 1, 12, 12);
        g.dispose();
    }
}
