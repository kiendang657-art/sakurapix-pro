package btl.dao;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/** Thao tác với bảng preset (lưu cấu hình bộ lọc để dùng lại). */
public class PresetDAO {

    public List<String> layTenTatCa() throws SQLException {
        List<String> ds = new ArrayList<>();
        try (Connection c = KetNoiCSDL.layKetNoi();
             PreparedStatement ps = c.prepareStatement("SELECT ten FROM preset ORDER BY ten");
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) ds.add(rs.getString(1));
        }
        return ds;
    }

    public String layCauHinh(String ten) throws SQLException {
        try (Connection c = KetNoiCSDL.layKetNoi();
             PreparedStatement ps = c.prepareStatement("SELECT cau_hinh FROM preset WHERE ten = ?")) {
            ps.setString(1, ten);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString(1) : null;
            }
        }
    }

    /** Thêm mới, hoặc cập nhật nếu tên đã tồn tại. */
    public void luu(String ten, String cauHinh) throws SQLException {
        String sql = "INSERT INTO preset (ten, cau_hinh) VALUES (?, ?) ON DUPLICATE KEY UPDATE cau_hinh = VALUES(cau_hinh)";
        try (Connection c = KetNoiCSDL.layKetNoi(); PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, ten);
            ps.setString(2, cauHinh);
            ps.executeUpdate();
        }
    }

    public void xoa(String ten) throws SQLException {
        try (Connection c = KetNoiCSDL.layKetNoi();
             PreparedStatement ps = c.prepareStatement("DELETE FROM preset WHERE ten = ?")) {
            ps.setString(1, ten);
            ps.executeUpdate();
        }
    }
}
