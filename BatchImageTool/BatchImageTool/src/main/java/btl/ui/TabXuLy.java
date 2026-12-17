package btl.ui;

import btl.dao.KetNoiCSDL;
import btl.dao.LichSuDAO;
import btl.dao.PresetDAO;
import btl.model.ChenWatermarkChu;
import btl.model.ChenWatermarkLogo;
import btl.model.LamMo;
import btl.model.LichSu;
import btl.model.LocDenTrang;
import btl.model.TangDoSang;
import btl.model.ThayDoiKichThuoc;
import btl.service.KetQuaAnh;
import btl.service.TongKet;
import btl.service.XuLyHangLoat;
import btl.service.XuLyHangLoat.DinhDang;
import btl.service.XuLyListener;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Component;
import java.awt.Desktop;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.GridLayout;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.imageio.ImageIO;
import javax.swing.BorderFactory;
import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.JComboBox;
import javax.swing.JFileChooser;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JProgressBar;
import javax.swing.JScrollPane;
import javax.swing.JSlider;
import javax.swing.JTable;
import javax.swing.JTextField;
import javax.swing.ScrollPaneConstants;
import javax.swing.SwingUtilities;
import javax.swing.SwingWorker;
import javax.swing.border.EmptyBorder;
import javax.swing.border.LineBorder;
import javax.swing.filechooser.FileNameExtensionFilter;
import javax.swing.table.DefaultTableCellRenderer;
import javax.swing.table.DefaultTableModel;

/** Tab chính: chọn thư mục, bật bộ lọc, xem trước và chạy xử lý hàng loạt. */
public class TabXuLy extends JPanel {

    // ----- tầng nghiệp vụ -----
    private final XuLyHangLoat xl = new XuLyHangLoat();
    private final ThayDoiKichThuoc bResize = new ThayDoiKichThuoc();
    private final LocDenTrang bDenTrang = new LocDenTrang();
    private final TangDoSang bSang = new TangDoSang();
    private final LamMo bLamMo = new LamMo();
    private final ChenWatermarkChu bChu = new ChenWatermarkChu();
    private final ChenWatermarkLogo bLogo = new ChenWatermarkLogo();
    private final List<PanelBoLoc> dsPanel = new ArrayList<>();

    // ----- thành phần giao diện -----
    private final JTextField txtNguon = new JTextField();
    private final JTextField txtDich = new JTextField();
    private final JComboBox<DinhDang> cboDinhDang = new JComboBox<>(DinhDang.values());
    private final JSlider slChatLuong = new JSlider(10, 100, 85);
    private final JComboBox<String> cboPreset = new JComboBox<>();
    private final AnhPanel anhGoc = new AnhPanel("Ảnh gốc");
    private final AnhPanel anhKq = new AnhPanel("Sau xử lý");
    private final JLabel lbAnhMau = new JLabel("Chưa chọn ảnh mẫu");
    private final DefaultTableModel model = new DefaultTableModel(
            new String[]{"#", "Tên file", "Kích thước gốc", "Kích thước mới", "Dung lượng", "Thời gian", "Kết quả"}, 0) {
        @Override public boolean isCellEditable(int r, int c) { return false; }
    };
    private final JTable bang = new JTable(model);
    private final JProgressBar thanh = new JProgressBar(0, 100);
    private final JLabel lbTrangThai = new JLabel("Sẵn sàng. Hãy chọn thư mục ảnh nguồn để bắt đầu.");
    private final UiUtil.Nut btnBatDau = UiUtil.Nut.chinh("▶  Bắt đầu xử lý");
    private final UiUtil.Nut btnHuy = UiUtil.Nut.nguyHiem("Hủy");
    private final UiUtil.Nut btnMoThuMuc = UiUtil.Nut.phu("Mở thư mục kết quả");
    private final UiUtil.Nut btnXemTruoc = UiUtil.Nut.chinh("Xem trước");
    private final UiUtil.Nut btnChonAnhMau = UiUtil.Nut.phu("Chọn ảnh mẫu...");

    // ----- trạng thái -----
    private File anhMau;
    private AtomicBoolean huy = new AtomicBoolean(false);
    private int tongDangChay = 0, daXongDangChay = 0;
    private Runnable khiLuuLichSuXong = () -> { };

    public TabXuLy() {
        setLayout(new BorderLayout());
        setBackground(UiUtil.NEN);

        xl.themBoLoc(bResize);
        xl.themBoLoc(bDenTrang);
        xl.themBoLoc(bSang);
        xl.themBoLoc(bLamMo);
        xl.themBoLoc(bChu);
        xl.themBoLoc(bLogo);

        add(taoCotCauHinh(), BorderLayout.WEST);
        add(taoVungPhai(), BorderLayout.CENTER);
        ganSuKien();
        capNhatNutTheoTrangThai(false);
    }

    // =====================================================================
    //  DỰNG GIAO DIỆN
    // =====================================================================
    private Component taoCotCauHinh() {
        JPanel cot = new JPanel();
        cot.setLayout(new BoxLayout(cot, BoxLayout.Y_AXIS));
        cot.setBackground(UiUtil.NEN);
        cot.setBorder(new EmptyBorder(12, 12, 12, 6));

        UiUtil.The theThuMuc = new UiUtil.The("1. Thư mục");
        theThuMuc.them("Ảnh nguồn", hangChonThuMuc(txtNguon, true));
        theThuMuc.them("Lưu kết quả", hangChonThuMuc(txtDich, false));
        cot.add(theThuMuc);
        cot.add(Box.createVerticalStrut(10));

        JLabel tieuDeLoc = new JLabel("2. Chọn bộ lọc (tick để bật)");
        tieuDeLoc.setFont(UiUtil.FONT_DAM);
        tieuDeLoc.setForeground(UiUtil.XANH_DAM);
        tieuDeLoc.setAlignmentX(Component.LEFT_ALIGNMENT);
        tieuDeLoc.setBorder(new EmptyBorder(0, 2, 6, 0));
        JPanel hangTieuDe = new JPanel(new BorderLayout());
        hangTieuDe.setOpaque(false);
        hangTieuDe.add(tieuDeLoc, BorderLayout.WEST);
        hangTieuDe.setMaximumSize(new Dimension(Integer.MAX_VALUE, 28));
        cot.add(hangTieuDe);

        dsPanel.add(new PanelBoLoc.PanelResize(bResize));
        dsPanel.add(new PanelBoLoc.PanelDenTrang(bDenTrang));
        dsPanel.add(new PanelBoLoc.PanelSang(bSang));
        dsPanel.add(new PanelBoLoc.PanelLamMo(bLamMo));
        dsPanel.add(new PanelBoLoc.PanelChu(bChu));
        dsPanel.add(new PanelBoLoc.PanelLogo(bLogo));
        for (PanelBoLoc p : dsPanel) {
            cot.add(p);
            cot.add(Box.createVerticalStrut(8));
        }

        UiUtil.The theXuat = new UiUtil.The("3. Xuất file");
        theXuat.them("Định dạng", cboDinhDang);
        theXuat.them("Chất lượng JPG", UiUtil.sliderCoNhan(slChatLuong, "%"));
        cot.add(Box.createVerticalStrut(2));
        cot.add(theXuat);
        cot.add(Box.createVerticalStrut(10));

        UiUtil.The thePreset = new UiUtil.The("Preset đã lưu (MySQL)");
        thePreset.them(null, cboPreset);
        JPanel hangNut = new JPanel(new GridLayout(1, 3, 6, 0));
        hangNut.setOpaque(false);
        UiUtil.Nut btnApDung = UiUtil.Nut.phu("Áp dụng");
        UiUtil.Nut btnLuu = UiUtil.Nut.phu("Lưu mới");
        UiUtil.Nut btnXoa = UiUtil.Nut.phu("Xóa");
        for (UiUtil.Nut n : new UiUtil.Nut[]{btnApDung, btnLuu, btnXoa}) {
            n.setBorder(new EmptyBorder(6, 8, 6, 8));
            hangNut.add(n);
        }
        thePreset.them(null, hangNut);
        cot.add(thePreset);
        btnApDung.addActionListener(e -> apDungPreset());
        btnLuu.addActionListener(e -> luuPreset());
        btnXoa.addActionListener(e -> xoaPreset());

        JScrollPane sp = new JScrollPane(cot, ScrollPaneConstants.VERTICAL_SCROLLBAR_AS_NEEDED,
                ScrollPaneConstants.HORIZONTAL_SCROLLBAR_NEVER);
        sp.setBorder(null);
        sp.getVerticalScrollBar().setUnitIncrement(18);
        sp.getViewport().setBackground(UiUtil.NEN);
        sp.setPreferredSize(new Dimension(440, 100));
        return sp;
    }

    private JPanel hangChonThuMuc(JTextField txt, boolean laNguon) {
        JPanel p = new JPanel(new BorderLayout(6, 0));
        p.setOpaque(false);
        UiUtil.Nut nut = UiUtil.Nut.phu("Chọn...");
        nut.setBorder(new EmptyBorder(4, 12, 4, 12));
        nut.addActionListener(e -> chonThuMuc(txt, laNguon));
        p.add(txt, BorderLayout.CENTER);
        p.add(nut, BorderLayout.EAST);
        return p;
    }

    private Component taoVungPhai() {
        JPanel phai = new JPanel(new BorderLayout(0, 10));
        phai.setBackground(UiUtil.NEN);
        phai.setBorder(new EmptyBorder(12, 6, 12, 12));

        // ---- khung xem trước ----
        JPanel preview = new JPanel(new BorderLayout(0, 8));
        preview.setBackground(UiUtil.THE);
        preview.setBorder(BorderFactory.createCompoundBorder(new LineBorder(UiUtil.VIEN, 1, true), new EmptyBorder(10, 12, 12, 12)));
        JPanel thanhCu = new JPanel(new BorderLayout(10, 0));
        thanhCu.setOpaque(false);
        JLabel lbXT = new JLabel("Xem trước");
        lbXT.setFont(UiUtil.FONT_DAM);
        lbXT.setForeground(UiUtil.XANH_DAM);
        lbAnhMau.setForeground(UiUtil.CHU_PHU);
        JPanel trai = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 0));
        trai.setOpaque(false);
        trai.add(lbXT);
        trai.add(lbAnhMau);
        JPanel nutXT = new JPanel(new FlowLayout(FlowLayout.RIGHT, 8, 0));
        nutXT.setOpaque(false);
        nutXT.add(btnChonAnhMau);
        nutXT.add(btnXemTruoc);
        thanhCu.add(trai, BorderLayout.CENTER);
        thanhCu.add(nutXT, BorderLayout.EAST);
        JPanel haiAnh = new JPanel(new GridLayout(1, 2, 10, 0));
        haiAnh.setOpaque(false);
        anhGoc.setGoiY("Chọn thư mục nguồn để hiện ảnh mẫu");
        anhKq.setGoiY("Bấm \"Xem trước\" để thấy kết quả");
        haiAnh.add(anhGoc);
        haiAnh.add(anhKq);
        preview.add(thanhCu, BorderLayout.NORTH);
        preview.add(haiAnh, BorderLayout.CENTER);
        preview.setPreferredSize(new Dimension(100, 320));

        // ---- bảng kết quả ----
        JPanel ketQua = new JPanel(new BorderLayout(0, 6));
        ketQua.setBackground(UiUtil.THE);
        ketQua.setBorder(BorderFactory.createCompoundBorder(new LineBorder(UiUtil.VIEN, 1, true), new EmptyBorder(10, 12, 12, 12)));
        JLabel lbKQ = new JLabel("Kết quả xử lý");
        lbKQ.setFont(UiUtil.FONT_DAM);
        lbKQ.setForeground(UiUtil.XANH_DAM);
        caiBang();
        JScrollPane spBang = new JScrollPane(bang);
        spBang.setBorder(new LineBorder(UiUtil.VIEN));
        spBang.getViewport().setBackground(Color.WHITE);
        ketQua.add(lbKQ, BorderLayout.NORTH);
        ketQua.add(spBang, BorderLayout.CENTER);

        // ---- thanh dưới ----
        JPanel duoi = new JPanel(new BorderLayout(12, 0));
        duoi.setOpaque(false);
        JPanel giua = new JPanel(new BorderLayout(0, 4));
        giua.setOpaque(false);
        thanh.setStringPainted(true);
        thanh.setPreferredSize(new Dimension(100, 22));
        lbTrangThai.setForeground(new Color(0x334155));
        giua.add(lbTrangThai, BorderLayout.NORTH);
        giua.add(thanh, BorderLayout.CENTER);
        JPanel nut = new JPanel(new FlowLayout(FlowLayout.RIGHT, 8, 0));
        nut.setOpaque(false);
        nut.add(btnMoThuMuc);
        nut.add(btnHuy);
        nut.add(btnBatDau);
        duoi.add(giua, BorderLayout.CENTER);
        duoi.add(nut, BorderLayout.EAST);

        phai.add(preview, BorderLayout.NORTH);
        phai.add(ketQua, BorderLayout.CENTER);
        phai.add(duoi, BorderLayout.SOUTH);
        return phai;
    }

    private void caiBang() {
        bang.setRowHeight(26);
        bang.setShowGrid(false);
        bang.setShowHorizontalLines(true);
        bang.setGridColor(new Color(0xEDF1F6));
        bang.setFillsViewportHeight(true);
        bang.setIntercellSpacing(new Dimension(0, 1));
        bang.getTableHeader().setReorderingAllowed(false);
        bang.getTableHeader().setFont(UiUtil.FONT_DAM);
        int[] rong = {32, 150, 115, 115, 175, 70, 220};
        for (int i = 0; i < rong.length; i++) bang.getColumnModel().getColumn(i).setPreferredWidth(rong[i]);
        bang.setAutoResizeMode(JTable.AUTO_RESIZE_LAST_COLUMN);
        bang.getColumnModel().getColumn(6).setCellRenderer(new DefaultTableCellRenderer() {
            @Override
            public Component getTableCellRendererComponent(JTable t, Object v, boolean sel, boolean foc, int r, int c) {
                Component comp = super.getTableCellRendererComponent(t, v, sel, foc, r, c);
                boolean ok = String.valueOf(v).startsWith("OK");
                if (!sel) comp.setForeground(ok ? UiUtil.XANH_LA : UiUtil.DO);
                comp.setFont(UiUtil.FONT_DAM);
                return comp;
            }
        });
    }

    private void ganSuKien() {
        btnBatDau.addActionListener(e -> batDauXuLy());
        btnHuy.addActionListener(e -> {
            huy.set(true);
            lbTrangThai.setText("Đang hủy... (chờ các ảnh đang xử lý dở hoàn tất)");
            btnHuy.setEnabled(false);
        });
        btnXemTruoc.addActionListener(e -> xemTruoc());
        btnChonAnhMau.addActionListener(e -> chonAnhMau());
        btnMoThuMuc.addActionListener(e -> moThuMucKetQua());
        cboDinhDang.addActionListener(e -> slChatLuong.setEnabled(cboDinhDang.getSelectedItem() != DinhDang.PNG));
    }

    /** Cho MainPanel đăng ký hàm làm mới tab Lịch sử sau khi lưu xong. */
    public void setKhiLuuLichSuXong(Runnable r) { this.khiLuuLichSuXong = r; }

    // =====================================================================
    //  CHỌN THƯ MỤC / ẢNH MẪU
    // =====================================================================
    private void chonThuMuc(JTextField txt, boolean laNguon) {
        String cu = txt.getText().trim();
        JFileChooser fc = new JFileChooser(cu.isEmpty() ? null : new File(cu));
        fc.setFileSelectionMode(JFileChooser.DIRECTORIES_ONLY);
        fc.setDialogTitle(laNguon ? "Chọn thư mục chứa ảnh nguồn" : "Chọn thư mục lưu ảnh kết quả");
        if (fc.showOpenDialog(this) != JFileChooser.APPROVE_OPTION) return;
        File f = fc.getSelectedFile();
        txt.setText(f.getAbsolutePath());
        if (laNguon) {
            if (txtDich.getText().trim().isEmpty()) txtDich.setText(new File(f, "ket_qua").getAbsolutePath());
            datAnhMauMacDinh();
        }
    }

    private void datAnhMauMacDinh() {
        List<File> ds = XuLyHangLoat.lietKeAnh(new File(txtNguon.getText().trim()));
        if (ds.isEmpty()) {
            anhMau = null;
            lbAnhMau.setText("Thư mục chưa có ảnh");
            anhGoc.setAnh(null);
            anhKq.setAnh(null);
            lbTrangThai.setText("Thư mục nguồn không có ảnh (jpg, png, bmp, gif).");
            return;
        }
        lbTrangThai.setText("Tìm thấy " + ds.size() + " ảnh trong thư mục nguồn.");
        datAnhMau(ds.get(0));
    }

    private void datAnhMau(File f) {
        anhMau = f;
        lbAnhMau.setText("Ảnh mẫu: " + f.getName());
        anhKq.setAnh(null);
        anhKq.setGoiY("Bấm \"Xem trước\" để thấy kết quả");
        new SwingWorker<BufferedImage, Void>() {
            @Override protected BufferedImage doInBackground() throws Exception { return ImageIO.read(f); }
            @Override protected void done() {
                try { anhGoc.setAnh(get()); } catch (Exception e) { anhGoc.setAnh(null); }
            }
        }.execute();
    }

    private void chonAnhMau() {
        String n = txtNguon.getText().trim();
        JFileChooser fc = new JFileChooser(n.isEmpty() ? null : new File(n));
        fc.setFileFilter(new FileNameExtensionFilter("Ảnh (jpg, png, bmp, gif)", XuLyHangLoat.DUOI_ANH));
        if (fc.showOpenDialog(this) == JFileChooser.APPROVE_OPTION) datAnhMau(fc.getSelectedFile());
    }

    // =====================================================================
    //  XEM TRƯỚC
    // =====================================================================
    private void xemTruoc() {
        docTatCaTuUi();
        if (anhMau == null) {
            File nguon = xl.getThuMucNguon();
            List<File> ds = nguon == null ? new ArrayList<>() : XuLyHangLoat.lietKeAnh(nguon);
            if (ds.isEmpty()) {
                JOptionPane.showMessageDialog(this, "Hãy chọn thư mục nguồn có ảnh, hoặc bấm \"Chọn ảnh mẫu...\".",
                        "Chưa có ảnh để xem trước", JOptionPane.INFORMATION_MESSAGE);
                return;
            }
            anhMau = ds.get(0);
            lbAnhMau.setText("Ảnh mẫu: " + anhMau.getName());
        }
        final File f = anhMau;
        btnXemTruoc.setEnabled(false);
        anhKq.setAnh(null);
        anhKq.setGoiY("Đang xử lý...");
        new SwingWorker<BufferedImage[], Void>() {
            @Override protected BufferedImage[] doInBackground() throws Exception {
                BufferedImage in = ImageIO.read(f);
                if (in == null) throw new IOException("Không đọc được ảnh " + f.getName());
                return new BufferedImage[]{in, xl.apDungChuoiBoLoc(in)};
            }
            @Override protected void done() {
                try {
                    BufferedImage[] r = get();
                    anhGoc.setAnh(r[0]);
                    anhKq.setAnh(r[1]);
                } catch (ExecutionException | InterruptedException e) {
                    Throwable c = e.getCause() != null ? e.getCause() : e;
                    anhKq.setAnh(null);
                    anhKq.setGoiY("Lỗi: " + c.getMessage());
                } finally {
                    btnXemTruoc.setEnabled(true);
                }
            }
        }.execute();
    }

    // =====================================================================
    //  XỬ LÝ HÀNG LOẠT
    // =====================================================================
    private void docTatCaTuUi() {
        for (PanelBoLoc p : dsPanel) p.docTuUi();
        String n = txtNguon.getText().trim(), d = txtDich.getText().trim();
        xl.setThuMucNguon(n.isEmpty() ? null : new File(n));
        xl.setThuMucDich(d.isEmpty() ? null : new File(d));
        xl.setDinhDang((DinhDang) cboDinhDang.getSelectedItem());
        xl.setChatLuongJpg(slChatLuong.getValue());
    }

    private void ghiTatCaRaUi() {
        for (PanelBoLoc p : dsPanel) p.ghiRaUi();
        cboDinhDang.setSelectedItem(xl.getDinhDang());
        slChatLuong.setValue(xl.getChatLuongJpg());
    }

    private void batDauXuLy() {
        docTatCaTuUi();
        String loi = xl.kiemTra();
        if (loi != null) {
            JOptionPane.showMessageDialog(this, loi, "Chưa thể xử lý", JOptionPane.WARNING_MESSAGE);
            return;
        }
        model.setRowCount(0);
        thanh.setValue(0);
        daXongDangChay = 0;
        tongDangChay = XuLyHangLoat.lietKeAnh(xl.getThuMucNguon()).size();
        huy = new AtomicBoolean(false);
        capNhatNutTheoTrangThai(true);
        lbTrangThai.setText("Đang xử lý 0/" + tongDangChay + " ảnh...");

        final AtomicBoolean co = huy;
        final String nguon = xl.getThuMucNguon().getAbsolutePath();
        final String dich = xl.getThuMucDich().getAbsolutePath();
        final String cauHinh = xl.moTaCauHinh();
        final List<KetQuaAnh> dsKq = Collections.synchronizedList(new ArrayList<>());

        new SwingWorker<TongKet, KetQuaAnh>() {
            @Override protected TongKet doInBackground() {
                return xl.chay(new XuLyListener() {
                    @Override public void batDau(int tong) { }
                    @Override public void xongMotAnh(int daXong, int tong, KetQuaAnh kq) {
                        dsKq.add(kq);
                        publish(kq);
                    }
                    @Override public void hoanTat(TongKet tk) { }
                }, co);
            }

            @Override protected void process(List<KetQuaAnh> chunks) {
                for (KetQuaAnh kq : chunks) themDong(kq);
                int pt = tongDangChay == 0 ? 0 : (int) (100.0 * daXongDangChay / tongDangChay);
                thanh.setValue(pt);
                lbTrangThai.setText("Đang xử lý " + daXongDangChay + "/" + tongDangChay + " ảnh...");
            }

            @Override protected void done() {
                capNhatNutTheoTrangThai(false);
                try {
                    hoanTatXuLy(get(), dsKq, nguon, dich, cauHinh);
                } catch (Exception e) {
                    lbTrangThai.setText("Có lỗi xảy ra: " + e.getMessage());
                }
            }
        }.execute();
    }

    private void themDong(KetQuaAnh kq) {
        daXongDangChay++;
        String dungLuong = UiUtil.dungLuong(kq.getDungLuongGoc());
        if (kq.isThanhCong()) {
            long g = kq.getDungLuongGoc(), m = kq.getDungLuongMoi();
            int pt = g == 0 ? 0 : (int) Math.round(100.0 * (m - g) / g);
            dungLuong += " → " + UiUtil.dungLuong(m) + " (" + (pt > 0 ? "+" : "") + pt + "%)";
        }
        model.addRow(new Object[]{
            model.getRowCount() + 1, kq.getTenFile(), kq.getKichThuocGoc(), kq.getKichThuocMoi(), dungLuong,
            kq.getThoiGianMs() + " ms",
            kq.isThanhCong() ? "OK  →  " + kq.getGhiChu() : "LỖI: " + kq.getGhiChu()
        });
        bang.scrollRectToVisible(bang.getCellRect(model.getRowCount() - 1, 0, true));
    }

    private void hoanTatXuLy(TongKet tk, List<KetQuaAnh> dsKq, String nguon, String dich, String cauHinh) {
        thanh.setValue(tk.isBiHuy() ? thanh.getValue() : 100);
        String giay = String.format("%.1f", tk.getThoiGianMs() / 1000.0);
        String tomTat = (tk.isBiHuy() ? "Đã hủy. " : "Hoàn tất. ") + tk.getThanhCong() + " ảnh thành công, "
                + tk.getLoi() + " lỗi, mất " + giay + " giây.";
        lbTrangThai.setText(tomTat);

        // ---- lưu lịch sử vào MySQL ----
        if (tk.getTong() > 0) {
            if (KetNoiCSDL.isSanSang()) {
                LichSu ls = new LichSu(nguon, dich, cauHinh, tk.getTong(), tk.getThanhCong(), tk.getLoi(), tk.getThoiGianMs());
                new SwingWorker<Integer, Void>() {
                    @Override protected Integer doInBackground() throws Exception {
                        return new LichSuDAO().them(ls, new ArrayList<>(dsKq));
                    }
                    @Override protected void done() {
                        try {
                            lbTrangThai.setText(tomTat + "  Đã lưu lịch sử #" + get() + " vào MySQL.");
                            khiLuuLichSuXong.run();
                        } catch (Exception e) {
                            lbTrangThai.setText(tomTat + "  Không lưu được lịch sử: "
                                    + KetNoiCSDL.giaiThichLoi(e.getCause() != null ? e.getCause() : e));
                        }
                    }
                }.execute();
            } else {
                lbTrangThai.setText(tomTat + "  (Chưa lưu lịch sử vì MySQL chưa kết nối)");
            }
        }

        int chon = JOptionPane.showConfirmDialog(this, tomTat + "\n\nMở thư mục kết quả?", "Xử lý xong",
                JOptionPane.YES_NO_OPTION, JOptionPane.INFORMATION_MESSAGE);
        if (chon == JOptionPane.YES_OPTION) moThuMucKetQua();
    }

    private void capNhatNutTheoTrangThai(boolean dangChay) {
        btnBatDau.setEnabled(!dangChay);
        btnXemTruoc.setEnabled(!dangChay);
        btnChonAnhMau.setEnabled(!dangChay);
        btnHuy.setEnabled(dangChay);
    }

    private void moThuMucKetQua() {
        String d = txtDich.getText().trim();
        if (d.isEmpty()) return;
        File f = new File(d);
        try {
            if (f.isDirectory() && Desktop.isDesktopSupported()) Desktop.getDesktop().open(f);
            else JOptionPane.showMessageDialog(this, "Thư mục chưa tồn tại: " + d);
        } catch (IOException e) {
            JOptionPane.showMessageDialog(this, "Không mở được thư mục: " + e.getMessage());
        }
    }

    // =====================================================================
    //  PRESET (lưu trong MySQL)
    // =====================================================================
    public void napDanhSachPreset() {
        new SwingWorker<List<String>, Void>() {
            @Override protected List<String> doInBackground() throws Exception { return new PresetDAO().layTenTatCa(); }
            @Override protected void done() {
                try {
                    Object dangChon = cboPreset.getSelectedItem();
                    cboPreset.removeAllItems();
                    for (String s : get()) cboPreset.addItem(s);
                    if (dangChon != null) cboPreset.setSelectedItem(dangChon);
                } catch (Exception ignored) { }
            }
        }.execute();
    }

    private boolean canCoCSDL() {
        if (KetNoiCSDL.isSanSang()) return true;
        JOptionPane.showMessageDialog(this, "Chưa kết nối MySQL.\nHãy bật MySQL trong XAMPP rồi bấm \"Kết nối lại\" ở góc trên bên phải.",
                "Chưa có cơ sở dữ liệu", JOptionPane.WARNING_MESSAGE);
        return false;
    }

    private void apDungPreset() {
        if (!canCoCSDL()) return;
        final String ten = (String) cboPreset.getSelectedItem();
        if (ten == null) return;
        new SwingWorker<String, Void>() {
            @Override protected String doInBackground() throws Exception { return new PresetDAO().layCauHinh(ten); }
            @Override protected void done() {
                try {
                    String cfg = get();
                    if (cfg == null) return;
                    xl.napCauHinh(cfg);
                    ghiTatCaRaUi();
                    lbTrangThai.setText("Đã áp dụng preset \"" + ten + "\".");
                } catch (Exception e) {
                    loiCSDL(e);
                }
            }
        }.execute();
    }

    private void luuPreset() {
        if (!canCoCSDL()) return;
        docTatCaTuUi();
        String ten = JOptionPane.showInputDialog(this, "Đặt tên cho preset (trùng tên sẽ được cập nhật):",
                "Lưu cấu hình hiện tại", JOptionPane.QUESTION_MESSAGE);
        if (ten == null || ten.trim().isEmpty()) return;
        final String tenPreset = ten.trim();
        final String cfg = xl.xuatCauHinh();
        new SwingWorker<Void, Void>() {
            @Override protected Void doInBackground() throws Exception { new PresetDAO().luu(tenPreset, cfg); return null; }
            @Override protected void done() {
                try {
                    get();
                    napDanhSachPreset();
                    cboPreset.setSelectedItem(tenPreset);
                    lbTrangThai.setText("Đã lưu preset \"" + tenPreset + "\".");
                } catch (Exception e) {
                    loiCSDL(e);
                }
            }
        }.execute();
    }

    private void xoaPreset() {
        if (!canCoCSDL()) return;
        final String ten = (String) cboPreset.getSelectedItem();
        if (ten == null) return;
        if (JOptionPane.showConfirmDialog(this, "Xóa preset \"" + ten + "\"?", "Xác nhận",
                JOptionPane.YES_NO_OPTION) != JOptionPane.YES_OPTION) return;
        new SwingWorker<Void, Void>() {
            @Override protected Void doInBackground() throws Exception { new PresetDAO().xoa(ten); return null; }
            @Override protected void done() {
                try { get(); napDanhSachPreset(); } catch (Exception e) { loiCSDL(e); }
            }
        }.execute();
    }

    private void loiCSDL(Exception e) {
        Throwable c = e.getCause() != null ? e.getCause() : e;
        JOptionPane.showMessageDialog(this, KetNoiCSDL.giaiThichLoi(c), "Lỗi cơ sở dữ liệu", JOptionPane.ERROR_MESSAGE);
    }

    // =====================================================================
    //  Hỗ trợ kiểm thử / chụp màn hình (không dùng trong chạy thật)
    // =====================================================================
    public void thietLapMauChoDemo(File nguon, File dich) {
        txtNguon.setText(nguon.getAbsolutePath());
        txtDich.setText(dich.getAbsolutePath());
        datAnhMauMacDinh();
    }

    public XuLyHangLoat getXuLy() { return xl; }
    public ThayDoiKichThuoc getResize() { return bResize; }
    public ChenWatermarkChu getChu() { return bChu; }
    public LocDenTrang getDenTrang() { return bDenTrang; }
    public LamMo getLamMo() { return bLamMo; }
    public TangDoSang getSang() { return bSang; }
    public ChenWatermarkLogo getLogo() { return bLogo; }
    public void lamMoiGiaoDien() { ghiTatCaRaUi(); }
    public AnhPanel getAnhGoc() { return anhGoc; }
    public AnhPanel getAnhKq() { return anhKq; }
    public JTable getBang() { return bang; }
    public DefaultTableModel getModel() { return model; }
    public JLabel getLbTrangThai() { return lbTrangThai; }
    public JProgressBar getThanh() { return thanh; }
    public JLabel getLbAnhMau() { return lbAnhMau; }
}
