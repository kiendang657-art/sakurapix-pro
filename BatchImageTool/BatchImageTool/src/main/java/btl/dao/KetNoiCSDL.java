package btl.dao;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.BufferedReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Properties;

/**
 * Quản lý kết nối MySQL (XAMPP). Cấu hình đọc từ file db.properties.
 * Hàm khoiTao() tự tạo CSDL + bảng nếu chưa có (không cần import tay).
 */
public final class KetNoiCSDL {

    private static final Properties CFG = new Properties();

    static {
        try (InputStream in = KetNoiCSDL.class.getResourceAsStream("/db.properties")) {
            if (in != null) CFG.load(new InputStreamReader(in, StandardCharsets.UTF_8));
        } catch (IOException e) {
            System.err.println("Không đọc được db.properties: " + e.getMessage());
        }
    }

    private static volatile boolean sanSang = false;

    private KetNoiCSDL() { }

    /** true sau khi khoiTao() chạy thành công (đã kết nối được MySQL). */
    public static boolean isSanSang() { return sanSang; }

    private static String host() { return CFG.getProperty("db.host", "localhost"); }
    private static String port() { return CFG.getProperty("db.port", "3306"); }
    public static String tenCSDL() { return CFG.getProperty("db.name", "btl_xuly_anh"); }
    private static String user() { return CFG.getProperty("db.user", "root"); }
    private static String pass() { return CFG.getProperty("db.password", ""); }

    private static final String THAM_SO =
            "useUnicode=true&characterEncoding=UTF-8&serverTimezone=UTC&useSSL=false&allowPublicKeyRetrieval=true";

    private static String urlServer() { return "jdbc:mysql://" + host() + ":" + port() + "/?" + THAM_SO; }
    private static String urlCSDL() { return "jdbc:mysql://" + host() + ":" + port() + "/" + tenCSDL() + "?" + THAM_SO; }

    /** Lấy một kết nối tới CSDL của chương trình. Nhớ đóng bằng try-with-resources. */
    public static Connection layKetNoi() throws SQLException {
        return DriverManager.getConnection(urlCSDL(), user(), pass());
    }

    /** Tạo CSDL và các bảng nếu chưa tồn tại bằng cách chạy file btl_xuly_anh.sql trong resources. */
    public static void khoiTao() throws SQLException {
        String sql = docScript();
        try (Connection c = DriverManager.getConnection(urlServer(), user(), pass());
             Statement st = c.createStatement()) {
            for (String cau : sql.split(";")) {
                String s = cau.trim();
                if (!s.isEmpty()) st.execute(s);
            }
        }
        sanSang = true;
    }

    private static String docScript() throws SQLException {
        try (InputStream in = KetNoiCSDL.class.getResourceAsStream("/btl_xuly_anh.sql")) {
            if (in == null) throw new SQLException("Thiếu file btl_xuly_anh.sql trong resources");
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    if (line.trim().startsWith("--")) continue;          // bỏ dòng chú thích
                    sb.append(line).append("\n");
                }
            }
            return sb.toString().replace("btl_xuly_anh", tenCSDL());
        } catch (IOException e) {
            throw new SQLException("Không đọc được script SQL: " + e.getMessage(), e);
        }
    }

    /** Thông báo lỗi dễ hiểu cho người dùng. */
    public static String giaiThichLoi(Throwable e) {
        String m = String.valueOf(e.getMessage());
        if (e instanceof SQLException && (m.contains("Communications link failure") || m.contains("Connection refused")
                || m.contains("Unable to connect")))
            return "Không kết nối được MySQL. Hãy mở XAMPP và bấm Start ở dòng MySQL.";
        if (m.contains("Access denied"))
            return "Sai tài khoản/mật khẩu MySQL. Kiểm tra file db.properties.";
        if (m.contains("No suitable driver") || e instanceof ClassNotFoundException)
            return "Thiếu thư viện mysql-connector-j. Hãy thêm vào project (xem hướng dẫn).";
        return m;
    }
}
