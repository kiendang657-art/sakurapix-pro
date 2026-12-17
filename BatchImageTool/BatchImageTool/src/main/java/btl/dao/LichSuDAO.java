package btl.dao;

import btl.model.LichSu;
import btl.service.KetQuaAnh;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/** Thao tác với bảng lich_su_xu_ly và chi_tiet_anh. */
public class LichSuDAO {

    /** Ghi một lần xử lý cùng chi tiết từng ảnh trong MỘT giao dịch (transaction). Trả về id mới. */
    public int them(LichSu ls, List<KetQuaAnh> chiTiet) throws SQLException {
        String sqlLs = "INSERT INTO lich_su_xu_ly (thu_muc_nguon, thu_muc_dich, cau_hinh, tong_so, so_thanh_cong, so_loi, thoi_gian_ms) "
                + "VALUES (?,?,?,?,?,?,?)";
        String sqlCt = "INSERT INTO chi_tiet_anh (id_lich_su, ten_file, kich_thuoc_goc, kich_thuoc_moi, dung_luong_goc, "
                + "dung_luong_moi, trang_thai, ghi_chu, thoi_gian_ms) VALUES (?,?,?,?,?,?,?,?,?)";
        try (Connection c = KetNoiCSDL.layKetNoi()) {
            c.setAutoCommit(false);
            try {
                int id;
                try (PreparedStatement ps = c.prepareStatement(sqlLs, Statement.RETURN_GENERATED_KEYS)) {
                    ps.setString(1, ls.getNguon());
                    ps.setString(2, ls.getDich());
                    ps.setString(3, cat(ls.getCauHinh(), 1000));
                    ps.setInt(4, ls.getTong());
                    ps.setInt(5, ls.getThanhCong());
                    ps.setInt(6, ls.getLoi());
                    ps.setLong(7, ls.getThoiGianMs());
                    ps.executeUpdate();
                    try (ResultSet rs = ps.getGeneratedKeys()) {
                        rs.next();
                        id = rs.getInt(1);
                    }
                }
                try (PreparedStatement ps = c.prepareStatement(sqlCt)) {
                    for (KetQuaAnh k : chiTiet) {
                        ps.setInt(1, id);
                        ps.setString(2, cat(k.getTenFile(), 255));
                        ps.setString(3, k.getKichThuocGoc());
                        ps.setString(4, k.getKichThuocMoi());
                        ps.setLong(5, k.getDungLuongGoc());
                        ps.setLong(6, k.getDungLuongMoi());
                        ps.setString(7, k.isThanhCong() ? "OK" : "LOI");
                        ps.setString(8, cat(k.getGhiChu(), 500));
                        ps.setInt(9, k.getThoiGianMs());
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }
                c.commit();
                return id;
            } catch (SQLException e) {
                c.rollback();
                throw e;
            }
        }
    }

    public List<LichSu> layTatCa() throws SQLException {
        List<LichSu> ds = new ArrayList<>();
        String sql = "SELECT id, thoi_gian, thu_muc_nguon, thu_muc_dich, cau_hinh, tong_so, so_thanh_cong, so_loi, thoi_gian_ms "
                + "FROM lich_su_xu_ly ORDER BY id DESC";
        try (Connection c = KetNoiCSDL.layKetNoi();
             PreparedStatement ps = c.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                LichSu l = new LichSu(rs.getString(3), rs.getString(4), rs.getString(5),
                        rs.getInt(6), rs.getInt(7), rs.getInt(8), rs.getLong(9));
                l.setId(rs.getInt(1));
                l.setThoiGian(rs.getTimestamp(2));
                ds.add(l);
            }
        }
        return ds;
    }

    public List<KetQuaAnh> layChiTiet(int idLichSu) throws SQLException {
        List<KetQuaAnh> ds = new ArrayList<>();
        String sql = "SELECT ten_file, kich_thuoc_goc, kich_thuoc_moi, dung_luong_goc, dung_luong_moi, trang_thai, ghi_chu, "
                + "thoi_gian_ms FROM chi_tiet_anh WHERE id_lich_su = ? ORDER BY id";
        try (Connection c = KetNoiCSDL.layKetNoi(); PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setInt(1, idLichSu);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    ds.add(new KetQuaAnh(rs.getString(1), "OK".equals(rs.getString(6)), rs.getString(7),
                            rs.getString(2), rs.getString(3), rs.getLong(4), rs.getLong(5), rs.getInt(8)));
                }
            }
        }
        return ds;
    }

    public void xoa(int id) throws SQLException {
        try (Connection c = KetNoiCSDL.layKetNoi();
             PreparedStatement ps = c.prepareStatement("DELETE FROM lich_su_xu_ly WHERE id = ?")) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }

    public void xoaTatCa() throws SQLException {
        try (Connection c = KetNoiCSDL.layKetNoi(); Statement st = c.createStatement()) {
            st.executeUpdate("DELETE FROM lich_su_xu_ly");
        }
    }

    private static String cat(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max - 3) + "...";
    }
}
