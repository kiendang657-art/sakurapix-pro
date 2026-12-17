package btl.ui;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Component;
import java.awt.Container;
import java.awt.Cursor;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.GridBagConstraints;
import java.awt.GridBagLayout;
import java.awt.Insets;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JComponent;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JSlider;
import javax.swing.JSpinner;
import javax.swing.SpinnerNumberModel;
import javax.swing.UIManager;
import javax.swing.border.EmptyBorder;
import javax.swing.border.LineBorder;

/** Màu sắc, font và các thành phần giao diện dùng chung. */
public final class UiUtil {

    public static final Color NEN = new Color(0xF3F5F9);
    public static final Color THE = Color.WHITE;
    public static final Color VIEN = new Color(0xDAE1EB);
    public static final Color CHINH = new Color(0x2563EB);
    public static final Color XANH_DAM = new Color(0x12294A);
    public static final Color CHU_PHU = new Color(0x64748B);
    public static final Color XANH_LA = new Color(0x15803D);
    public static final Color DO = new Color(0xDC2626);
    public static final Color CAM = new Color(0xD97706);

    public static final Font FONT = new Font("Segoe UI", Font.PLAIN, 13);
    public static final Font FONT_DAM = new Font("Segoe UI", Font.BOLD, 13);
    public static final Font FONT_TO = new Font("Segoe UI", Font.BOLD, 20);

    private UiUtil() { }

    /** Cài giao diện Nimbus và đổi tông màu sang xanh navy cho hiện đại. */
    public static void caiGiaoDien() {
        try {
            UIManager.put("nimbusBase", new Color(0x1E3A5F));
            UIManager.put("nimbusBlueGrey", new Color(0x8FA1BA));
            UIManager.put("nimbusFocus", CHINH);
            UIManager.put("nimbusOrange", CHINH);          // màu thanh tiến độ
            UIManager.put("nimbusSelectionBackground", CHINH);
            UIManager.put("control", NEN);
            UIManager.put("defaultFont", FONT);
            for (UIManager.LookAndFeelInfo info : UIManager.getInstalledLookAndFeels()) {
                if ("Nimbus".equals(info.getName())) {
                    UIManager.setLookAndFeel(info.getClassName());
                    break;
                }
            }
        } catch (Exception ignored) {
            // dùng giao diện mặc định nếu Nimbus không có
        }
    }

    /** Nút bo tròn tự vẽ (Nimbus bỏ qua màu nền của JButton nên phải tự vẽ). */
    public static class Nut extends JButton {
        private final Color nen;

        public Nut(String chu, Color nen, Color mauChu) {
            super(chu);
            this.nen = nen;
            setContentAreaFilled(false);
            setFocusPainted(false);
            setOpaque(false);
            setForeground(mauChu);
            setFont(FONT_DAM);
            setBorder(new EmptyBorder(8, 16, 8, 16));
            setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        }

        public static Nut chinh(String chu) { return new Nut(chu, CHINH, Color.WHITE); }
        public static Nut phu(String chu) { return new Nut(chu, new Color(0xE2E8F0), new Color(0x1E293B)); }
        public static Nut nguyHiem(String chu) { return new Nut(chu, DO, Color.WHITE); }

        @Override
        protected void paintComponent(Graphics g0) {
            Graphics2D g = (Graphics2D) g0.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            Color c = nen;
            if (!isEnabled()) c = new Color(0xCBD5E1);
            else if (getModel().isPressed()) c = nen.darker();
            else if (getModel().isRollover()) c = blend(nen, Color.WHITE, 0.12f);
            g.setColor(c);
            g.fillRoundRect(0, 0, getWidth(), getHeight(), 10, 10);
            g.dispose();
            super.paintComponent(g0);
        }
    }

    public static Color blend(Color a, Color b, float t) {
        return new Color(Math.round(a.getRed() + (b.getRed() - a.getRed()) * t),
                Math.round(a.getGreen() + (b.getGreen() - a.getGreen()) * t),
                Math.round(a.getBlue() + (b.getBlue() - a.getBlue()) * t));
    }

    /** Thẻ (card) trắng bo viền, có tiêu đề, bên trong xếp theo hàng "nhãn - ô nhập". */
    public static class The extends JPanel {
        private int hang = 0;

        public The(String tieuDe) {
            super(new GridBagLayout());
            setBackground(THE);
            setBorder(BorderFactory.createCompoundBorder(new LineBorder(VIEN, 1, true), new EmptyBorder(10, 12, 12, 12)));
            if (tieuDe != null) {
                JLabel l = new JLabel(tieuDe);
                l.setFont(FONT_DAM);
                l.setForeground(XANH_DAM);
                GridBagConstraints c = new GridBagConstraints();
                c.gridx = 0; c.gridy = hang++; c.gridwidth = 2; c.anchor = GridBagConstraints.WEST;
                c.insets = new Insets(0, 0, 8, 0);
                add(l, c);
            }
        }

        public void them(String nhan, JComponent o) {
            GridBagConstraints c = new GridBagConstraints();
            c.gridy = hang++; c.insets = new Insets(3, 0, 3, 8); c.anchor = GridBagConstraints.WEST;
            if (nhan == null) {
                c.gridx = 0; c.gridwidth = 2; c.weightx = 1; c.fill = GridBagConstraints.HORIZONTAL;
                c.insets = new Insets(3, 0, 3, 0);
                add(o, c);
                return;
            }
            JLabel l = new JLabel(nhan);
            l.setForeground(new Color(0x334155));
            c.gridx = 0; c.weightx = 0;
            add(l, c);
            c.gridx = 1; c.weightx = 1; c.fill = GridBagConstraints.HORIZONTAL; c.insets = new Insets(3, 0, 3, 0);
            add(o, c);
        }

        @Override
        public Dimension getMaximumSize() {
            return new Dimension(Integer.MAX_VALUE, getPreferredSize().height);
        }
    }

    /** Thanh trượt kèm nhãn hiển thị giá trị hiện tại. */
    public static JPanel sliderCoNhan(JSlider s, String donVi) {
        JPanel p = new JPanel(new java.awt.BorderLayout(6, 0));
        p.setOpaque(false);
        JLabel v = new JLabel();
        v.setPreferredSize(new Dimension(52, 20));
        v.setHorizontalAlignment(JLabel.RIGHT);
        v.setFont(FONT_DAM);
        v.setForeground(CHINH);
        Runnable capNhat = () -> v.setText(s.getValue() + donVi);
        s.addChangeListener(e -> capNhat.run());
        capNhat.run();
        s.setOpaque(false);
        p.add(s, java.awt.BorderLayout.CENTER);
        p.add(v, java.awt.BorderLayout.EAST);
        return p;
    }

    public static JSpinner spinner(int val, int min, int max, int step) {
        return new JSpinner(new SpinnerNumberModel(val, min, max, step));
    }

    public static void batTatDeQuy(Component c, boolean bat) {
        c.setEnabled(bat);
        if (c instanceof Container) {
            for (Component con : ((Container) c).getComponents()) batTatDeQuy(con, bat);
        }
    }

    public static String dungLuong(long b) {
        if (b < 1024) return b + " B";
        double kb = b / 1024.0;
        if (kb < 1024) return String.format("%.0f KB", kb);
        return String.format("%.2f MB", kb / 1024.0);
    }

    /** Biểu tượng ứng dụng vẽ bằng code (không cần file ảnh). */
    public static BufferedImage bieuTuong(int size) {
        BufferedImage im = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = im.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setPaint(new GradientPaint(0, 0, new Color(0x3B82F6), size, size, new Color(0x1E3A8A)));
        g.fillRoundRect(0, 0, size, size, size / 4, size / 4);
        g.setColor(new Color(255, 255, 255, 235));
        int[] xs = {size / 8, size * 3 / 8, size / 2, size * 5 / 8, size * 7 / 8};
        int[] ys = {size * 3 / 4, size / 3, size / 2, size * 2 / 5, size * 3 / 4};
        g.fillPolygon(xs, ys, 5);
        g.fillOval(size * 11 / 16, size / 6, size / 6, size / 6);
        g.setStroke(new BasicStroke(Math.max(1f, size / 28f)));
        g.dispose();
        return im;
    }
}
