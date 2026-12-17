package btl.ui;

import btl.dao.KetNoiCSDL;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.GradientPaint;
import java.awt.RenderingHints;
import javax.swing.ImageIcon;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JTabbedPane;
import javax.swing.SwingWorker;
import javax.swing.border.EmptyBorder;

/** Nội dung chính của cửa sổ: thanh tiêu đề + trạng thái MySQL + 2 tab. */
public class MainPanel extends JPanel {

    private final TabXuLy tabXuLy = new TabXuLy();
    private final TabLichSu tabLichSu = new TabLichSu();
    private final JLabel lbCsdl = new JLabel();
    private final UiUtil.Nut btnKetNoiLai = UiUtil.Nut.chinh("Kết nối lại");
    private String loiCsdl = "";

    public MainPanel(boolean tuKetNoiCsdl) {
        setLayout(new BorderLayout());
        setBackground(UiUtil.NEN);

        add(taoThanhTieuDe(), BorderLayout.NORTH);

        JTabbedPane tabs = new JTabbedPane();
        tabs.setFont(UiUtil.FONT_DAM);
        tabs.addTab("  Xử lý ảnh hàng loạt  ", tabXuLy);
        tabs.addTab("  Lịch sử (MySQL)  ", tabLichSu);
        add(tabs, BorderLayout.CENTER);

        tabXuLy.setKhiLuuLichSuXong(tabLichSu::lamMoi);
        btnKetNoiLai.addActionListener(e -> khoiTaoCsdl());
        datTrangThaiCsdl(false, "Đang kết nối MySQL...");
        if (tuKetNoiCsdl) khoiTaoCsdl();
    }

    private JPanel taoThanhTieuDe() {
        JPanel p = new JPanel(new BorderLayout()) {
            @Override protected void paintComponent(Graphics g0) {
                Graphics2D g = (Graphics2D) g0.create();
                g.setPaint(new GradientPaint(0, 0, new Color(0x0F2A4A), getWidth(), 0, new Color(0x1D4ED8)));
                g.fillRect(0, 0, getWidth(), getHeight());
                g.dispose();
            }
        };
        p.setBorder(new EmptyBorder(12, 18, 12, 18));
        p.setPreferredSize(new Dimension(100, 66));

        JLabel logo = new JLabel(new ImageIcon(UiUtil.bieuTuong(38)));
        JLabel tieuDe = new JLabel("<html><span style=\"font-size:16px;font-weight:bold;color:white\">Batch Image Tool</span><br>"
                + "<span style=\"font-size:11px;color:#BFD3F2\">Resize · Lọc ảnh · Đóng dấu chữ & logo — xử lý hàng loạt</span></html>");
        JPanel trai = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
        trai.setOpaque(false);
        trai.add(logo);
        trai.add(tieuDe);

        JPanel phai = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 6));
        phai.setOpaque(false);
        lbCsdl.setFont(UiUtil.FONT_DAM);
        btnKetNoiLai.setBorder(new EmptyBorder(5, 12, 5, 12));
        phai.add(lbCsdl);
        phai.add(btnKetNoiLai);

        p.add(trai, BorderLayout.WEST);
        p.add(phai, BorderLayout.EAST);
        return p;
    }

    /** Kết nối MySQL ở luồng nền: tạo CSDL + bảng nếu chưa có. */
    public void khoiTaoCsdl() {
        datTrangThaiCsdl(false, "Đang kết nối MySQL...");
        new SwingWorker<Void, Void>() {
            @Override protected Void doInBackground() throws Exception {
                KetNoiCSDL.khoiTao();
                return null;
            }
            @Override protected void done() {
                try {
                    get();
                    datTrangThaiCsdl(true, "");
                    tabXuLy.napDanhSachPreset();
                    tabLichSu.lamMoi();
                } catch (Exception e) {
                    Throwable c = e.getCause() != null ? e.getCause() : e;
                    String msg = KetNoiCSDL.giaiThichLoi(c);
                    datTrangThaiCsdl(false, msg);
                    JOptionPane.showMessageDialog(MainPanel.this,
                            msg + "\n\n(Chương trình vẫn dùng được để xử lý ảnh, chỉ không lưu lịch sử và preset.)",
                            "Chưa kết nối được MySQL", JOptionPane.WARNING_MESSAGE);
                }
            }
        }.execute();
    }

    public void datTrangThaiCsdl(boolean ok, String thongBao) {
        loiCsdl = thongBao;
        if (ok) {
            lbCsdl.setText("●  MySQL: đã kết nối (" + KetNoiCSDL.tenCSDL() + ")");
            lbCsdl.setForeground(new Color(0x86EFAC));
        } else if (thongBao.startsWith("Đang")) {
            lbCsdl.setText("●  " + thongBao);
            lbCsdl.setForeground(new Color(0xFDE68A));
        } else {
            lbCsdl.setText("●  MySQL: chưa kết nối");
            lbCsdl.setForeground(new Color(0xFCA5A5));
        }
        lbCsdl.setToolTipText(thongBao.isEmpty() ? null : thongBao);
        btnKetNoiLai.setVisible(!ok && !thongBao.startsWith("Đang"));
    }

    public TabXuLy getTabXuLy() { return tabXuLy; }
    public TabLichSu getTabLichSu() { return tabLichSu; }
    public String getLoiCsdl() { return loiCsdl; }
}
