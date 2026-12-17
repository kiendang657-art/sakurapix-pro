package btl.ui;

import btl.dao.KetNoiCSDL;
import btl.dao.LichSuDAO;
import btl.model.LichSu;
import btl.service.KetQuaAnh;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Component;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.List;
import javax.swing.BorderFactory;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JSplitPane;
import javax.swing.JTable;
import javax.swing.SwingWorker;
import javax.swing.border.EmptyBorder;
import javax.swing.border.LineBorder;
import javax.swing.table.DefaultTableCellRenderer;
import javax.swing.table.DefaultTableModel;

/** Tab "Lịch sử": xem các lần xử lý đã lưu trong MySQL và chi tiết từng ảnh. */
public class TabLichSu extends JPanel {

    private final LichSuDAO dao = new LichSuDAO();
    private final List<LichSu> dsLichSu = new ArrayList<>();

    private final DefaultTableModel modelLs = new DefaultTableModel(
            new String[]{"ID", "Thời gian", "Thư mục nguồn", "Cấu hình bộ lọc", "Tổng", "Thành công", "Lỗi", "Thời gian chạy"}, 0) {
        @Override public boolean isCellEditable(int r, int c) { return false; }
    };
    private final DefaultTableModel modelCt = new DefaultTableModel(
            new String[]{"#", "Tên file", "Kích thước gốc", "Kích thước mới", "Dung lượng gốc", "Dung lượng mới", "Thời gian", "Trạng thái"}, 0) {
        @Override public boolean isCellEditable(int r, int c) { return false; }
    };
    private final JTable bangLs = new JTable(modelLs);
    private final JTable bangCt = new JTable(modelCt);
    private final JLabel lbThongTin = new JLabel("Chưa có dữ liệu");
    private final JLabel lbChiTiet = new JLabel("Chi tiết từng ảnh (chọn một dòng ở bảng trên)");

    public TabLichSu() {
        setLayout(new BorderLayout(0, 10));
        setBackground(UiUtil.NEN);
        setBorder(new EmptyBorder(12, 12, 12, 12));

        // ---- thanh công cụ ----
        JPanel thanhCu = new JPanel(new BorderLayout());
        thanhCu.setOpaque(false);
        JPanel nut = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        nut.setOpaque(false);
        UiUtil.Nut btnLamMoi = UiUtil.Nut.chinh("Làm mới");
        UiUtil.Nut btnXoa = UiUtil.Nut.phu("Xóa dòng chọn");
        UiUtil.Nut btnXoaHet = UiUtil.Nut.nguyHiem("Xóa tất cả");
        nut.add(btnLamMoi);
        nut.add(btnXoa);
        nut.add(btnXoaHet);
        lbThongTin.setForeground(UiUtil.CHU_PHU);
        thanhCu.add(nut, BorderLayout.WEST);
        thanhCu.add(lbThongTin, BorderLayout.EAST);

        // ---- 2 bảng ----
        caiBang(bangLs, new int[]{40, 140, 260, 340, 50, 80, 50, 100});
        caiBang(bangCt, new int[]{40, 180, 110, 110, 110, 110, 80, 200});
        bangLs.getSelectionModel().addListSelectionListener(e -> {
            if (!e.getValueIsAdjusting()) napChiTiet();
        });
        bangCt.getColumnModel().getColumn(7).setCellRenderer(new DefaultTableCellRenderer() {
            @Override
            public Component getTableCellRendererComponent(JTable t, Object v, boolean sel, boolean foc, int r, int c) {
                Component comp = super.getTableCellRendererComponent(t, v, sel, foc, r, c);
                if (!sel) comp.setForeground(String.valueOf(v).startsWith("OK") ? UiUtil.XANH_LA : UiUtil.DO);
                comp.setFont(UiUtil.FONT_DAM);
                return comp;
            }
        });

        JPanel tren = boc("Các lần xử lý", new JLabel(), bangLs);
        JPanel duoi = boc(null, lbChiTiet, bangCt);
        JSplitPane chia = new JSplitPane(JSplitPane.VERTICAL_SPLIT, tren, duoi);
        chia.setResizeWeight(0.5);
        chia.setBorder(null);
        chia.setDividerSize(8);
        chia.setOpaque(false);

        add(thanhCu, BorderLayout.NORTH);
        add(chia, BorderLayout.CENTER);

        btnLamMoi.addActionListener(e -> lamMoi());
        btnXoa.addActionListener(e -> xoaDongChon());
        btnXoaHet.addActionListener(e -> xoaTatCa());
    }

    private JPanel boc(String tieuDe, JLabel nhan, JTable bang) {
        JPanel p = new JPanel(new BorderLayout(0, 6));
        p.setBackground(UiUtil.THE);
        p.setBorder(BorderFactory.createCompoundBorder(new LineBorder(UiUtil.VIEN, 1, true), new EmptyBorder(10, 12, 12, 12)));
        if (tieuDe != null) nhan.setText(tieuDe);
        nhan.setFont(UiUtil.FONT_DAM);
        nhan.setForeground(UiUtil.XANH_DAM);
        JScrollPane sp = new JScrollPane(bang);
        sp.setBorder(new LineBorder(UiUtil.VIEN));
        sp.getViewport().setBackground(Color.WHITE);
        p.add(nhan, BorderLayout.NORTH);
        p.add(sp, BorderLayout.CENTER);
        p.setMinimumSize(new Dimension(100, 120));
        return p;
    }

    private void caiBang(JTable b, int[] rong) {
        b.setRowHeight(26);
        b.setShowGrid(false);
        b.setShowHorizontalLines(true);
        b.setGridColor(new Color(0xEDF1F6));
        b.setFillsViewportHeight(true);
        b.setIntercellSpacing(new Dimension(0, 1));
        b.getTableHeader().setReorderingAllowed(false);
        b.getTableHeader().setFont(UiUtil.FONT_DAM);
        for (int i = 0; i < rong.length; i++) b.getColumnModel().getColumn(i).setPreferredWidth(rong[i]);
        b.setAutoResizeMode(JTable.AUTO_RESIZE_LAST_COLUMN);
    }

    // ------------------------------------------------------------------
    public void lamMoi() {
        if (!KetNoiCSDL.isSanSang()) {
            lbThongTin.setText("Chưa kết nối MySQL — hãy bật MySQL trong XAMPP rồi bấm \"Kết nối lại\"");
            return;
        }
        new SwingWorker<List<LichSu>, Void>() {
            @Override protected List<LichSu> doInBackground() throws Exception { return dao.layTatCa(); }
            @Override protected void done() {
                try {
                    hienThiLichSu(get());
                } catch (Exception e) {
                    Throwable c = e.getCause() != null ? e.getCause() : e;
                    lbThongTin.setText("Lỗi: " + KetNoiCSDL.giaiThichLoi(c));
                }
            }
        }.execute();
    }

    private void hienThiLichSu(List<LichSu> ds) {
        dsLichSu.clear();
        dsLichSu.addAll(ds);
        modelLs.setRowCount(0);
        modelCt.setRowCount(0);
        SimpleDateFormat f = new SimpleDateFormat("dd/MM/yyyy HH:mm:ss");
        for (LichSu l : ds) {
            modelLs.addRow(new Object[]{l.getId(), f.format(l.getThoiGian()), l.getNguon(), l.getCauHinh(),
                l.getTong(), l.getThanhCong(), l.getLoi(), String.format("%.1f giây", l.getThoiGianMs() / 1000.0)});
        }
        lbThongTin.setText("Đã lưu " + ds.size() + " lần xử lý trong MySQL");
        lbChiTiet.setText("Chi tiết từng ảnh (chọn một dòng ở bảng trên)");
        if (!ds.isEmpty()) bangLs.setRowSelectionInterval(0, 0);
    }

    private void napChiTiet() {
        int r = bangLs.getSelectedRow();
        if (r < 0 || r >= dsLichSu.size()) {
            modelCt.setRowCount(0);
            return;
        }
        final int id = dsLichSu.get(r).getId();
        new SwingWorker<List<KetQuaAnh>, Void>() {
            @Override protected List<KetQuaAnh> doInBackground() throws Exception { return dao.layChiTiet(id); }
            @Override protected void done() {
                try {
                    List<KetQuaAnh> ds = get();
                    modelCt.setRowCount(0);
                    int stt = 1;
                    for (KetQuaAnh k : ds) {
                        modelCt.addRow(new Object[]{stt++, k.getTenFile(), k.getKichThuocGoc(), k.getKichThuocMoi(),
                            UiUtil.dungLuong(k.getDungLuongGoc()), k.isThanhCong() ? UiUtil.dungLuong(k.getDungLuongMoi()) : "",
                            k.getThoiGianMs() + " ms", k.isThanhCong() ? "OK" : "LỖI: " + k.getGhiChu()});
                    }
                    lbChiTiet.setText("Chi tiết lần xử lý #" + id + " — " + ds.size() + " ảnh");
                } catch (Exception ignored) { }
            }
        }.execute();
    }

    private void xoaDongChon() {
        int r = bangLs.getSelectedRow();
        if (r < 0) {
            JOptionPane.showMessageDialog(this, "Hãy chọn một dòng cần xóa.");
            return;
        }
        final int id = dsLichSu.get(r).getId();
        if (JOptionPane.showConfirmDialog(this, "Xóa lần xử lý #" + id + " cùng chi tiết các ảnh?", "Xác nhận",
                JOptionPane.YES_NO_OPTION) != JOptionPane.YES_OPTION) return;
        chayXoa(() -> dao.xoa(id));
    }

    private void xoaTatCa() {
        if (dsLichSu.isEmpty()) return;
        if (JOptionPane.showConfirmDialog(this, "Xóa TOÀN BỘ lịch sử xử lý?", "Xác nhận",
                JOptionPane.YES_NO_OPTION, JOptionPane.WARNING_MESSAGE) != JOptionPane.YES_OPTION) return;
        chayXoa(dao::xoaTatCa);
    }

    private interface ThaoTacSql { void chay() throws Exception; }

    private void chayXoa(ThaoTacSql t) {
        new SwingWorker<Void, Void>() {
            @Override protected Void doInBackground() throws Exception { t.chay(); return null; }
            @Override protected void done() {
                try {
                    get();
                    lamMoi();
                } catch (Exception e) {
                    Throwable c = e.getCause() != null ? e.getCause() : e;
                    JOptionPane.showMessageDialog(TabLichSu.this, KetNoiCSDL.giaiThichLoi(c), "Lỗi", JOptionPane.ERROR_MESSAGE);
                }
            }
        }.execute();
    }
}
