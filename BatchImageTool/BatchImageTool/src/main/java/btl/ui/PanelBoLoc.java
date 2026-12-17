package btl.ui;

import btl.model.BoLocAnh;
import btl.model.ChenWatermarkChu;
import btl.model.ChenWatermarkLogo;
import btl.model.LamMo;
import btl.model.LocDenTrang;
import btl.model.TangDoSang;
import btl.model.ThayDoiKichThuoc;
import btl.model.ViTri;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Graphics;
import java.io.File;
import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JCheckBox;
import javax.swing.JColorChooser;
import javax.swing.JComboBox;
import javax.swing.JFileChooser;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JSlider;
import javax.swing.JSpinner;
import javax.swing.JTextField;
import javax.swing.SwingUtilities;
import javax.swing.border.EmptyBorder;
import javax.swing.border.LineBorder;
import javax.swing.filechooser.FileNameExtensionFilter;

/**
 * Panel cấu hình cho MỘT bộ lọc: hộp tick để bật/tắt + các tham số riêng.
 * Mỗi bộ lọc có một lớp con riêng (PanelResize, PanelLamMo, ...).
 */
public abstract class PanelBoLoc extends JPanel {

    protected final BoLocAnh boLoc;
    protected final JCheckBox chkBat = new JCheckBox();
    private final UiUtil.The than = new UiUtil.The(null);
    private boolean coThamSo = true;

    protected PanelBoLoc(BoLocAnh boLoc, String moTa) {
        this.boLoc = boLoc;
        setLayout(new BorderLayout());
        setBackground(UiUtil.THE);
        setBorder(BorderFactory.createCompoundBorder(new LineBorder(UiUtil.VIEN, 1, true), new EmptyBorder(8, 12, 8, 12)));

        chkBat.setText(boLoc.getTen());
        chkBat.setFont(UiUtil.FONT_DAM);
        chkBat.setForeground(UiUtil.XANH_DAM);
        chkBat.setOpaque(false);
        JLabel lb = new JLabel(moTa);
        lb.setForeground(UiUtil.CHU_PHU);
        lb.setBorder(new EmptyBorder(0, 24, 0, 0));
        JPanel dau = new JPanel(new BorderLayout());
        dau.setOpaque(false);
        dau.add(chkBat, BorderLayout.NORTH);
        dau.add(lb, BorderLayout.CENTER);

        than.setBorder(new EmptyBorder(6, 24, 0, 0));
        add(dau, BorderLayout.NORTH);
        add(than, BorderLayout.CENTER);
        chkBat.addActionListener(e -> capNhat());
    }

    /** Lớp con gọi trong constructor để thêm một dòng tham số. */
    protected void them(String nhan, javax.swing.JComponent o) { than.them(nhan, o); }

    protected void khongCoThamSo() { coThamSo = false; }

    public final void ghiRaUi() {
        chkBat.setSelected(boLoc.isBatLen());
        ghiThamSoRaUi();
        capNhat();
    }

    public final void docTuUi() {
        boLoc.setBatLen(chkBat.isSelected());
        docThamSo();
    }

    protected void capNhat() {
        boolean bat = chkBat.isSelected();
        than.setVisible(bat && coThamSo);
        UiUtil.batTatDeQuy(than, bat);
        sauCapNhat();
        revalidate();
        repaint();
    }

    /** Lớp con ghi đè nếu cần bật/tắt riêng từng ô tham số. */
    protected void sauCapNhat() { }

    protected abstract void ghiThamSoRaUi();

    protected abstract void docThamSo();

    @Override
    public Dimension getMaximumSize() {
        return new Dimension(Integer.MAX_VALUE, getPreferredSize().height);
    }

    // =====================================================================
    public static class PanelResize extends PanelBoLoc {
        private final ThayDoiKichThuoc b;
        private final JComboBox<ThayDoiKichThuoc.CheDo> cboCheDo = new JComboBox<>(ThayDoiKichThuoc.CheDo.values());
        private final JSpinner spRong = UiUtil.spinner(1280, 1, 20000, 10);
        private final JSpinner spCao = UiUtil.spinner(1280, 1, 20000, 10);
        private final JSpinner spPhanTram = UiUtil.spinner(50, 1, 500, 5);

        public PanelResize(ThayDoiKichThuoc b) {
            super(b, "Thu nhỏ / phóng to ảnh, giữ nguyên tỉ lệ khung hình");
            this.b = b;
            them("Chế độ", cboCheDo);
            them("Rộng tối đa (px)", spRong);
            them("Cao tối đa (px)", spCao);
            them("Phần trăm (%)", spPhanTram);
            cboCheDo.addActionListener(e -> capNhat());
            ghiRaUi();
        }

        @Override protected void sauCapNhat() {
            if (!chkBat.isSelected()) return;
            boolean theoPhanTram = cboCheDo.getSelectedItem() == ThayDoiKichThuoc.CheDo.PHAN_TRAM;
            spRong.setEnabled(!theoPhanTram);
            spCao.setEnabled(!theoPhanTram);
            spPhanTram.setEnabled(theoPhanTram);
        }

        @Override protected void ghiThamSoRaUi() {
            cboCheDo.setSelectedItem(b.getCheDo());
            spRong.setValue(b.getRong());
            spCao.setValue(b.getCao());
            spPhanTram.setValue(b.getPhanTram());
        }

        @Override protected void docThamSo() {
            b.setCheDo((ThayDoiKichThuoc.CheDo) cboCheDo.getSelectedItem());
            b.setRong((Integer) spRong.getValue());
            b.setCao((Integer) spCao.getValue());
            b.setPhanTram((Integer) spPhanTram.getValue());
        }
    }

    // =====================================================================
    public static class PanelDenTrang extends PanelBoLoc {
        public PanelDenTrang(LocDenTrang b) {
            super(b, "Chuyển ảnh màu sang đen trắng (thang xám)");
            khongCoThamSo();
            ghiRaUi();
        }
        @Override protected void ghiThamSoRaUi() { }
        @Override protected void docThamSo() { }
    }

    // =====================================================================
    public static class PanelLamMo extends PanelBoLoc {
        private final LamMo b;
        private final JSlider sl = new JSlider(1, 30, 3);

        public PanelLamMo(LamMo b) {
            super(b, "Làm mờ ảnh (Box Blur). Bán kính càng lớn càng mờ");
            this.b = b;
            them("Bán kính", UiUtil.sliderCoNhan(sl, " px"));
            ghiRaUi();
        }
        @Override protected void ghiThamSoRaUi() { sl.setValue(b.getBanKinh()); }
        @Override protected void docThamSo() { b.setBanKinh(sl.getValue()); }
    }

    // =====================================================================
    public static class PanelSang extends PanelBoLoc {
        private final TangDoSang b;
        private final JSlider sl = new JSlider(-100, 100, 20);

        public PanelSang(TangDoSang b) {
            super(b, "Tăng (+) hoặc giảm (−) độ sáng của ảnh");
            this.b = b;
            them("Mức độ", UiUtil.sliderCoNhan(sl, ""));
            ghiRaUi();
        }
        @Override protected void ghiThamSoRaUi() { sl.setValue(b.getMucDo()); }
        @Override protected void docThamSo() { b.setMucDo(sl.getValue()); }
    }

    // =====================================================================
    public static class PanelChu extends PanelBoLoc {
        private final ChenWatermarkChu b;
        private final JTextField txtNoiDung = new JTextField();
        private final JSlider slCo = new JSlider(1, 20, 5);
        private final JSlider slMo = new JSlider(0, 100, 60);
        private final JComboBox<ViTri> cboViTri = new JComboBox<>(ViTri.values());
        private final NutMau nutMau = new NutMau();
        private int mau = 0xFFFFFF;

        public PanelChu(ChenWatermarkChu b) {
            super(b, "Đóng dấu chữ bản quyền lên mọi ảnh");
            this.b = b;
            them("Nội dung", txtNoiDung);
            them("Cỡ chữ", UiUtil.sliderCoNhan(slCo, "%"));
            them("Độ đậm", UiUtil.sliderCoNhan(slMo, "%"));
            them("Vị trí", cboViTri);
            them("Màu chữ", nutMau);
            nutMau.addActionListener(e -> {
                Color c = JColorChooser.showDialog(this, "Chọn màu chữ", new Color(mau));
                if (c != null) { mau = c.getRGB() & 0xFFFFFF; nutMau.repaint(); }
            });
            ghiRaUi();
        }

        private class NutMau extends JButton {
            NutMau() {
                setPreferredSize(new Dimension(70, 24));
                setFocusPainted(false);
            }
            @Override protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                g.setColor(new Color(mau));
                g.fillRect(6, 5, getWidth() - 12, getHeight() - 10);
                g.setColor(Color.GRAY);
                g.drawRect(6, 5, getWidth() - 13, getHeight() - 11);
            }
        }

        @Override protected void ghiThamSoRaUi() {
            txtNoiDung.setText(b.getNoiDung());
            slCo.setValue(b.getCoChu());
            slMo.setValue(b.getDoMo());
            cboViTri.setSelectedItem(b.getViTri());
            mau = b.getMau();
            nutMau.repaint();
        }

        @Override protected void docThamSo() {
            b.setNoiDung(txtNoiDung.getText());
            b.setCoChu(slCo.getValue());
            b.setDoMo(slMo.getValue());
            b.setViTri((ViTri) cboViTri.getSelectedItem());
            b.setMau(mau);
        }
    }

    // =====================================================================
    public static class PanelLogo extends PanelBoLoc {
        private final ChenWatermarkLogo b;
        private final JTextField txtLogo = new JTextField();
        private final JButton btnChon = UiUtil.Nut.phu("Chọn...");
        private final JSlider slTiLe = new JSlider(5, 60, 20);
        private final JSlider slMo = new JSlider(0, 100, 70);
        private final JComboBox<ViTri> cboViTri = new JComboBox<>(ViTri.values());

        public PanelLogo(ChenWatermarkLogo b) {
            super(b, "Đóng dấu logo (nên dùng PNG nền trong suốt)");
            this.b = b;
            txtLogo.setEditable(false);
            JPanel hang = new JPanel(new BorderLayout(6, 0));
            hang.setOpaque(false);
            hang.add(txtLogo, BorderLayout.CENTER);
            hang.add(btnChon, BorderLayout.EAST);
            btnChon.setBorder(new EmptyBorder(4, 12, 4, 12));
            them("File logo", hang);
            them("Kích thước", UiUtil.sliderCoNhan(slTiLe, "%"));
            them("Độ đậm", UiUtil.sliderCoNhan(slMo, "%"));
            them("Vị trí", cboViTri);

            btnChon.addActionListener(e -> {
                JFileChooser fc = new JFileChooser();
                fc.setDialogTitle("Chọn file logo");
                fc.setFileFilter(new FileNameExtensionFilter("Ảnh (png, jpg, gif)", "png", "jpg", "jpeg", "gif"));
                if (fc.showOpenDialog(SwingUtilities.getWindowAncestor(this)) == JFileChooser.APPROVE_OPTION) {
                    File f = fc.getSelectedFile();
                    if (b.datLogo(f.getAbsolutePath())) {
                        txtLogo.setText(f.getAbsolutePath());
                    } else {
                        txtLogo.setText("");
                        JOptionPane.showMessageDialog(this, "Không đọc được file ảnh này.", "Logo không hợp lệ",
                                JOptionPane.WARNING_MESSAGE);
                    }
                }
            });
            ghiRaUi();
        }

        @Override protected void ghiThamSoRaUi() {
            txtLogo.setText(b.getDuongDan());
            slTiLe.setValue(b.getTiLe());
            slMo.setValue(b.getDoMo());
            cboViTri.setSelectedItem(b.getViTri());
        }

        @Override protected void docThamSo() {
            b.setTiLe(slTiLe.getValue());
            b.setDoMo(slMo.getValue());
            b.setViTri((ViTri) cboViTri.getSelectedItem());
        }
    }
}
